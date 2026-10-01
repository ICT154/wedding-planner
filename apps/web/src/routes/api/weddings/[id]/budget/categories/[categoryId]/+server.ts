import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { budgetCategories, budgetItems, payments } from '$lib/server/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { z } from 'zod';

const updateCategorySchema = z.object({
	name: z.string().min(1).max(100).optional(),
	plannedAmount: z.number().int().min(0).optional(),
	sortOrder: z.number().int().optional(),
});

// PATCH /api/weddings/:id/budget/categories/:categoryId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(budgetCategories)
		.where(
			and(
				eq(budgetCategories.id, params.categoryId),
				eq(budgetCategories.weddingId, params.id)
			)
		)
		.limit(1);

	if (!existing) return notFound('Kategori Budget');

	const body = await request.json().catch(() => null);
	const parsed = updateCategorySchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;
	await db
		.update(budgetCategories)
		.set({
			...(data.name !== undefined ? { name: data.name.trim() } : {}),
			...(data.plannedAmount !== undefined ? { plannedAmount: data.plannedAmount } : {}),
			...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
			updatedAt: new Date(),
		})
		.where(eq(budgetCategories.id, params.categoryId));

	const [updated] = await db
		.select()
		.from(budgetCategories)
		.where(eq(budgetCategories.id, params.categoryId))
		.limit(1);

	return ok(updated);
};

// DELETE /api/weddings/:id/budget/categories/:categoryId
export const DELETE: RequestHandler = async ({ params, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(budgetCategories)
		.where(
			and(
				eq(budgetCategories.id, params.categoryId),
				eq(budgetCategories.weddingId, params.id)
			)
		)
		.limit(1);

	if (!existing) return notFound('Kategori Budget');

	// Cascading delete: payments -> budgetItems -> budgetCategory
	await db.transaction(async (tx) => {
		const items = await tx
			.select({ id: budgetItems.id })
			.from(budgetItems)
			.where(eq(budgetItems.categoryId, params.categoryId));

		const itemIds = items.map((i) => i.id);
		if (itemIds.length > 0) {
			await tx.delete(payments).where(inArray(payments.budgetItemId, itemIds));
			await tx.delete(budgetItems).where(eq(budgetItems.categoryId, params.categoryId));
		}

		await tx.delete(budgetCategories).where(eq(budgetCategories.id, params.categoryId));
	});

	return ok({ deleted: true, categoryId: params.categoryId });
};
