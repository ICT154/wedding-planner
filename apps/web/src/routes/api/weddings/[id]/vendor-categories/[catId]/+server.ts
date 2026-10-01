import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendorCategories, vendors } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { z } from 'zod';

const updateCategorySchema = z.object({
	name: z.string().min(1).max(100).optional(),
	icon: z.string().max(50).optional().nullable(),
	sortOrder: z.number().int().optional(),
});

// PATCH /api/weddings/:id/vendor-categories/:catId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(vendorCategories)
		.where(
			and(
				eq(vendorCategories.id, params.catId),
				eq(vendorCategories.weddingId, params.id)
			)
		)
		.limit(1);

	if (!existing) return notFound('Kategori Vendor');

	const body = await request.json().catch(() => null);
	const parsed = updateCategorySchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const oldName = existing.name;
	const newName = parsed.data.name?.trim();

	await db.transaction(async (tx) => {
		await tx
			.update(vendorCategories)
			.set({
				...(newName ? { name: newName } : {}),
				...(parsed.data.icon !== undefined ? { icon: parsed.data.icon } : {}),
				...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
				updatedAt: new Date(),
			})
			.where(eq(vendorCategories.id, params.catId));

		// If name changed, also update existing vendors that use this category name
		if (newName && newName !== oldName) {
			await tx
				.update(vendors)
				.set({ category: newName })
				.where(
					and(
						eq(vendors.weddingId, params.id),
						eq(vendors.category, oldName)
					)
				);
		}
	});

	const [updated] = await db
		.select()
		.from(vendorCategories)
		.where(eq(vendorCategories.id, params.catId))
		.limit(1);

	return ok(updated);
};

// DELETE /api/weddings/:id/vendor-categories/:catId
export const DELETE: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(vendorCategories)
		.where(
			and(
				eq(vendorCategories.id, params.catId),
				eq(vendorCategories.weddingId, params.id)
			)
		)
		.limit(1);

	if (!existing) return notFound('Kategori Vendor');

	await db.transaction(async (tx) => {
		// Reassign any vendors with this category to 'Lainnya'
		await tx
			.update(vendors)
			.set({ category: 'Lainnya' })
			.where(
				and(
					eq(vendors.weddingId, params.id),
					eq(vendors.category, existing.name)
				)
			);

		await tx.delete(vendorCategories).where(eq(vendorCategories.id, params.catId));
	});

	return ok({ deleted: true, id: params.catId });
};
