import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { checkIns, qrTokens, invitations, rsvps } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const offlineSyncSchema = z.object({
	weddingId: z.string().min(1),
	items: z.array(
		z.object({
			token: z.string().min(1),
			timestamp: z.string(),
			deviceInfo: z.string().optional(),
		})
	),
});

// POST /api/check-in/sync-offline — Offline queue sync
export const POST: RequestHandler = async ({ request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;

	const body = await request.json().catch(() => null);
	const parsed = offlineSyncSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const { weddingId, items } = parsed.data;
	if (guard.weddingId !== weddingId) return forbidden();

	const results: Array<{
		token: string;
		status: 'synced' | 'conflict_already_checked_in' | 'invalid_token';
	}> = [];

	for (const item of items) {
		const [token] = await db
			.select()
			.from(qrTokens)
			.where(eq(qrTokens.token, item.token))
			.limit(1);

		if (!token) {
			results.push({ token: item.token, status: 'invalid_token' });
			continue;
		}

		// Check if already checked in on server
		const existing = await db
			.select()
			.from(checkIns)
			.where(and(eq(checkIns.invitationId, token.invitationId), eq(checkIns.isOverride, false)))
			.limit(1);

		if (existing.length > 0) {
			// BR-033: Do not overwrite server data, return conflict
			results.push({ token: item.token, status: 'conflict_already_checked_in' });
			continue;
		}

		// Insert check-in record
		const [rsvp] = await db
			.select()
			.from(rsvps)
			.where(eq(rsvps.invitationId, token.invitationId))
			.limit(1);

		const attendees = rsvp?.attendeesCount ?? 1;
		const checkInTime = new Date(item.timestamp);

		await db.transaction(async (tx) => {
			await tx.insert(checkIns).values({
				id: generateId(),
				qrTokenId: token.id,
				invitationId: token.invitationId,
				weddingId,
				checkedInAt: checkInTime,
				checkedInBy: guard.user.id,
				attendeesCheckedIn: attendees,
				isManualCheckin: false,
				deviceInfo: item.deviceInfo,
				isOfflineSynced: true,
				createdAt: new Date(),
			});

			await tx
				.update(rsvps)
				.set({
					status: 'checked_in',
					updatedAt: new Date(),
				})
				.where(eq(rsvps.invitationId, token.invitationId));
		});

		results.push({ token: item.token, status: 'synced' });
	}

	return ok({
		totalReceived: items.length,
		syncedCount: results.filter((r) => r.status === 'synced').length,
		conflictCount: results.filter((r) => r.status === 'conflict_already_checked_in').length,
		results,
	});
};
