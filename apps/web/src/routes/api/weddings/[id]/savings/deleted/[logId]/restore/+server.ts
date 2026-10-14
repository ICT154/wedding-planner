import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { auditLogs, savingsGoals, savingsTransactions } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';

// POST /api/weddings/:id/savings/deleted/:logId/restore
export const POST: RequestHandler = async ({ params, request, locals, getClientAddress }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [log] = await db
		.select()
		.from(auditLogs)
		.where(
			and(
				eq(auditLogs.id, params.logId),
				eq(auditLogs.weddingId, params.id),
				eq(auditLogs.entityType, 'savings_transaction'),
				eq(auditLogs.action, 'savings_transaction.delete')
			)
		)
		.limit(1);

	if (!log) {
		return notFound('Log penghapusan transaksi');
	}

	const [goal] = await db
		.select()
		.from(savingsGoals)
		.where(eq(savingsGoals.weddingId, params.id))
		.limit(1);

	if (!goal) return notFound('Savings goal belum dibuat');

	let oldVal: any = log.oldValues;
	if (typeof oldVal === 'string') {
		try {
			oldVal = JSON.parse(oldVal);
		} catch {
			// keep as is
		}
	}

	if (!oldVal) {
		return validationError([{ field: 'oldValues', message: 'Data cadangan transaksi tidak valid' }]);
	}

	const newId = generateId();
	const txDate = oldVal.transactionMonth ? new Date(oldVal.transactionMonth) : new Date();

	await db.transaction(async (tx) => {
		// 1. Masukkan kembali transaksi ke tabel aktif
		await tx.insert(savingsTransactions).values({
			id: newId,
			savingsGoalId: goal.id,
			weddingId: params.id,
			transactionMonth: txDate,
			targetAmount: Number(oldVal.targetAmount) || 0,
			actualAmount: Number(oldVal.actualAmount) || 0,
			depositType: oldVal.depositType || 'mandatory',
			instrument: oldVal.instrument || 'bank',
			saver: oldVal.saver || 'Mempelai Bersama (CPP & CPW)',
			notes: oldVal.notes ? `[Dipulihkan] ${oldVal.notes}` : '[Dipulihkan dari log penghapusan]',
			recordedBy: guard.user.id,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		// 2. Hitung ulang total tabungan terkumpul
		const allTx = await tx
			.select()
			.from(savingsTransactions)
			.where(eq(savingsTransactions.savingsGoalId, goal.id));

		const newCurrentSavings = allTx.reduce((sum: number, t: any) => {
			const amt = Number(t.actualAmount) || 0;
			if (t.depositType === 'investment_loss') return sum - amt;
			return sum + amt;
		}, 0);

		await tx
			.update(savingsGoals)
			.set({
				currentSavings: Math.max(0, newCurrentSavings),
				updatedAt: new Date(),
			})
			.where(eq(savingsGoals.id, goal.id));

		// 3. Hapus log penghapusan agar tidak bisa dipulihkan berulang
		await tx.delete(auditLogs).where(eq(auditLogs.id, log.id));
	});

	// Catat audit log pemulihan transaksi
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
		action: 'savings_transaction.restore',
		entityType: 'savings_transaction',
		entityId: newId,
		newValues: oldVal,
		ipAddress: ip,
		userAgent,
	});

	return ok({ message: 'Transaksi tabungan berhasil dipulihkan', restoredId: newId });
};

