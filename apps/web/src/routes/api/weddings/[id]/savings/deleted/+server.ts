import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { auditLogs, users } from '$lib/server/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { ok, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';

// GET /api/weddings/:id/savings/deleted
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const logs = await db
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
				eq(auditLogs.action, 'savings_transaction.delete')
			)
		)
		.orderBy(desc(auditLogs.createdAt));

	const formatted = logs.map((log) => {
		let oldVal = log.oldValues;
		if (typeof oldVal === 'string') {
			try {
				oldVal = JSON.parse(oldVal);
			} catch {
				// keep as is
			}
		}
		return {
			...log,
			oldValues: oldVal,
		};
	});

	return ok(formatted);
};

