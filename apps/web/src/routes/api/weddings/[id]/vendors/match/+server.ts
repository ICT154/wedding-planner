import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendors, vendorEvaluations } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { scoreVendors, MINIMUM_ACCEPTABLE_SCORE } from '@wedding/shared-utils';
import type { VendorMatchCriteria, VendorCategory } from '@wedding/shared-types';
import { z } from 'zod';

// GET /api/weddings/:id/vendors/match?category=venue&budgetMax=50000000&guestCount=300&location=Jakarta&eventType=indoor&style=modern
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const schema = z.object({
		category: z.enum(['venue','catering','decoration','wo','photography','videography','mua','attire','invitation','entertainment','mc','souvenir','transportation','other']),
		budgetMax: z.coerce.number().int().min(0),
		guestCount: z.coerce.number().int().min(0).optional(),
		location: z.string().optional(),
		eventType: z.string().optional(),
		style: z.string().optional(),
	});

	const parsed = schema.safeParse({
		category: url.searchParams.get('category'),
		budgetMax: url.searchParams.get('budgetMax'),
		guestCount: url.searchParams.get('guestCount'),
		location: url.searchParams.get('location'),
		eventType: url.searchParams.get('eventType'),
		style: url.searchParams.get('style'),
	});

	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const criteria: VendorMatchCriteria = {
		...parsed.data,
		category: parsed.data.category as VendorCategory,
	};

	// Ambil semua vendor di wedding ini + rata-rata rating
	const allVendors = await db
		.select()
		.from(vendors)
		.where(eq(vendors.weddingId, params.id));

	// Hitung rata-rata rating per vendor
	const evaluations = await db
		.select()
		.from(vendorEvaluations);

	const ratingMap = new Map<string, number>();
	for (const v of allVendors) {
		const evals = evaluations.filter((e) => e.vendorId === v.id);
		if (evals.length > 0) {
			ratingMap.set(v.id, evals.reduce((s, e) => s + (e.rating ?? 0), 0) / evals.length);
		}
	}

	const vendorsWithRating = allVendors.map((v) => ({
		...v,
		category: v.category as any,
		status: v.status ?? 'prospect',
		averageRating: ratingMap.get(v.id) ?? null,
	}));

	const results = scoreVendors(vendorsWithRating, criteria);

	// Pisahkan: excluded vs included, filter minimum score
	const included = results
		.filter((r) => !r.excluded && r.totalScore >= MINIMUM_ACCEPTABLE_SCORE);
	const excluded = results.filter((r) => r.excluded);

	return ok({
		criteria,
		minimumScore: MINIMUM_ACCEPTABLE_SCORE,
		results: included,
		excluded,
		total: included.length,
	});
};
