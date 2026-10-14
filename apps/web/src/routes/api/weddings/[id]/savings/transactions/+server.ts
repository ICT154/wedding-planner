import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { savingsGoals, savingsTransactions, auditLogs } from '$lib/server/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { ok, created, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';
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
		.orderBy(savingsTransactions.transactionMonth, savingsTransactions.createdAt);

	// Ambil jumlah revisi/edit dari audit_logs
	const auditCounts = await db
		.select({
			entityId: auditLogs.entityId,
			count: sql<number>`count(*)`.as('count'),
		})
		.from(auditLogs)
		.where(
			and(
				eq(auditLogs.weddingId, params.id),
				eq(auditLogs.entityType, 'savings_transaction'),
				eq(auditLogs.action, 'savings_transaction.update')
			)
		)
		.groupBy(auditLogs.entityId);

	const updateCountMap = new Map(auditCounts.map((r) => [r.entityId, Number(r.count)]));

	const enrichedTxList = txList.map((t) => {
		const logsCount = updateCountMap.get(t.id) || 0;
		const isTimeEdited =
			t.updatedAt && t.createdAt
				? Math.abs(new Date(t.updatedAt).getTime() - new Date(t.createdAt).getTime()) > 2000
				: false;
		const editCount = logsCount > 0 ? logsCount : (isTimeEdited ? 1 : 0);
		return {
			...t,
			editCount,
			isEdited: editCount > 0,
		};
	});

	return ok(enrichedTxList);
};

const createTxSchema = z.object({
	transactionMonth: z.string(), // YYYY-MM-DD or YYYY-MM-01
	targetAmount: z.number().int().min(0),
	actualAmount: z.number().int().min(0),
	depositType: z.enum(['mandatory', 'extra', 'investment_gain', 'investment_loss']).default('mandatory'),
	instrument: z.enum(['bank', 'gold', 'mutual_fund', 'deposit', 'cash', 'other']).default('bank'),
	saver: z.string().optional(),
	notes: z.string().optional(),
});

// POST /api/weddings/:id/savings/transactions
export const POST: RequestHandler = async ({ params, request, locals, getClientAddress }) => {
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

	const { transactionMonth, targetAmount, actualAmount, depositType, instrument, saver, notes } = parsed.data;
	const txDate = new Date(transactionMonth);
	const id = generateId();

	let updatedSavings = 0;
	await db.transaction(async (tx) => {
		await tx.insert(savingsTransactions).values({
			id,
			savingsGoalId: goal.id,
			weddingId: params.id,
			transactionMonth: txDate,
			targetAmount,
			actualAmount,
			depositType,
			instrument,
			saver: saver ? saver.trim() : 'Mempelai Bersama (CPP & CPW)',
			notes: notes ? notes.trim() : null,
			recordedBy: guard.user.id,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		// Recalculate total current savings
		const allTx = await tx
			.select()
			.from(savingsTransactions)
			.where(eq(savingsTransactions.savingsGoalId, goal.id));

		const newCurrentSavings = allTx.reduce((sum: number, t: any) => {
			const amt = Number(t.actualAmount) || 0;
			if (t.depositType === 'investment_loss') {
				return sum - amt;
			}
			return sum + amt;
		}, 0);

		updatedSavings = Math.max(0, newCurrentSavings);

		await tx
			.update(savingsGoals)
			.set({
				currentSavings: updatedSavings,
				updatedAt: new Date(),
			})
			.where(eq(savingsGoals.id, goal.id));
	});

	const [createdTx] = await db
		.select()
		.from(savingsTransactions)
		.where(eq(savingsTransactions.id, id))
		.limit(1);

	// Catat audit log pembuatan transaksi
	let ip = '127.0.0.1';
	try {
		ip = getClientAddress();
	} catch {
		const xff = request.headers.get('x-forwarded-for');
		ip = xff ? xff.split(',')[0].trim() : (request.headers.get('x-real-ip') || '127.0.0.1');
	}
	const userAgent = request.headers.get('user-agent') || 'Unknown Device';

	await createAuditLog({
		weddingId: params.id,
		userId: guard.user.id,
		action: 'savings_transaction.create',
		entityType: 'savings_transaction',
		entityId: id,
		newValues: {
			transactionMonth: createdTx.transactionMonth,
			targetAmount: createdTx.targetAmount,
			actualAmount: createdTx.actualAmount,
			depositType: createdTx.depositType,
			instrument: createdTx.instrument,
			saver: createdTx.saver,
			notes: createdTx.notes,
		},
		ipAddress: ip,
		userAgent,
	});

	return created({
		transaction: createdTx,
		currentSavings: updatedSavings,
	});
};
