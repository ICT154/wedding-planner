import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { savingsGoals, savingsTransactions } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, created, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

// GET /api/weddings/:id/savings/transactions
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const txList = await db
		.select()
		.from(savingsTransactions)
		.where(eq(savingsTransactions.weddingId, params.id))
		.orderBy(savingsTransactions.transactionMonth);

	return ok(txList);
};

const createTxSchema = z.object({
	transactionMonth: z.string().date(), // YYYY-MM-01
	targetAmount: z.number().int().min(0),
	actualAmount: z.number().int().min(0),
	notes: z.string().optional(),
});

// POST /api/weddings/:id/savings/transactions
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [goal] = await db
		.select()
		.from(savingsGoals)
		.where(eq(savingsGoals.weddingId, params.id))
		.limit(1);

	if (!goal) return notFound('Savings goal belum dibuat');

	const body = await request.json().catch(() => null);
	const parsed = createTxSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const { transactionMonth, targetAmount, actualAmount, notes } = parsed.data;
	const txDate = new Date(transactionMonth);
	const id = generateId();

	await db.transaction(async (tx) => {
		await tx.insert(savingsTransactions).values({
			id,
			savingsGoalId: goal.id,
			weddingId: params.id,
			transactionMonth: txDate,
			targetAmount,
			actualAmount,
			notes,
			recordedBy: guard.user.id,
			createdAt: new Date(),
		});

		// Recalculate total current savings
		const allTx = await tx
			.select({ actualAmount: savingsTransactions.actualAmount })
			.from(savingsTransactions)
			.where(eq(savingsTransactions.savingsGoalId, goal.id));

		const newCurrentSavings = allTx.reduce((sum, t) => sum + (t.actualAmount ?? 0), 0);

		await tx
			.update(savingsGoals)
			.set({
				currentSavings: newCurrentSavings,
				updatedAt: new Date(),
			})
			.where(eq(savingsGoals.id, goal.id));
	});

	const [createdTx] = await db
		.select()
		.from(savingsTransactions)
		.where(eq(savingsTransactions.id, id))
		.limit(1);

	return created(createdTx);
};
