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
		.orderBy(savingsTransactions.transactionMonth);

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
				currentSavings: goal.currentSavings,
				weddingDate: new Date(wedding.weddingDate),
				transactions: txList,
			})
		: null;

	return ok({ goal, transactions: txList, calculation });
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

	const calc = calculateSavings({
		savingsTarget: parsed.data.savingsTarget,
		currentSavings: parsed.data.currentSavings,
		weddingDate: new Date(wedding.weddingDate),
	});

	const id = generateId();
	await db.insert(savingsGoals).values({
		id,
		weddingId: params.id,
		savingsTarget: parsed.data.savingsTarget,
		currentSavings: parsed.data.currentSavings,
		startDate: new Date(parsed.data.startDate),
		monthlyTarget: calc.requiredMonthlySaving,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	const [goal] = await db.select().from(savingsGoals).where(eq(savingsGoals.id, id)).limit(1);
	return created({ goal, calculation: calc });
};
