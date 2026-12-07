import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import {
	invitations,
	guestGroups,
	guests,
	rsvps,
	weddings,
	qrTokens,
	invitationWishes,
} from '$lib/server/db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';
import { ok, notFound } from '$lib/server/utils/response';
import { ensureWeddingInvitation } from '$lib/server/invitation/defaults';

// GET /api/invitations/:code — Public endpoint for personal RSVP & full invitation page
export const GET: RequestHandler = async ({ params }) => {
	const code = params.code.trim();

	const [invitation] = await db
		.select()
		.from(invitations)
		.where(eq(invitations.invitationCode, code))
		.limit(1);

	if (!invitation) return notFound('Undangan');

	const [wedding] = await db
		.select({
			brideName: weddings.brideName,
			groomName: weddings.groomName,
			weddingDate: weddings.weddingDate,
			venueCity: weddings.venueCity,
			rsvpDeadline: weddings.rsvpDeadline,
			status: weddings.status,
		})
		.from(weddings)
		.where(eq(weddings.id, invitation.weddingId))
		.limit(1);

	const [group] = await db
		.select()
		.from(guestGroups)
		.where(eq(guestGroups.id, invitation.guestGroupId))
		.limit(1);

	const groupGuests = await db
		.select({
			id: guests.id,
			name: guests.name,
			isPrimaryContact: guests.isPrimaryContact,
			allowsPlusOne: guests.allowsPlusOne,
			plusOneName: guests.plusOneName,
		})
		.from(guests)
		.where(eq(guests.groupId, invitation.guestGroupId));

	const [rsvp] = await db
		.select()
		.from(rsvps)
		.where(eq(rsvps.invitationId, invitation.id))
		.limit(1);

	const [token] = await db
		.select({ token: qrTokens.token })
		.from(qrTokens)
		.where(eq(qrTokens.invitationId, invitation.id))
		.limit(1);

	const ensuredOnline = await ensureWeddingInvitation(invitation.weddingId);

	const wishes = await db
		.select({
			id: invitationWishes.id,
			weddingId: invitationWishes.weddingId,
			senderName: invitationWishes.senderName,
			attendance: invitationWishes.attendance,
			attendeesCount: invitationWishes.attendeesCount,
			message: invitationWishes.message,
			createdAt: invitationWishes.createdAt,
		})
		.from(invitationWishes)
		.where(
			and(
				eq(invitationWishes.weddingId, invitation.weddingId),
				eq(invitationWishes.isHidden, false)
			)
		)
		.orderBy(desc(invitationWishes.createdAt))
		.limit(20);

	const [{ totalWishes }] = await db
		.select({ totalWishes: sql<number>`count(*)` })
		.from(invitationWishes)
		.where(
			and(
				eq(invitationWishes.weddingId, invitation.weddingId),
				eq(invitationWishes.isHidden, false)
			)
		);

	return ok({
		invitation: {
			code: invitation.invitationCode,
			deliveryStatus: invitation.deliveryStatus,
		},
		wedding: wedding
			? {
					...wedding,
					weddingDate: wedding.weddingDate
						? wedding.weddingDate.toISOString().split('T')[0]
						: null,
					rsvpDeadline: wedding.rsvpDeadline
						? wedding.rsvpDeadline.toISOString().split('T')[0]
						: null,
				}
			: null,
		group: {
			name: group?.groupName,
			notes: group?.notes,
		},
		guests: groupGuests,
		rsvp: rsvp ?? { status: 'pending', attendeesCount: 1 },
		qrToken: token?.token ?? null,
		onlineInvitation: ensuredOnline?.invitation ?? null,
		wishes: wishes.map((w) => ({
			...w,
			createdAt: w.createdAt ? w.createdAt.toISOString() : new Date().toISOString(),
		})),
		totalWishes: Number(totalWishes ?? 0),
	});
};
