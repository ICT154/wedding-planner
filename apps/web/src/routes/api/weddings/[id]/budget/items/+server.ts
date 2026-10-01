import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { budgetItems, budgetCategories, vendors, payments } from '$lib/server/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { ok, created, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

// GET /api/weddings/:id/budget/items
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const rows = await db
		.select({
			item: budgetItems,
			vendorName: vendors.name,
		})
		.from(budgetItems)
		.leftJoin(vendors, eq(budgetItems.vendorId, vendors.id))
		.where(eq(budgetItems.weddingId, params.id));

	const allPayments = await db
		.select()
		.from(payments)
		.where(eq(payments.weddingId, params.id))
		.orderBy(desc(payments.paymentDate), desc(payments.createdAt));

	const itemsWithDetails = rows.map(({ item, vendorName }) => ({
		...item,
		vendorName: vendorName || null,
		payments: allPayments.filter((p) => p.budgetItemId === item.id),
	}));

	return ok(itemsWithDetails);
};

const createItemSchema = z.object({
	categoryId: z.string().min(1),
	name: z.string().min(1).max(200),
	plannedCost: z.number().int().min(0),
	negotiatedCost: z.number().int().min(0).optional().nullable(),
	paymentDueDate: z.string().optional().nullable(),
	vendorId: z.string().optional().nullable(),
	payer: z.string().max(100).optional().nullable(),
	notes: z.string().optional().nullable(),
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

	let dueDate: Date | undefined = undefined;
	if (data.paymentDueDate && data.paymentDueDate.trim() !== '') {
		const parsedDate = new Date(data.paymentDueDate);
		if (!isNaN(parsedDate.getTime())) {
			dueDate = parsedDate;
		}
	}

	await db.insert(budgetItems).values({
		id,
		weddingId: params.id,
		categoryId: data.categoryId,
		name: data.name.trim(),
		plannedCost: data.plannedCost,
		negotiatedCost: data.negotiatedCost ?? undefined,
		paidAmount: 0,
		paymentDueDate: dueDate,
		paymentStatus: 'unpaid',
		vendorId: data.vendorId ? data.vendorId.trim() : null,
		payer: data.payer ? data.payer.trim() : null,
		notes: data.notes ? data.notes.trim() : null,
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
