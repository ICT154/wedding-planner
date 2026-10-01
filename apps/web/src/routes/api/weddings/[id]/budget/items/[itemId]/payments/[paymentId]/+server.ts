import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { budgetItems, payments } from '$lib/server/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError, conflict } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { z } from 'zod';

const updatePaymentSchema = z.object({
	amount: z.number().int().positive().optional(),
	paymentType: z.enum(['deposit', 'installment', 'full']).optional(),
	paymentDate: z.string().date().optional(),
	payer: z.string().max(100).optional().nullable(),
	paymentMethod: z.string().max(50).optional().nullable(),
	notes: z.string().optional().nullable(),
	override: z.boolean().optional().default(false),
});

// Helper untuk hitung total pembayaran dan update item
async function recalculateBudgetItem(tx: any, itemId: string) {
	const [item] = await tx
		.select()
		.from(budgetItems)
		.where(eq(budgetItems.id, itemId))
		.limit(1);

	if (!item) return null;

	const allPayments = await tx
		.select({ amount: payments.amount })
		.from(payments)
		.where(eq(payments.budgetItemId, itemId));

	const totalPaid = allPayments.reduce((sum: number, p: { amount: number }) => sum + Number(p.amount), 0);
	const reference = item.negotiatedCost ?? item.plannedCost ?? 0;

	let newStatus: 'unpaid' | 'partial' | 'paid' | 'overdue' = 'unpaid';
	if (totalPaid >= reference && reference > 0) {
		newStatus = 'paid';
	} else if (totalPaid > 0) {
		newStatus = 'partial';
	} else {
		newStatus = 'unpaid';
	}

	await tx
		.update(budgetItems)
		.set({
			paidAmount: totalPaid,
			paymentStatus: newStatus,
			updatedAt: new Date(),
		})
		.where(eq(budgetItems.id, itemId));

	return { totalPaid, paymentStatus: newStatus, reference };
}

// PATCH /api/weddings/:id/budget/items/:itemId/payments/:paymentId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existingPayment] = await db
		.select()
		.from(payments)
		.where(
			and(
				eq(payments.id, params.paymentId),
				eq(payments.budgetItemId, params.itemId),
				eq(payments.weddingId, params.id)
			)
		)
		.limit(1);

	if (!existingPayment) return notFound('Data Pembayaran');

	const body = await request.json().catch(() => null);
	const parsed = updatePaymentSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;

	let resultItem: any = null;
	await db.transaction(async (tx) => {
		await tx
			.update(payments)
			.set({
				...(data.amount !== undefined ? { amount: data.amount } : {}),
				...(data.paymentType !== undefined ? { paymentType: data.paymentType } : {}),
				...(data.paymentDate ? { paymentDate: new Date(data.paymentDate) } : {}),
				...(data.payer !== undefined ? { payer: data.payer ? data.payer.trim() : null } : {}),
				...(data.paymentMethod !== undefined ? { paymentMethod: data.paymentMethod ? data.paymentMethod.trim() : null } : {}),
				...(data.notes !== undefined ? { notes: data.notes ? data.notes.trim() : null } : {}),
			})
			.where(eq(payments.id, params.paymentId));

		resultItem = await recalculateBudgetItem(tx, params.itemId);
	});

	if (resultItem && resultItem.totalPaid > resultItem.reference && !data.override) {
		return conflict(
			'PAYMENT_EXCEEDS_NEGOTIATED',
			`Total pembayaran (${resultItem.totalPaid}) melebihi nilai acuan (${resultItem.reference}). Centang konfirmasi override untuk melanjutkan.`
		);
	}

	const [updatedPayment] = await db
		.select()
		.from(payments)
		.where(eq(payments.id, params.paymentId))
		.limit(1);

	return ok({
		payment: updatedPayment,
		budgetItem: resultItem,
	});
};

// DELETE /api/weddings/:id/budget/items/:itemId/payments/:paymentId
export const DELETE: RequestHandler = async ({ params, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existingPayment] = await db
		.select()
		.from(payments)
		.where(
			and(
				eq(payments.id, params.paymentId),
				eq(payments.budgetItemId, params.itemId),
				eq(payments.weddingId, params.id)
			)
		)
		.limit(1);

	if (!existingPayment) return notFound('Data Pembayaran');

	let resultItem: any = null;
	await db.transaction(async (tx) => {
		await tx.delete(payments).where(eq(payments.id, params.paymentId));
		resultItem = await recalculateBudgetItem(tx, params.itemId);
	});

	return ok({
		deleted: true,
		paymentId: params.paymentId,
		budgetItem: resultItem,
	});
};
