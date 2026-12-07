import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import {
	weddingInvitations,
	invitationWishes,
	invitations,
	rsvps,
	notifications,
	weddings,
} from '$lib/server/db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';
import { ok, created, notFound, validationError, err } from '$lib/server/utils/response';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const createWishSchema = z.object({
	senderName: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120, 'Nama maksimal 120 karakter.'),
	attendance: z.enum(['attending', 'not_attending', 'maybe']).default('attending'),
	attendeesCount: z.number().int().min(0).max(20).optional().default(1),
	message: z
		.string()
		.trim()
		.min(3, 'Tuliskan ucapan atau doa minimal 3 karakter.')
		.max(600, 'Ucapan maksimal 600 karakter.'),
	invitationCode: z.string().trim().max(30).optional().nullable(),
});

// Simple in-memory rate limit per IP + slug (max 1 post per 8s)
const lastWishByClient = new Map<string, number>();

// GET /api/public/invitations/:slug/wishes?limit=20&offset=0
export const GET: RequestHandler = async ({ params, url }) => {
	const slug = params.slug.trim().toLowerCase();
	const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 20)));
	const offset = Math.max(0, Number(url.searchParams.get('offset') || 0));

	const [invRow] = await db
		.select({ id: weddingInvitations.id, weddingId: weddingInvitations.weddingId, isPublished: weddingInvitations.isPublished })
		.from(weddingInvitations)
		.where(eq(weddingInvitations.slug, slug))
		.limit(1);

	if (!invRow) return notFound('Undangan');

	const rows = await db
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
		.limit(limit)
		.offset(offset);

	const [{ total }] = await db
		.select({ total: sql<number>`count(*)` })
		.from(invitationWishes)
		.where(
			and(
				eq(invitationWishes.weddingId, invRow.weddingId),
				eq(invitationWishes.isHidden, false)
			)
		);

	return ok(
		rows.map((w) => ({
			...w,
			createdAt: w.createdAt ? w.createdAt.toISOString() : new Date().toISOString(),
		})),
		{ limit, total: Number(total ?? 0) }
	);
};

// POST /api/public/invitations/:slug/wishes
export const POST: RequestHandler = async ({ params, request, getClientAddress }) => {
	const slug = params.slug.trim().toLowerCase();

	const [invRow] = await db
		.select()
		.from(weddingInvitations)
		.where(eq(weddingInvitations.slug, slug))
		.limit(1);

	if (!invRow) {
		return notFound('Undangan');
	}

	let ip = 'unknown';
	try {
		ip = getClientAddress();
	} catch {
		ip = 'unknown';
	}

	const rateKey = `${ip}:${slug}`;
	const nowMs = Date.now();
	const prevMs = lastWishByClient.get(rateKey) ?? 0;
	if (nowMs - prevMs < 8000) {
		return err(429, 'RATE_LIMITED', 'Mohon tunggu beberapa detik sebelum mengirim ucapan lagi.');
	}

	const body = await request.json().catch(() => null);
	const parsed = createWishSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const input = parsed.data;
	if (!invRow.isPublished && !input.invitationCode) {
		return notFound('Undangan');
	}
	const count = input.attendance === 'not_attending' ? 0 : Math.max(1, input.attendeesCount);
	const now = new Date();
	const wishId = generateId();

	let matchedInvitationId: string | null = null;
	let syncedRsvp = false;

	if (input.invitationCode) {
		const [guestInv] = await db
			.select()
			.from(invitations)
			.where(
				and(
					eq(invitations.invitationCode, input.invitationCode),
					eq(invitations.weddingId, invRow.weddingId)
				)
			)
			.limit(1);

		if (guestInv) {
			matchedInvitationId = guestInv.id;

			// Cek batas waktu RSVP sebelum menyinkronkan status RSVP resmi
			const [wedding] = await db
				.select({ rsvpDeadline: weddings.rsvpDeadline })
				.from(weddings)
				.where(eq(weddings.id, invRow.weddingId))
				.limit(1);

			let deadlinePassed = false;
			if (wedding?.rsvpDeadline) {
				const deadline = new Date(wedding.rsvpDeadline);
				deadline.setHours(23, 59, 59, 999);
				deadlinePassed = now > deadline;
			}

			if (!deadlinePassed) {
				const [existingRsvp] = await db
					.select()
					.from(rsvps)
					.where(eq(rsvps.invitationId, guestInv.id))
					.limit(1);

				if (existingRsvp) {
					await db
						.update(rsvps)
						.set({
							status: input.attendance,
							attendeesCount: count,
							respondedAt: now,
							responseChannel: 'web',
							updatedAt: now,
						})
						.where(eq(rsvps.id, existingRsvp.id));
				} else {
					await db.insert(rsvps).values({
						id: generateId(),
						invitationId: guestInv.id,
						weddingId: invRow.weddingId,
						guestGroupId: guestInv.guestGroupId,
						status: input.attendance,
						attendeesCount: count,
						respondedAt: now,
						responseChannel: 'web',
						isManuallyOverridden: false,
						updatedAt: now,
					});
				}
				syncedRsvp = true;
			}
		}
	}

	if (!invRow.isPublished && !matchedInvitationId) {
		return notFound('Undangan');
	}

	await db.insert(invitationWishes).values({
		id: wishId,
		weddingId: invRow.weddingId,
		invitationId: matchedInvitationId,
		senderName: input.senderName,
		attendance: input.attendance,
		attendeesCount: count,
		message: input.message,
		isHidden: false,
		createdAt: now,
	});

	await db.insert(notifications).values({
		id: generateId(),
		weddingId: invRow.weddingId,
		type: 'invitation_wish',
		title: 'Ucapan & Doa Baru di Undangan Online',
		body: `${input.senderName} (${
			input.attendance === 'attending'
				? `Hadir ${count} orang`
				: input.attendance === 'not_attending'
					? 'Tidak hadir'
					: 'Masih ragu'
		}): "${input.message.slice(0, 120)}"`,
		channel: 'in_app',
		isRead: false,
		relatedEntityType: 'invitation_wish',
		relatedEntityId: wishId,
		createdAt: now,
	});

	lastWishByClient.set(rateKey, nowMs);

	return created({
		wish: {
			id: wishId,
			weddingId: invRow.weddingId,
			senderName: input.senderName,
			attendance: input.attendance,
			attendeesCount: count,
			message: input.message,
			createdAt: now.toISOString(),
		},
		syncedRsvp,
	});
};
