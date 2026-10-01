import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { budgetItems, budgetCategories, vendors } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, created, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

// GET /api/weddings/:id/budget/items
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const items = await db
		.select()
		.from(budgetItems)
		.where(eq(budgetItems.weddingId, params.id));

	return ok(items);
};

const createItemSchema = z.object({
	categoryId: z.string().min(1),
	name: z.string().min(1).max(200),
	plannedCost: z.number().int().min(0),
	negotiatedCost: z.number().int().min(0).optional(),
	paymentDueDate: z.string().date().optional(),
	vendorId: z.string().optional(),
	payer: z.string().max(100).optional(),
	notes: z.string().optional(),
});

// POST /api/weddings/:id/budget/items
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	const parsed = createItemSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;
	const isOverBudget = data.negotiatedCost != null && data.negotiatedCost > data.plannedCost;
	const id = generateId();

	await db.insert(budgetItems).values({
		id,
		weddingId: params.id,
		categoryId: data.categoryId,
		name: data.name,
		plannedCost: data.plannedCost,
		negotiatedCost: data.negotiatedCost,
		paidAmount: 0,
		paymentDueDate: data.paymentDueDate ? new Date(data.paymentDueDate) : undefined,
		paymentStatus: 'unpaid',
		vendorId: data.vendorId,
		payer: data.payer,
		notes: data.notes,
		isOverBudget,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	const [createdItem] = await db
		.select()
		.from(budgetItems)
		.where(eq(budgetItems.id, id))
		.limit(1);

	return created(createdItem);
};
