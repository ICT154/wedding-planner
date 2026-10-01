import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendors, vendorPackages, vendorEvaluations } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, created, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const vendorCategoryEnum = z.enum([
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
]);

const vendorStatusEnum = z.enum(['prospect', 'contacted', 'negotiating', 'booked', 'rejected']);

// GET /api/weddings/:id/vendors
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const categoryFilter = url.searchParams.get('category');
	const statusFilter = url.searchParams.get('status');

	let query = db.select().from(vendors).where(eq(vendors.weddingId, params.id));
	const allVendors = await query;

	let filtered = allVendors;
	if (categoryFilter) {
		filtered = filtered.filter((v) => v.category === categoryFilter);
	}
	if (statusFilter) {
		filtered = filtered.filter((v) => v.status === statusFilter);
	}

	// Fetch packages and evaluations
	const packages = await db.select().from(vendorPackages);
	const evaluations = await db.select().from(vendorEvaluations);

	const result = filtered.map((v) => {
		const pkgs = packages.filter((p) => p.vendorId === v.id);
		const evals = evaluations.filter((e) => e.vendorId === v.id);
		const avgRating = evals.length > 0 ? evals.reduce((s, e) => s + e.rating, 0) / evals.length : null;

		return {
			...v,
			packages: pkgs,
			evaluations: evals,
			averageRating: avgRating,
		};
	});

	return ok(result);
};

const createVendorSchema = z.object({
	name: z.string().min(1).max(200),
	category: z.string().min(1).max(100),
	location: z.string().max(200).optional(),
	serviceArea: z.string().max(200).optional(),
	priceMin: z.number().int().min(0).optional(),
	priceMax: z.number().int().min(0).optional(),
	capacityMin: z.number().int().min(0).optional(),
	capacityMax: z.number().int().min(0).optional(),
	serviceType: z.string().max(50).optional(),
	eventStyle: z.string().max(100).optional(),
	contactName: z.string().max(100).optional(),
	contactPhone: z.string().max(20).optional(),
	contactIg: z.string().max(100).optional(),
	portfolioUrl: z.string().max(500).optional(),
	status: vendorStatusEnum.optional().default('prospect'),
	availabilityNote: z.string().optional(),
	notes: z.string().optional(),
});

// POST /api/weddings/:id/vendors
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	const parsed = createVendorSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;
	const id = generateId();

	await db.insert(vendors).values({
		id,
		weddingId: params.id,
		name: data.name,
		category: data.category,
		location: data.location,
		serviceArea: data.serviceArea,
		priceMin: data.priceMin,
		priceMax: data.priceMax,
		capacityMin: data.capacityMin,
		capacityMax: data.capacityMax,
		serviceType: data.serviceType,
		eventStyle: data.eventStyle,
		contactName: data.contactName,
		contactPhone: data.contactPhone,
		contactIg: data.contactIg,
		portfolioUrl: data.portfolioUrl,
		status: data.status,
		availabilityNote: data.availabilityNote,
		notes: data.notes,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	const [createdVendor] = await db
		.select()
		.from(vendors)
		.where(eq(vendors.id, id))
		.limit(1);

	return created(createdVendor);
};
