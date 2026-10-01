import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { checkIns, guests, rsvps, guestGroups, invitations } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { ok, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';

// GET /api/weddings/:id/check-in/stats
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const allGuests = await db.select().from(guests).where(eq(guests.weddingId, params.id));
	const allRsvps = await db.select().from(rsvps).where(eq(rsvps.weddingId, params.id));
	const allCheckIns = await db
		.select()
		.from(checkIns)
		.where(eq(checkIns.weddingId, params.id))
		.orderBy(desc(checkIns.checkedInAt));

	const totalInvited = allGuests.length;
	const attendingRsvps = allRsvps.filter((r) => r.status === 'attending' || r.status === 'checked_in');
	const totalConfirmed = attendingRsvps.reduce((s, r) => s + (r.attendeesCount ?? 1), 0);
	const totalCheckedIn = allCheckIns.reduce((s, c) => s + (c.attendeesCheckedIn ?? 1), 0);
	const remainingToArrive = Math.max(0, totalConfirmed - totalCheckedIn);

	// Get latest 15 check-ins with group names
	const allInvitations = await db.select().from(invitations).where(eq(invitations.weddingId, params.id));
	const allGroups = await db.select().from(guestGroups).where(eq(guestGroups.weddingId, params.id));

	const recentList = allCheckIns.slice(0, 15).map((ci) => {
		const inv = allInvitations.find((i) => i.id === ci.invitationId);
		const grp = inv ? allGroups.find((g) => g.id === inv.guestGroupId) : null;
		return {
			id: ci.id,
			groupName: grp?.groupName ?? 'Tamu',
			attendeesCheckedIn: ci.attendeesCheckedIn,
			checkedInAt: ci.checkedInAt.toISOString(),
			isManual: ci.isManualCheckin,
			isOverride: ci.isOverride,
		};
	});

	return ok({
		totalInvited,
		totalConfirmed,
		totalCheckedIn,
		remainingToArrive,
		percentageCheckedIn: totalConfirmed > 0 ? Math.round((totalCheckedIn / totalConfirmed) * 100) : 0,
		recentCheckIns: recentList,
	});
};
