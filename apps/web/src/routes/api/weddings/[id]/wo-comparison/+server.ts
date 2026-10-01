import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { woComparisons, budgetItems, vendors, tasks } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, created, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import type { WoDiyComparison } from '@wedding/shared-types';
import { z } from 'zod';

// GET /api/weddings/:id/wo-comparison
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [woComp] = await db
		.select()
		.from(woComparisons)
		.where(eq(woComparisons.weddingId, params.id))
		.limit(1);

	// Calculate DIY metrics from live data
	const allItems = await db
		.select()
		.from(budgetItems)
		.where(eq(budgetItems.weddingId, params.id));

	const allVendors = await db
		.select()
		.from(vendors)
		.where(eq(vendors.weddingId, params.id));

	const allTasks = await db
		.select()
		.from(tasks)
		.where(eq(tasks.weddingId, params.id));

	const diyTotalCost = allItems.reduce(
		(sum, item) => sum + (item.negotiatedCost ?? item.plannedCost ?? 0),
		0
	);

	const diyVendorCount = allVendors.filter((v) => v.status === 'booked').length;
	const diyTaskCount = allTasks.length;
	const diyCoordHours = Math.max(10, diyVendorCount * 2.5); // rule of thumb 2.5 hours per vendor/week
	const riskLevel: 'low' | 'medium' | 'high' =
		diyVendorCount > 10 ? 'high' : diyVendorCount > 5 ? 'medium' : 'low';

	const woPackagePrice = woComp?.packagePrice ?? 0;
	const woHours = parseFloat(woComp?.estimatedCoordHoursPerWeek ?? '3') || 3;
	const included = Array.isArray(woComp?.includedServices) ? (woComp.includedServices as string[]) : [];
	const excluded = Array.isArray(woComp?.excludedServices) ? (woComp.excludedServices as string[]) : [];

	const comparison: WoDiyComparison = {
		wo: {
			packagePrice: woPackagePrice,
			includedServices: included,
			excludedServices: excluded,
			vendorsManaged: 1, // WO manages everything
			estimatedCoordHoursPerWeek: woHours,
			userEffortDescription: woComp?.userEffortDescription ?? 'Hanya koordinasi dengan 1 Wedding Organizer.',
		},
		diy: {
			totalCost: diyTotalCost,
			vendorCount: diyVendorCount || allVendors.length,
			taskCount: diyTaskCount,
			estimatedCoordHoursPerWeek: diyCoordHours,
			riskLevel,
		},
		comparison: {
			costDifference: woPackagePrice - diyTotalCost, // positive = DIY cheaper
			effortDifference: Math.round(diyCoordHours - woHours), // positive = DIY more effort
			vendorDifference: (diyVendorCount || allVendors.length) - 1,
		},
	};

	return ok({
		record: woComp ?? null,
		comparison,
	});
};

const woComparisonSchema = z.object({
	woVendorId: z.string().optional().nullable(),
	packagePrice: z.number().int().min(0),
	includedServices: z.array(z.string()),
	excludedServices: z.array(z.string()).optional(),
	estimatedCoordHoursPerWeek: z.string().optional(),
	userEffortDescription: z.string().optional(),
});

// POST /api/weddings/:id/wo-comparison
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	const parsed = woComparisonSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const [existing] = await db
		.select()
		.from(woComparisons)
		.where(eq(woComparisons.weddingId, params.id))
		.limit(1);

	if (existing) {
		await db
			.update(woComparisons)
			.set({
				woVendorId: parsed.data.woVendorId,
				packagePrice: parsed.data.packagePrice,
				includedServices: parsed.data.includedServices,
				excludedServices: parsed.data.excludedServices ?? [],
				estimatedCoordHoursPerWeek: parsed.data.estimatedCoordHoursPerWeek ?? '3',
				userEffortDescription: parsed.data.userEffortDescription,
				updatedAt: new Date(),
			})
			.where(eq(woComparisons.id, existing.id));

		const [updated] = await db
			.select()
			.from(woComparisons)
			.where(eq(woComparisons.id, existing.id))
			.limit(1);

		return ok(updated);
	}

	const id = generateId();
	await db.insert(woComparisons).values({
		id,
		weddingId: params.id,
		woVendorId: parsed.data.woVendorId,
		packagePrice: parsed.data.packagePrice,
		includedServices: parsed.data.includedServices,
		excludedServices: parsed.data.excludedServices ?? [],
		estimatedCoordHoursPerWeek: parsed.data.estimatedCoordHoursPerWeek ?? '3',
		userEffortDescription: parsed.data.userEffortDescription,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	const [createdRecord] = await db
		.select()
		.from(woComparisons)
		.where(eq(woComparisons.id, id))
		.limit(1);

	return created(createdRecord);
};
