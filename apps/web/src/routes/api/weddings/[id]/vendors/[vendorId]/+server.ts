import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendors, vendorPackages, vendorEvaluations, budgetItems } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { z } from 'zod';

// GET /api/weddings/:id/vendors/:vendorId
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [vendor] = await db
		.select()
		.from(vendors)
		.where(and(eq(vendors.id, params.vendorId), eq(vendors.weddingId, params.id)))
		.limit(1);

	if (!vendor) return notFound('Vendor');

	const packages = await db
		.select()
		.from(vendorPackages)
		.where(eq(vendorPackages.vendorId, params.vendorId));

	const evaluations = await db
		.select()
		.from(vendorEvaluations)
		.where(eq(vendorEvaluations.vendorId, params.vendorId));

	return ok({
		...vendor,
		packages,
		evaluations,
	});
};

const updateVendorSchema = z.object({
	name: z.string().min(1).max(200).optional(),
	category: z.enum([
		'venue',
		'catering',
		'decoration',
		'wo',
		'photography',
		'videography',
		'mua',
		'attire',
		'invitation',
		'entertainment',
		'mc',
		'souvenir',
		'transportation',
		'other',
	]).optional(),
	location: z.string().max(200).optional().nullable(),
	serviceArea: z.string().max(200).optional().nullable(),
	priceMin: z.number().int().min(0).optional().nullable(),
	priceMax: z.number().int().min(0).optional().nullable(),
	capacityMin: z.number().int().min(0).optional().nullable(),
	capacityMax: z.number().int().min(0).optional().nullable(),
	serviceType: z.string().max(50).optional().nullable(),
	eventStyle: z.string().max(100).optional().nullable(),
	contactName: z.string().max(100).optional().nullable(),
	contactPhone: z.string().max(20).optional().nullable(),
	contactIg: z.string().max(100).optional().nullable(),
	portfolioUrl: z.string().max(500).optional().nullable(),
	status: z.enum(['prospect', 'contacted', 'negotiating', 'booked', 'rejected']).optional(),
	availabilityNote: z.string().optional().nullable(),
	notes: z.string().optional().nullable(),
});

// PATCH /api/weddings/:id/vendors/:vendorId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(vendors)
		.where(and(eq(vendors.id, params.vendorId), eq(vendors.weddingId, params.id)))
		.limit(1);

	if (!existing) return notFound('Vendor');

	const body = await request.json().catch(() => null);
	const parsed = updateVendorSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	await db
		.update(vendors)
		.set({
			...parsed.data,
			updatedAt: new Date(),
		})
		.where(eq(vendors.id, params.vendorId));

	const [updated] = await db
		.select()
		.from(vendors)
		.where(eq(vendors.id, params.vendorId))
		.limit(1);

	return ok(updated);
};

// DELETE /api/weddings/:id/vendors/:vendorId
export const DELETE: RequestHandler = async ({ params, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(vendors)
		.where(and(eq(vendors.id, params.vendorId), eq(vendors.weddingId, params.id)))
		.limit(1);

	if (!existing) return notFound('Vendor');

	// Unlink from budget items if linked
	await db
		.update(budgetItems)
		.set({ vendorId: null })
		.where(eq(budgetItems.vendorId, params.vendorId));

	// Delete packages and evaluations, then vendor
	await db.transaction(async (tx) => {
		await tx.delete(vendorPackages).where(eq(vendorPackages.vendorId, params.vendorId));
		await tx.delete(vendorEvaluations).where(eq(vendorEvaluations.vendorId, params.vendorId));
		await tx.delete(vendors).where(eq(vendors.id, params.vendorId));
	});

	return ok({ message: 'Vendor berhasil dihapus' });
};
