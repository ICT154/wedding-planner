import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { budgetCategories } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, created, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

// GET /api/weddings/:id/budget/categories
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const cats = await db
		.select()
		.from(budgetCategories)
		.where(eq(budgetCategories.weddingId, params.id))
		.orderBy(budgetCategories.sortOrder);

	return ok(cats);
};

const createCategorySchema = z.object({
	name: z.string().min(1).max(100),
	plannedAmount: z.number().int().min(0),
	sortOrder: z.number().int().optional().default(0),
});

// POST /api/weddings/:id/budget/categories
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	const parsed = createCategorySchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const id = generateId();
	await db.insert(budgetCategories).values({
		id,
		weddingId: params.id,
		name: parsed.data.name,
		plannedAmount: parsed.data.plannedAmount,
		sortOrder: parsed.data.sortOrder,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	const [cat] = await db
		.select()
		.from(budgetCategories)
		.where(eq(budgetCategories.id, id))
		.limit(1);

	return created(cat);
};
