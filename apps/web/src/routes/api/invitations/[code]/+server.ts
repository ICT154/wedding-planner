import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { invitations, guestGroups, guests, rsvps, weddings, qrTokens } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, notFound } from '$lib/server/utils/response';

// GET /api/invitations/:code — Public endpoint for RSVP page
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

	return ok({
		invitation: {
			code: invitation.invitationCode,
			deliveryStatus: invitation.deliveryStatus,
		},
		wedding,
		group: {
			name: group?.groupName,
			notes: group?.notes,
		},
		guests: groupGuests,
		rsvp: rsvp ?? { status: 'pending', attendeesCount: 1 },
		qrToken: token?.token ?? null,
	});
};
