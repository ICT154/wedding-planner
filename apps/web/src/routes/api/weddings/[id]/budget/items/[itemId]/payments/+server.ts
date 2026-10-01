import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { budgetItems, payments } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, created, forbidden, validationError, notFound, conflict } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';
import { z } from 'zod';

// POST /api/weddings/:id/budget/items/:itemId/payments
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	const schema = z.object({
		amount: z.number().int().positive(),
		paymentType: z.enum(['deposit', 'installment', 'full']),
		paymentDate: z.string().date(),
		payer: z.string().max(100).optional(),
		paymentMethod: z.string().max(50).optional(),
		notes: z.string().optional(),
		override: z.boolean().optional().default(false),
	});

	const parsed = schema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const { amount, paymentType, paymentDate, payer, paymentMethod, notes, override } = parsed.data;

	// Ambil budget item
	const [item] = await db
		.select()
		.from(budgetItems)
		.where(and(eq(budgetItems.id, params.itemId), eq(budgetItems.weddingId, params.id)))
		.limit(1);

	if (!item) return notFound('Budget item');

	const referenceAmount = item.negotiatedCost ?? item.plannedCost ?? 0;
	const currentPaid = item.paidAmount ?? 0;
	const newTotalPaid = currentPaid + amount;

	// BR-009: Cek apakah pembayaran melebihi negotiated cost
	if (newTotalPaid > referenceAmount && !override) {
		return conflict('PAYMENT_EXCEEDS_NEGOTIATED', `Pembayaran melebihi harga deal (${referenceAmount}). Gunakan field override: true untuk konfirmasi.`);
	}

	const paymentId = generateId();
	await db.transaction(async (tx) => {
		await tx.insert(payments).values({
			id: paymentId,
			budgetItemId: item.id,
			weddingId: params.id,
			amount,
			paymentType,
			paymentDate: new Date(paymentDate),
			payer,
			paymentMethod,
			notes,
			recordedBy: guard.user.id,
			createdAt: new Date(),
		});

		// Update paidAmount di budget item
		const updatedPaid = newTotalPaid;
		let newStatus: 'unpaid' | 'partial' | 'paid' | 'overdue' = 'unpaid';
		if (updatedPaid >= referenceAmount) newStatus = 'paid';
		else if (updatedPaid > 0) newStatus = 'partial';

		await tx
			.update(budgetItems)
			.set({
				paidAmount: updatedPaid,
				paymentStatus: newStatus,
				updatedAt: new Date(),
			})
			.where(eq(budgetItems.id, item.id));
	});

	// Audit log jika override
	if (override && newTotalPaid > referenceAmount) {
		await createAuditLog({
			weddingId: params.id,
			userId: guard.user.id,
			action: 'payment.override',
			entityType: 'budget_item',
			entityId: item.id,
			oldValues: { paidAmount: currentPaid, negotiatedCost: referenceAmount },
			newValues: { paidAmount: newTotalPaid, override: true },
		});
	}

	const [updatedItem] = await db
		.select()
		.from(budgetItems)
		.where(eq(budgetItems.id, item.id))
		.limit(1);

	return created({
		id: paymentId,
		budgetItemId: item.id,
		amount,
		paymentType,
		paymentDate,
		budgetItem: {
			paidAmount: updatedItem.paidAmount,
			remainingPayment: (updatedItem.negotiatedCost ?? updatedItem.plannedCost ?? 0) - (updatedItem.paidAmount ?? 0),
			paymentStatus: updatedItem.paymentStatus,
		},
	});
};

// GET /api/weddings/:id/budget/items/:itemId/payments
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [item] = await db
		.select()
		.from(budgetItems)
		.where(and(eq(budgetItems.id, params.itemId), eq(budgetItems.weddingId, params.id)))
		.limit(1);

	if (!item) return notFound('Budget item');

	const paymentList = await db
		.select()
		.from(payments)
		.where(eq(payments.budgetItemId, params.itemId));

	return ok(paymentList);
};
