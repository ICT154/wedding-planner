import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { guestGroups, guests, invitations, rsvps, qrTokens } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';

// GET /api/weddings/:id/guests
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const search = url.searchParams.get('q')?.toLowerCase();
	const rsvpFilter = url.searchParams.get('rsvp');
	const categoryFilter = url.searchParams.get('category');

	const allGroups = await db
		.select()
		.from(guestGroups)
		.where(eq(guestGroups.weddingId, params.id));

	const allGuests = await db
		.select()
		.from(guests)
		.where(eq(guests.weddingId, params.id));

	const allInvitations = await db
		.select()
		.from(invitations)
		.where(eq(invitations.weddingId, params.id));

	const allRsvps = await db
		.select()
		.from(rsvps)
		.where(eq(rsvps.weddingId, params.id));

	const allTokens = await db.select().from(qrTokens);

	let enriched = allGroups.map((group) => {
		const groupGuests = allGuests.filter((g) => g.groupId === group.id);
		const invitation = allInvitations.find((inv) => inv.guestGroupId === group.id);
		const rsvp = invitation ? allRsvps.find((r) => r.invitationId === invitation.id) : null;
		const qrToken = invitation ? allTokens.find((t) => t.invitationId === invitation.id) : null;

		return {
			...group,
			guests: groupGuests,
			invitation: invitation
				? {
						...invitation,
						rsvp: rsvp ?? { status: 'pending', attendeesCount: groupGuests.length || 1 },
						qrToken: qrToken?.token ?? null,
				  }
				: null,
		};
	});

	if (categoryFilter) {
		enriched = enriched.filter((g) => g.relationshipCategory === categoryFilter);
	}

	if (rsvpFilter) {
		enriched = enriched.filter((g) => g.invitation?.rsvp?.status === rsvpFilter);
	}

	if (search) {
		enriched = enriched.filter(
			(g) =>
				g.groupName.toLowerCase().includes(search) ||
				g.guests.some((guest) => guest.name.toLowerCase().includes(search))
		);
	}

	return ok(enriched);
};
