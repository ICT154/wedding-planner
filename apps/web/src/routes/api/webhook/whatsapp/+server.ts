import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { guests, rsvps, invitations, messageLogs, notifications } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, err } from '$lib/server/utils/response';
import { generateId } from '$lib/server/utils/ulid';
import { maskPhone } from '@wedding/shared-utils';

/**
 * POST /api/webhook/whatsapp
 * Menerima inbound message dari WA API pribadi (format Baileys webhook forward)
 * 
 * Payload format dari wa-manager.ts:
 * {
 *   session: string,
 *   from: string (remoteJid),
 *   clearFrom: string (nomor tanpa @),
 *   isGroup: boolean,
 *   messageId: string,
 *   timestamp: number,
 *   text: string,
 *   raw: object
 * }
 * 
 * Untuk poll_vote:
 * {
 *   session: string,
 *   type: 'poll_vote',
 *   from: string,
 *   poll: { pollId, selectedOption, answer: 'YA' | 'TIDAK' | 'UNKNOWN' }
 * }
 */
export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json().catch(() => null);
	if (!body) return ok({ status: 'ignored' });

	const messageId = body.messageId as string | undefined;
	const from = body.clearFrom as string | undefined; // nomor tanpa @
	const text = (body.text as string | undefined)?.trim() ?? '';
	const isPollVote = body.type === 'poll_vote';

	// Deduplication: cek provider_message_id (BR-026)
	if (messageId) {
		const existing = await db
			.select({ id: messageLogs.id })
			.from(messageLogs)
			.where(eq(messageLogs.providerMessageId, messageId))
			.limit(1);

		if (existing.length > 0) {
			console.log(`[WEBHOOK] Duplicate messageId ${messageId} — ignored`);
			return ok({ status: 'duplicate_ignored' });
		}
	}

	if (!from) return ok({ status: 'ignored_no_from' });

	// Normalize nomor HP
	const phone = from.replace(/\D/g, '');

	// Cari guest berdasarkan nomor HP
	const [guest] = await db
		.select()
		.from(guests)
		.where(eq(guests.phone, phone))
		.limit(1);

	if (!guest) {
		console.log(`[WEBHOOK] Nomor tidak dikenal: ${maskPhone(phone)}`);
		// Log saja, jangan crash
		return ok({ status: 'unknown_number' });
	}

	// Cari invitation untuk guest ini
	const [invitation] = await db
		.select({ id: invitations.id, weddingId: invitations.weddingId, guestGroupId: invitations.guestGroupId })
		.from(invitations)
		.where(eq(invitations.guestGroupId, guest.groupId ?? ''))
		.limit(1);

	if (!invitation) {
		return ok({ status: 'no_invitation' });
	}

	// Parse RSVP intent (BR-025)
	let rsvpStatus: 'attending' | 'not_attending' | null = null;

	if (isPollVote) {
		// Poll vote dari WA poll
		const answer = body.poll?.answer;
		if (answer === 'YA') rsvpStatus = 'attending';
		else if (answer === 'TIDAK') rsvpStatus = 'not_attending';
	} else {
		// Text message parsing (BR-025)
		const lower = text.toLowerCase().trim();
		const attendingKeywords = ['1', 'ya', 'hadir', 'iya', 'bisa', 'datang', 'oke', 'ok'];
		const notAttendingKeywords = ['2', 'tidak', 'tidak hadir', 'ga bisa', 'gak bisa', 'tidak bisa', 'no'];

		if (attendingKeywords.some((k) => lower === k || lower.startsWith(k + ' '))) {
			rsvpStatus = 'attending';
		} else if (notAttendingKeywords.some((k) => lower === k || lower.startsWith(k + ' '))) {
			rsvpStatus = 'not_attending';
		}
	}

	// Log pesan masuk
	const logId = generateId();
	await db.insert(messageLogs).values({
		id: logId,
		weddingId: invitation.weddingId,
		invitationId: invitation.id,
		recipientPhone: phone,
		direction: 'inbound',
		messageType: 'rsvp_response',
		providerMessageId: messageId,
		status: 'delivered',
		statusUpdatedAt: new Date(),
		rawPayload: JSON.stringify(body),
		createdAt: new Date(),
	});

	if (!rsvpStatus) {
		// Tidak bisa parse — kirim balasan instruksi (akan dilakukan oleh WA service)
		// Return instruksi ke caller
		return ok({
			status: 'parse_failed',
			replyTo: phone,
			replyText:
				'Maaf, kami tidak memahami balasan Anda. Silakan balas *1* untuk Hadir atau *2* untuk Tidak Hadir.',
		});
	}

	// Update atau buat RSVP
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
				status: rsvpStatus,
				respondedAt: now,
				responseChannel: 'whatsapp',
				updatedAt: now,
			})
			.where(eq(rsvps.id, existingRsvp.id));
	} else {
		await db.insert(rsvps).values({
			id: generateId(),
			invitationId: invitation.id,
			weddingId: invitation.weddingId,
			guestGroupId: invitation.guestGroupId,
			status: rsvpStatus,
			attendeesCount: 1,
			respondedAt: now,
			responseChannel: 'whatsapp',
			isManuallyOverridden: false,
			updatedAt: now,
		});
	}

	// Buat notifikasi in-app untuk Bride/Groom
	await db.insert(notifications).values({
		id: generateId(),
		weddingId: invitation.weddingId,
		type: 'rsvp_received',
		title: 'RSVP Baru Diterima',
		body: `${guest.name} telah RSVP: ${rsvpStatus === 'attending' ? 'Hadir' : 'Tidak Hadir'}`,
		channel: 'in_app',
		isRead: false,
		relatedEntityType: 'rsvp',
		createdAt: now,
	});

	const confirmText =
		rsvpStatus === 'attending'
			? `Terima kasih ${guest.name}. Kehadiran Anda telah tercatat dengan baik. Sampai jumpa di hari bahagia kami.`
			: `Terima kasih ${guest.name}. Kami sangat menghargai konfirmasi dari Anda. Semoga kita dapat bersilaturahmi di lain kesempatan.`;

	return ok({
		status: 'rsvp_updated',
		rsvpStatus,
		replyTo: phone,
		replyText: confirmText,
	});
};

// GET untuk health check
export const GET: RequestHandler = async () => {
	return ok({ status: 'webhook_ready', timestamp: new Date().toISOString() });
};
