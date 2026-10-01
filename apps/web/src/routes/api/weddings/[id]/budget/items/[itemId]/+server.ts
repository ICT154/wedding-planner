import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { budgetItems, payments } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { z } from 'zod';

const updateItemSchema = z.object({
	name: z.string().min(1).max(200).optional(),
	categoryId: z.string().min(1).optional(),
	plannedCost: z.number().int().min(0).optional(),
	negotiatedCost: z.number().int().min(0).optional().nullable(),
	paymentDueDate: z.string().optional().nullable(),
	vendorId: z.string().optional().nullable(),
	payer: z.string().max(100).optional().nullable(),
	notes: z.string().optional().nullable(),
});

// PATCH /api/weddings/:id/budget/items/:itemId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(budgetItems)
		.where(and(eq(budgetItems.id, params.itemId), eq(budgetItems.weddingId, params.id)))
		.limit(1);

	if (!existing) return notFound('Budget item');

	const body = await request.json().catch(() => null);
	const parsed = updateItemSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;
	const planned = data.plannedCost !== undefined ? data.plannedCost : existing.plannedCost;
	const negotiated = data.negotiatedCost !== undefined ? data.negotiatedCost : existing.negotiatedCost;
	const isOverBudget = negotiated != null && negotiated > planned;

	// Update payment status if needed
	const reference = negotiated ?? planned;
	let paymentStatus = existing.paymentStatus;
	if (existing.paidAmount >= reference && reference > 0) {
		paymentStatus = 'paid';
	} else if (existing.paidAmount > 0) {
		paymentStatus = 'partial';
	} else {
		paymentStatus = 'unpaid';
	}

	let dueDate: Date | null | undefined = undefined;
	if (data.paymentDueDate !== undefined) {
		if (data.paymentDueDate === null || data.paymentDueDate.trim() === '') {
			dueDate = null;
		} else {
			const parsedDate = new Date(data.paymentDueDate);
			if (!isNaN(parsedDate.getTime())) {
				dueDate = parsedDate;
			}
		}
	}

	await db
		.update(budgetItems)
		.set({
			name: data.name !== undefined ? data.name.trim() : existing.name,
			categoryId: data.categoryId !== undefined ? data.categoryId : existing.categoryId,
			plannedCost: planned,
			negotiatedCost: negotiated,
			paymentDueDate: dueDate !== undefined ? dueDate : existing.paymentDueDate,
			vendorId: data.vendorId !== undefined ? (data.vendorId?.trim() || null) : existing.vendorId,
			payer: data.payer !== undefined ? (data.payer?.trim() || null) : existing.payer,
			notes: data.notes !== undefined ? (data.notes?.trim() || null) : existing.notes,
			isOverBudget,
			paymentStatus,
			updatedAt: new Date(),
		})
		.where(eq(budgetItems.id, params.itemId));

	const [updated] = await db
		.select()
		.from(budgetItems)
		.where(eq(budgetItems.id, params.itemId))
		.limit(1);

	return ok(updated);
};

// DELETE /api/weddings/:id/budget/items/:itemId
export const DELETE: RequestHandler = async ({ params, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(budgetItems)
		.where(and(eq(budgetItems.id, params.itemId), eq(budgetItems.weddingId, params.id)))
		.limit(1);

	if (!existing) return notFound('Budget item');

	// Delete related payments first, then item
	await db.transaction(async (tx) => {
		await tx.delete(payments).where(eq(payments.budgetItemId, params.itemId));
		await tx.delete(budgetItems).where(eq(budgetItems.id, params.itemId));
	});

	return ok({ message: 'Budget item berhasil dihapus' });
};
