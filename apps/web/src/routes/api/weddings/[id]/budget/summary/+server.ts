import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { budgetCategories, budgetItems, payments, weddings } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';

// GET /api/weddings/:id/budget/summary
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [wedding] = await db
		.select({ totalPlannedBudget: weddings.totalPlannedBudget, contingencyPercentage: weddings.contingencyPercentage })
		.from(weddings)
		.where(eq(weddings.id, params.id))
		.limit(1);

	const categories = await db
		.select()
		.from(budgetCategories)
		.where(eq(budgetCategories.weddingId, params.id))
		.orderBy(budgetCategories.sortOrder);

	const items = await db
		.select()
		.from(budgetItems)
		.where(eq(budgetItems.weddingId, params.id));

	const totalPlanned = wedding?.totalPlannedBudget ?? 0;
	const totalCommitted = items.reduce(
		(s, i) => s + (i.negotiatedCost ?? i.plannedCost ?? 0),
		0
	);
	const totalPaid = items.reduce((s, i) => s + (i.paidAmount ?? 0), 0);
	const totalRemaining = totalCommitted - totalPaid;
	const variance = totalCommitted - totalPlanned;
	const percentageUsed = totalPlanned > 0 ? Math.round((totalPaid / totalPlanned) * 100) : 0;
	const contingencyFund = Math.round(totalPlanned * ((wedding?.contingencyPercentage ?? 5) / 100));

	const categoriesWithItems = categories.map((cat) => {
		const catItems = items.filter((i) => i.categoryId === cat.id);
		const catCommitted = catItems.reduce(
			(s, i) => s + (i.negotiatedCost ?? i.plannedCost ?? 0),
			0
		);
		const catPaid = catItems.reduce((s, i) => s + (i.paidAmount ?? 0), 0);
		return {
			...cat,
			items: catItems,
			committed: catCommitted,
			paid: catPaid,
			remaining: catCommitted - catPaid,
		};
	});

	return ok({
		summary: {
			planned: totalPlanned,
			committed: totalCommitted,
			paid: totalPaid,
			remaining: totalRemaining,
			variance,
			percentageUsed,
			contingencyFund,
			contingencyPercentage: wedding?.contingencyPercentage ?? 5,
		},
		categories: categoriesWithItems,
	});
};
