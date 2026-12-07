import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { invitations, guestGroups, guests, weddings, weddingInvitations } from '$lib/server/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { WhatsAppClient } from '$lib/server/services/whatsapp';
import { z } from 'zod';

const sendInvitationsSchema = z.object({
	invitationIds: z.array(z.string()).optional(), // If empty, send to all pending
	usePoll: z.boolean().optional().default(false),
});

// POST /api/weddings/:id/invitations/send
export const POST: RequestHandler = async ({ params, request, locals }) => {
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

	const body = await request.json().catch(() => ({}));
	const parsed = sendInvitationsSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const { invitationIds, usePoll } = parsed.data;

	// Fetch target invitations
	let targetInvitations = await db
		.select()
		.from(invitations)
		.where(eq(invitations.weddingId, params.id));

	if (invitationIds && invitationIds.length > 0) {
		targetInvitations = targetInvitations.filter((inv) => invitationIds.includes(inv.id));
	} else {
		targetInvitations = targetInvitations.filter(
			(inv) => inv.deliveryStatus === 'pending' || inv.deliveryStatus === 'failed'
		);
	}

	const allGroups = await db.select().from(guestGroups).where(eq(guestGroups.weddingId, params.id));
	const allGuests = await db.select().from(guests).where(eq(guests.weddingId, params.id));
	const [onlineInv] = await db
		.select({ slug: weddingInvitations.slug, isPublished: weddingInvitations.isPublished })
		.from(weddingInvitations)
		.where(eq(weddingInvitations.weddingId, params.id))
		.limit(1);
	const onlineSlug = onlineInv?.isPublished ? onlineInv.slug : null;

	let sentCount = 0;
	let failedCount = 0;
	const results: Array<{ id: string; groupName: string; phone: string; status: 'sent' | 'failed' }> = [];

	for (const inv of targetInvitations) {
		const group = allGroups.find((g) => g.id === inv.guestGroupId);
		if (!group) continue;

		// Get primary contact or first guest with phone
		const groupGuests = allGuests.filter((g) => g.groupId === group.id);
		const contactGuest = groupGuests.find((g) => g.isPrimaryContact && g.phone) || groupGuests.find((g) => g.phone);
		const phone = contactGuest?.phone || group.contactPhone;

		if (!phone) {
			failedCount++;
			results.push({
				id: inv.id,
				groupName: group.groupName,
				phone: '-',
				status: 'failed',
			});
			continue;
		}

		const messageText = WhatsAppClient.formatInvitationText({
			guestName: group.groupName,
			brideName: wedding.brideName,
			groomName: wedding.groomName,
			weddingDate: new Date(wedding.weddingDate),
			venueCity: wedding.venueCity,
			invitationCode: inv.invitationCode ?? '',
			onlineSlug,
		});

		const res = await WhatsAppClient.sendMessage({
			weddingId: params.id,
			invitationId: inv.id,
			phone,
			text: messageText,
			messageType: 'invitation',
			usePoll,
			pollQuestion: `Konfirmasi kehadiran ${group.groupName} pada pernikahan ${wedding.groomName} & ${wedding.brideName}?`,
		});

		if (res.success) {
			sentCount++;
			results.push({ id: inv.id, groupName: group.groupName, phone, status: 'sent' });
		} else {
			failedCount++;
			results.push({ id: inv.id, groupName: group.groupName, phone, status: 'failed' });
		}
	}

	return ok({
		total: targetInvitations.length,
		sentCount,
		failedCount,
		results,
	});
};
