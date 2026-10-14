import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { auditLogs, savingsTransactions, users } from '$lib/server/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { ok, notFound, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';

// GET /api/weddings/:id/savings/transactions/:txId/history
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [txRecord] = await db
		.select({
			id: savingsTransactions.id,
			savingsGoalId: savingsTransactions.savingsGoalId,
			weddingId: savingsTransactions.weddingId,
			transactionMonth: savingsTransactions.transactionMonth,
			targetAmount: savingsTransactions.targetAmount,
			actualAmount: savingsTransactions.actualAmount,
			depositType: savingsTransactions.depositType,
			instrument: savingsTransactions.instrument,
			saver: savingsTransactions.saver,
			notes: savingsTransactions.notes,
			createdAt: savingsTransactions.createdAt,
			updatedAt: savingsTransactions.updatedAt,
			recordedBy: savingsTransactions.recordedBy,
			creatorName: users.name,
			creatorEmail: users.email,
		})
		.from(savingsTransactions)
		.leftJoin(users, eq(savingsTransactions.recordedBy, users.id))
		.where(
			and(
				eq(savingsTransactions.id, params.txId),
				eq(savingsTransactions.weddingId, params.id)
			)
		)
		.limit(1);

	if (!txRecord) {
		return notFound('Transaksi tabungan');
	}

	const rawLogs = await db
		.select({
			id: auditLogs.id,
			weddingId: auditLogs.weddingId,
			userId: auditLogs.userId,
			userName: users.name,
			userEmail: users.email,
			action: auditLogs.action,
			entityType: auditLogs.entityType,
			entityId: auditLogs.entityId,
			oldValues: auditLogs.oldValues,
			newValues: auditLogs.newValues,
			ipAddress: auditLogs.ipAddress,
			userAgent: auditLogs.userAgent,
			createdAt: auditLogs.createdAt,
		})
		.from(auditLogs)
		.leftJoin(users, eq(auditLogs.userId, users.id))
		.where(
			and(
				eq(auditLogs.weddingId, params.id),
				eq(auditLogs.entityType, 'savings_transaction'),
				eq(auditLogs.entityId, params.txId)
			)
		)
		.orderBy(desc(auditLogs.createdAt));

	// Parse JSON fields if they are strings
	const logs = rawLogs.map((log) => {
		let oldVal = log.oldValues;
		let newVal = log.newValues;

		if (typeof oldVal === 'string') {
			try {
				oldVal = JSON.parse(oldVal);
			} catch {
				// keep as string
			}
		}
		if (typeof newVal === 'string') {
			try {
				newVal = JSON.parse(newVal);
			} catch {
				// keep as string
			}
		}

		return {
			...log,
			oldValues: oldVal,
			newValues: newVal,
		};
	});

	return ok({
		transaction: txRecord,
		logs,
	});
};

