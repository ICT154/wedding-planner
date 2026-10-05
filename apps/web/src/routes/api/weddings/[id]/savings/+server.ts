import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { savingsGoals, savingsTransactions } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, created, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { calculateSavings } from '@wedding/shared-utils';
import { z } from 'zod';

// GET /api/weddings/:id/savings
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [goal] = await db
		.select()
		.from(savingsGoals)
		.where(eq(savingsGoals.weddingId, params.id))
		.limit(1);

	if (!goal) return ok(null);

	const txList = await db
		.select()
		.from(savingsTransactions)
		.where(eq(savingsTransactions.savingsGoalId, goal.id))
		.orderBy(savingsTransactions.transactionMonth, savingsTransactions.createdAt);

	const portfolioNet = txList.reduce((sum, t: any) => {
		const amt = Number(t.actualAmount) || 0;
		if (t.depositType === 'investment_loss') return sum - amt;
		return sum + amt;
	}, 0);
	const realCurrentSavings = txList.length > 0 ? portfolioNet : goal.currentSavings;

	// Ambil wedding date untuk kalkulasi
	const { weddings } = await import('$lib/server/db/schema');
	const [wedding] = await db
		.select({ weddingDate: weddings.weddingDate })
		.from(weddings)
		.where(eq(weddings.id, params.id))
		.limit(1);

	const calculation = wedding?.weddingDate
		? calculateSavings({
				savingsTarget: goal.savingsTarget,
				currentSavings: realCurrentSavings,
				weddingDate: new Date(wedding.weddingDate),
				transactions: txList,
			})
		: null;

	return ok({ goal, transactions: txList, calculation, weddingDate: wedding?.weddingDate });
};

const createGoalSchema = z.object({
	savingsTarget: z.number().int().positive(),
	currentSavings: z.number().int().min(0).default(0),
	startDate: z.string().date(),
});

// POST /api/weddings/:id/savings
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	const parsed = createGoalSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	// Hitung required monthly saving menggunakan wedding date
	const { weddings } = await import('$lib/server/db/schema');
	const [wedding] = await db
		.select({ weddingDate: weddings.weddingDate })
		.from(weddings)
		.where(eq(weddings.id, params.id))
		.limit(1);

	if (!wedding?.weddingDate) return notFound('Wedding date belum diset');

	// Cek apakah goal sudah ada untuk wedding ini (mode edit vs create baru)
	const [existingGoal] = await db
		.select()
		.from(savingsGoals)
		.where(eq(savingsGoals.weddingId, params.id))
		.limit(1);

	let txList: Array<any> = [];
	if (existingGoal) {
		txList = await db
			.select()
			.from(savingsTransactions)
			.where(eq(savingsTransactions.savingsGoalId, existingGoal.id));
	}

	const portfolioNet = txList.reduce((sum, t: any) => {
		const amt = Number(t.actualAmount) || 0;
		if (t.depositType === 'investment_loss') return sum - amt;
		return sum + amt;
	}, 0);
	const realCurrentSavings = txList.length > 0 ? portfolioNet : parsed.data.currentSavings;

	const calc = calculateSavings({
		savingsTarget: parsed.data.savingsTarget,
		currentSavings: realCurrentSavings,
		weddingDate: new Date(wedding.weddingDate),
		transactions: txList,
	});

	let goalId = existingGoal?.id;

	if (existingGoal) {
		await db
			.update(savingsGoals)
			.set({
				savingsTarget: parsed.data.savingsTarget,
				currentSavings: realCurrentSavings,
				startDate: new Date(parsed.data.startDate),
				monthlyTarget: calc.requiredMonthlySaving,
				updatedAt: new Date(),
			})
			.where(eq(savingsGoals.id, existingGoal.id));
	} else {
		goalId = generateId();
		await db.insert(savingsGoals).values({
			id: goalId,
			weddingId: params.id,
			savingsTarget: parsed.data.savingsTarget,
			currentSavings: realCurrentSavings,
			startDate: new Date(parsed.data.startDate),
			monthlyTarget: calc.requiredMonthlySaving,
			createdAt: new Date(),
			updatedAt: new Date(),
		});
	}

	const [goal] = await db.select().from(savingsGoals).where(eq(savingsGoals.id, goalId!)).limit(1);
	return ok({ goal, calculation: calc });
};

export const PUT: RequestHandler = POST;
export const PATCH: RequestHandler = POST;
