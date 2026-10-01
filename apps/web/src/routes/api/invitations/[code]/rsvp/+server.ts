import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { invitations, rsvps, weddings, notifications, guestGroups } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, notFound, conflict, validationError } from '$lib/server/utils/response';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const submitRsvpSchema = z.object({
	status: z.enum(['attending', 'not_attending', 'maybe']),
	attendeesCount: z.number().int().min(0).max(20).optional().default(1),
	notes: z.string().optional(),
});

// POST /api/invitations/:code/rsvp — Public RSVP submission
export const POST: RequestHandler = async ({ params, request }) => {
	const code = params.code.trim();

	const [invitation] = await db
		.select()
		.from(invitations)
		.where(eq(invitations.invitationCode, code))
		.limit(1);

	if (!invitation) return notFound('Undangan');

	const [wedding] = await db
		.select({ rsvpDeadline: weddings.rsvpDeadline })
		.from(weddings)
		.where(eq(weddings.id, invitation.weddingId))
		.limit(1);

	// BR-022: Check RSVP deadline
	if (wedding?.rsvpDeadline) {
		const deadline = new Date(wedding.rsvpDeadline);
		deadline.setHours(23, 59, 59, 999);
		if (new Date() > deadline) {
			return conflict(
				'RSVP_DEADLINE_PASSED',
				'Batas waktu konfirmasi kehadiran telah berakhir. Silakan hubungi calon pengantin secara langsung.'
			);
		}
	}

	const body = await request.json().catch(() => null);
	const parsed = submitRsvpSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const { status, attendeesCount } = parsed.data;
	const count = status === 'not_attending' ? 0 : Math.max(1, attendeesCount);

	const [group] = await db
		.select()
		.from(guestGroups)
		.where(eq(guestGroups.id, invitation.guestGroupId))
		.limit(1);

	const [existingRsvp] = await db
		.select()
		.from(rsvps)
		.where(eq(rsvps.invitationId, invitation.id))
		.limit(1);

	const now = new Date();

	if (existingRsvp) {
		await db
			.update(rsvps)
			.set({
				status,
				attendeesCount: count,
				respondedAt: now,
				responseChannel: 'web',
				updatedAt: now,
			})
			.where(eq(rsvps.id, existingRsvp.id));
	} else {
		await db.insert(rsvps).values({
			id: generateId(),
			invitationId: invitation.id,
			weddingId: invitation.weddingId,
			guestGroupId: invitation.guestGroupId,
			status,
			attendeesCount: count,
			respondedAt: now,
			responseChannel: 'web',
			isManuallyOverridden: false,
			updatedAt: now,
		});
	}

	// Buat notifikasi in-app
	await db.insert(notifications).values({
		id: generateId(),
		weddingId: invitation.weddingId,
		type: 'rsvp_received',
		title: 'RSVP Web Baru Diterima',
		body: `${group?.groupName ?? 'Tamu'} telah konfirmasi RSVP via web: ${
			status === 'attending' ? `✅ Hadir (${count} orang)` : '❌ Tidak Hadir'
		}`,
		channel: 'in_app',
		isRead: false,
		relatedEntityType: 'rsvp',
		createdAt: now,
	});

	return ok({
		status,
		attendeesCount: count,
		message:
			status === 'attending'
				? 'Terima kasih atas konfirmasinya! Sampai jumpa di hari bahagia kami 🎊'
				: 'Terima kasih telah memberi kabar. Doa restu Anda sangat berarti bagi kami 🙏',
	});
};
