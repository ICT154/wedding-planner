import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import {
	weddingInvitations,
	weddings,
	invitations,
	guestGroups,
	guests,
	rsvps,
	qrTokens,
	invitationWishes,
} from '$lib/server/db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';
import { ok, notFound } from '$lib/server/utils/response';
import { serializeOnlineInvitation } from '$lib/server/invitation/defaults';

// GET /api/public/invitations/:slug?code=WD-XXXXXX&preview=1
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const slug = params.slug.trim().toLowerCase();
	const codeParam = url.searchParams.get('code')?.trim() || null;
	const isPreview = url.searchParams.get('preview') === '1';

	const [invRow] = await db
		.select()
		.from(weddingInvitations)
		.where(eq(weddingInvitations.slug, slug))
		.limit(1);

	if (!invRow) return notFound('Undangan');

	const isOwnerPreview = isPreview && locals.user && locals.weddingId === invRow.weddingId;
	if (!invRow.isPublished && !isOwnerPreview) {
		return notFound('Undangan');
	}

	const [wedding] = await db
		.select({
			id: weddings.id,
			brideName: weddings.brideName,
			groomName: weddings.groomName,
			weddingDate: weddings.weddingDate,
			venueCity: weddings.venueCity,
			rsvpDeadline: weddings.rsvpDeadline,
			status: weddings.status,
		})
		.from(weddings)
		.where(eq(weddings.id, invRow.weddingId))
		.limit(1);

	if (!wedding) return notFound('Pernikahan');

	// Increment viewCount only on real public visits
	if (!isOwnerPreview) {
		await db
			.update(weddingInvitations)
			.set({ viewCount: sql`${weddingInvitations.viewCount} + 1` })
			.where(eq(weddingInvitations.id, invRow.id));
	}

	// Optional personal guest link (?code=WD-XXXXXX)
	let personal: {
		code: string;
		group: { name: string; notes: string | null };
		guests: Array<{ id: string; name: string }>;
		rsvp: { status: string; attendeesCount: number };
		qrToken: string | null;
	} | null = null;

	if (codeParam) {
		const [guestInv] = await db
			.select()
			.from(invitations)
			.where(
				and(
					eq(invitations.invitationCode, codeParam),
					eq(invitations.weddingId, invRow.weddingId)
				)
			)
			.limit(1);

		if (guestInv) {
			const [group] = await db
				.select({ groupName: guestGroups.groupName, notes: guestGroups.notes })
				.from(guestGroups)
				.where(eq(guestGroups.id, guestInv.guestGroupId))
				.limit(1);

			const groupGuests = await db
				.select({ id: guests.id, name: guests.name })
				.from(guests)
				.where(eq(guests.groupId, guestInv.guestGroupId));

			const [rsvp] = await db
				.select({ status: rsvps.status, attendeesCount: rsvps.attendeesCount })
				.from(rsvps)
				.where(eq(rsvps.invitationId, guestInv.id))
				.limit(1);

			const [token] = await db
				.select({ token: qrTokens.token })
				.from(qrTokens)
				.where(eq(qrTokens.invitationId, guestInv.id))
				.limit(1);

			personal = {
				code: guestInv.invitationCode ?? codeParam,
				group: {
					name: group?.groupName ?? 'Tamu Undangan',
					notes: group?.notes ?? null,
				},
				guests: groupGuests,
				rsvp: {
					status: rsvp?.status ?? 'pending',
					attendeesCount: rsvp?.attendeesCount ?? Math.max(1, groupGuests.length),
				},
				qrToken: token?.token ?? null,
			};
		}
	}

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
				eq(invitationWishes.weddingId, invRow.weddingId),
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
				eq(invitationWishes.weddingId, invRow.weddingId),
				eq(invitationWishes.isHidden, false)
			)
		);

	return ok({
		wedding: {
			brideName: wedding.brideName,
			groomName: wedding.groomName,
			weddingDate: wedding.weddingDate
				? wedding.weddingDate.toISOString().split('T')[0]
				: null,
			venueCity: wedding.venueCity,
			rsvpDeadline: wedding.rsvpDeadline
				? wedding.rsvpDeadline.toISOString().split('T')[0]
				: null,
		},
		invitation: serializeOnlineInvitation(invRow),
		personal,
		wishes: wishes.map((w) => ({
			...w,
			createdAt: w.createdAt ? w.createdAt.toISOString() : new Date().toISOString(),
		})),
		totalWishes: Number(totalWishes ?? 0),
		isPreview: Boolean(isOwnerPreview),
	});
};
