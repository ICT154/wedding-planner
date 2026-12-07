import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { invitations, guestGroups, guests, weddings, rsvps, messageLogs, weddingInvitations } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { WhatsAppClient } from '$lib/server/services/whatsapp';

// POST /api/weddings/:id/invitations/send-reminder
export const POST: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [wedding] = await db
		.select()
		.from(weddings)
		.where(eq(weddings.id, params.id))
		.limit(1);

	if (!wedding || !wedding.weddingDate) {
		return notFound('Wedding date belum ditentukan');
	}

	const allInvitations = await db
		.select()
		.from(invitations)
		.where(eq(invitations.weddingId, params.id));

	const allRsvps = await db
		.select()
		.from(rsvps)
		.where(eq(rsvps.weddingId, params.id));

	// BR-027: Only send to guests with status = 'pending'
	const pendingInvitations = allInvitations.filter((inv) => {
		const r = allRsvps.find((rsvp) => rsvp.invitationId === inv.id);
		return !r || r.status === 'pending';
	});

	const allGroups = await db.select().from(guestGroups).where(eq(guestGroups.weddingId, params.id));
	const allGuests = await db.select().from(guests).where(eq(guests.weddingId, params.id));
	const allLogs = await db.select().from(messageLogs).where(eq(messageLogs.weddingId, params.id));
	const [onlineInv] = await db
		.select({ slug: weddingInvitations.slug, isPublished: weddingInvitations.isPublished })
		.from(weddingInvitations)
		.where(eq(weddingInvitations.weddingId, params.id))
		.limit(1);
	const onlineSlug = onlineInv?.isPublished ? onlineInv.slug : null;

	let sentCount = 0;
	let skippedCount = 0;

	for (const inv of pendingInvitations) {
		// BR-027: Maximum 2 reminders per guest
		const previousReminders = allLogs.filter(
			(l) => l.invitationId === inv.id && l.messageType === 'rsvp_reminder' && l.status === 'sent'
		);
		if (previousReminders.length >= 2) {
			skippedCount++;
			continue;
		}

		const group = allGroups.find((g) => g.id === inv.guestGroupId);
		if (!group) continue;

		const groupGuests = allGuests.filter((g) => g.groupId === group.id);
		const contactGuest = groupGuests.find((g) => g.isPrimaryContact && g.phone) || groupGuests.find((g) => g.phone);
		const phone = contactGuest?.phone || group.contactPhone;

		if (!phone) {
			skippedCount++;
			continue;
		}

		const text = WhatsAppClient.formatReminderText({
			guestName: group.groupName,
			brideName: wedding.brideName,
			groomName: wedding.groomName,
			weddingDate: new Date(wedding.weddingDate),
			invitationCode: inv.invitationCode ?? '',
			onlineSlug,
		});

		const res = await WhatsAppClient.sendMessage({
			weddingId: params.id,
			invitationId: inv.id,
			phone,
			text,
			messageType: 'rsvp_reminder',
		});

		if (res.success) {
			sentCount++;
		}
	}

	return ok({
		totalPending: pendingInvitations.length,
		sentCount,
		skippedCount,
	});
};
