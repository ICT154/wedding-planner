import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { auditLogs, guestGifts, guestGroups, users } from '$lib/server/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { ok, notFound, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';

// GET /api/weddings/:id/gifts/:giftId/history
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [giftRecord] = await db
		.select({
			id: guestGifts.id,
			weddingId: guestGifts.weddingId,
			guestGroupId: guestGifts.guestGroupId,
			guestId: guestGifts.guestId,
			giverName: guestGifts.giverName,
			giftType: guestGifts.giftType,
			amount: guestGifts.amount,
			giftDescription: guestGifts.giftDescription,
			bankDestination: guestGifts.bankDestination,
			receivedAt: guestGifts.receivedAt,
			receivedBy: guestGifts.receivedBy,
			notes: guestGifts.notes,
			createdAt: guestGifts.createdAt,
			updatedAt: guestGifts.updatedAt,
			groupName: guestGroups.groupName,
			relationshipCategory: guestGroups.relationshipCategory,
		})
		.from(guestGifts)
		.leftJoin(guestGroups, eq(guestGifts.guestGroupId, guestGroups.id))
		.where(
			and(
				eq(guestGifts.id, params.giftId),
				eq(guestGifts.weddingId, params.id)
			)
		)
		.limit(1);

	if (!giftRecord) {
		return notFound('Catatan tanda kasih');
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
				eq(auditLogs.entityType, 'guest_gift'),
				eq(auditLogs.entityId, params.giftId)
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
		gift: giftRecord,
		logs,
	});
};

