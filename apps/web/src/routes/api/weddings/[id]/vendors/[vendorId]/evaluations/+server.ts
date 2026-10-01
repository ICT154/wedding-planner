import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendorEvaluations, vendors } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, created, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const evaluationSchema = z.object({
	rating: z.number().int().min(1).max(5),
	pros: z.string().optional(),
	cons: z.string().optional(),
	notes: z.string().optional(),
});

// POST /api/weddings/:id/vendors/:vendorId/evaluations
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [vendor] = await db
		.select()
		.from(vendors)
		.where(and(eq(vendors.id, params.vendorId), eq(vendors.weddingId, params.id)))
		.limit(1);

	if (!vendor) return notFound('Vendor');

	const body = await request.json().catch(() => null);
	const parsed = evaluationSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	// Check if already evaluated by this user
	const [existing] = await db
		.select()
		.from(vendorEvaluations)
		.where(
			and(
				eq(vendorEvaluations.vendorId, params.vendorId),
				eq(vendorEvaluations.evaluatedBy, guard.user.id)
			)
		)
		.limit(1);

	if (existing) {
		await db
			.update(vendorEvaluations)
			.set({
				rating: parsed.data.rating,
				pros: parsed.data.pros,
				cons: parsed.data.cons,
				notes: parsed.data.notes,
			})
			.where(eq(vendorEvaluations.id, existing.id));

		const [updated] = await db
			.select()
			.from(vendorEvaluations)
			.where(eq(vendorEvaluations.id, existing.id))
			.limit(1);

		return ok(updated);
	}

	const id = generateId();
	await db.insert(vendorEvaluations).values({
		id,
		vendorId: params.vendorId,
		evaluatedBy: guard.user.id,
		rating: parsed.data.rating,
		pros: parsed.data.pros,
		cons: parsed.data.cons,
		notes: parsed.data.notes,
		createdAt: new Date(),
	});

	const [evaluation] = await db
		.select()
		.from(vendorEvaluations)
		.where(eq(vendorEvaluations.id, id))
		.limit(1);

	return created(evaluation);
};
