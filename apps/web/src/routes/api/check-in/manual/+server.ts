import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { checkIns, invitations, rsvps, guestGroups } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';
import { z } from 'zod';

const manualCheckInSchema = z.object({
	weddingId: z.string().min(1),
	invitationId: z.string().min(1),
	attendeesCount: z.number().int().min(1).default(1),
	notes: z.string().optional(),
});

// POST /api/check-in/manual — Manual check-in without QR
export const POST: RequestHandler = async ({ request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;

	const body = await request.json().catch(() => null);
	const parsed = manualCheckInSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const { weddingId, invitationId, attendeesCount, notes } = parsed.data;
	if (guard.weddingId !== weddingId) return forbidden();

	const [invitation] = await db
		.select()
		.from(invitations)
		.where(and(eq(invitations.id, invitationId), eq(invitations.weddingId, weddingId)))
		.limit(1);

	if (!invitation) return notFound('Undangan');

	const [group] = await db
		.select()
		.from(guestGroups)
		.where(eq(guestGroups.id, invitation.guestGroupId))
		.limit(1);

	const id = generateId();
	const now = new Date();

	await db.transaction(async (tx) => {
		await tx.insert(checkIns).values({
			id,
			invitationId,
			weddingId,
			checkedInAt: now,
			checkedInBy: guard.user.id,
			attendeesCheckedIn: attendeesCount,
			isManualCheckin: true,
			overrideReason: notes ? `Manual Check-in: ${notes}` : 'Manual check-in oleh admin',
			createdAt: now,
		});

		await tx
			.update(rsvps)
			.set({
				status: 'checked_in',
				attendeesCount,
				updatedAt: now,
			})
			.where(eq(rsvps.invitationId, invitationId));
	});

	await createAuditLog({
		weddingId,
		userId: guard.user.id,
		action: 'checkin.manual',
		entityType: 'check_in',
		entityId: id,
		newValues: { invitationId, attendeesCount, manual: true },
	});

	return ok({
		id,
		groupName: group?.groupName ?? 'Tamu',
		attendeesCheckedIn: attendeesCount,
		checkedInAt: now.toISOString(),
		message: `Check-in manual berhasil untuk ${group?.groupName ?? 'Tamu'}.`,
	});
};
