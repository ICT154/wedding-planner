import { db } from '$lib/server/db';
import { messageLogs, invitations } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { generateId } from '$lib/server/utils/ulid';
import { normalizePhone, formatDateId } from '@wedding/shared-utils';

const WA_API_URL = process.env.WA_API_URL ?? 'http://localhost:3000';
const WA_SESSION_NAME = process.env.WA_SESSION_NAME ?? 'wedding';
const APP_URL = process.env.APP_URL ?? 'http://localhost:5173';

export interface SendMessageOptions {
	weddingId: string;
	invitationId?: string;
	phone: string;
	text: string;
	messageType:
		| 'invitation'
		| 'rsvp_reminder'
		| 'payment_reminder'
		| 'rsvp_response'
		| 'task_reminder'
		| 'confirmation';
	usePoll?: boolean;
	pollQuestion?: string;
}

export class WhatsAppClient {
	/**
	 * Kirim pesan WhatsApp menggunakan whatsapp-bot-api lokal
	 */
	static async sendMessage(opts: SendMessageOptions): Promise<{ success: boolean; error?: string }> {
		const formattedPhone = normalizePhone(opts.phone);
		const logId = generateId();

		try {
			let response: Response;

			if (opts.usePoll && opts.pollQuestion) {
				// Gunakan WA poll yes/no jika diminta
				response = await fetch(`${WA_API_URL}/${WA_SESSION_NAME}/message/poll/yesno`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						to: formattedPhone,
						question: opts.pollQuestion,
						yesValue: 'Hadir',
						noValue: 'Tidak Hadir',
					}),
				});
			} else {
				// Text message biasa
				response = await fetch(`${WA_API_URL}/${WA_SESSION_NAME}/message/text`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						to: formattedPhone,
						text: opts.text,
					}),
				});
			}

			const isOk = response.ok;
			const resData = await response.json().catch(() => null);

			// Catat ke MessageLog
			await db.insert(messageLogs).values({
				id: logId,
				weddingId: opts.weddingId,
				invitationId: opts.invitationId,
				recipientPhone: formattedPhone,
				direction: 'outbound',
				messageType: opts.messageType,
				status: isOk ? 'sent' : 'failed',
				statusUpdatedAt: new Date(),
				errorMessage: isOk ? null : JSON.stringify(resData || response.statusText),
				createdAt: new Date(),
			});

			if (opts.invitationId) {
				await db
					.update(invitations)
					.set({
						deliveryStatus: isOk ? 'sent' : 'failed',
						sentAt: isOk ? new Date() : undefined,
						updatedAt: new Date(),
					})
					.where(eq(invitations.id, opts.invitationId));
			}

			return { success: isOk };
		} catch (err: any) {
			console.error(`[WA_CLIENT_ERROR] Failed to send message to ${formattedPhone}:`, err);

			await db.insert(messageLogs).values({
				id: logId,
				weddingId: opts.weddingId,
				invitationId: opts.invitationId,
				recipientPhone: formattedPhone,
				direction: 'outbound',
				messageType: opts.messageType,
				status: 'failed',
				statusUpdatedAt: new Date(),
				errorMessage: err?.message ?? 'Network error connecting to WA API',
				createdAt: new Date(),
			});

			if (opts.invitationId) {
				await db
					.update(invitations)
					.set({
						deliveryStatus: 'failed',
						updatedAt: new Date(),
					})
					.where(eq(invitations.id, opts.invitationId));
			}

			return { success: false, error: err?.message };
		}
	}

	/**
	 * Format template undangan pernikahan
	 */
	static formatInvitationText(params: {
		guestName: string;
		brideName?: string | null;
		groomName?: string | null;
		weddingDate: Date;
		venueCity?: string | null;
		invitationCode: string;
		onlineSlug?: string | null;
	}): string {
		const couple = [params.groomName, params.brideName].filter(Boolean).join(' & ') || 'Kami';
		const dateStr = formatDateId(params.weddingDate);
		const rsvpUrl = params.onlineSlug
			? `${APP_URL}/undangan/${params.onlineSlug}?code=${encodeURIComponent(params.invitationCode)}`
			: `${APP_URL}/rsvp/${params.invitationCode}`;

		return (
			`Kepada Yth. *${params.guestName}*,\n\n` +
			`Dengan penuh rasa hormat dan syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada pernikahan kami:\n\n` +
			`*${couple}*\n` +
			`Tanggal: *${dateStr}*\n` +
			(params.venueCity ? `Lokasi: *${params.venueCity}*\n\n` : '\n') +
			`Buka undangan dan konfirmasi kehadiran Anda melalui tautan resmi:\n` +
			`${rsvpUrl}\n\n` +
			`Atau balas langsung pesan ini:\n` +
			`Ketik *1* untuk Konfirmasi Hadir\n` +
			`Ketik *2* untuk Konfirmasi Tidak Hadir\n\n` +
			`Kehadiran dan doa restu Anda merupakan kehormatan besar bagi kami. Terima kasih.`
		);
	}

	/**
	 * Format template pengingat RSVP
	 */
	static formatReminderText(params: {
		guestName: string;
		brideName?: string | null;
		groomName?: string | null;
		weddingDate: Date;
		invitationCode: string;
		onlineSlug?: string | null;
	}): string {
		const couple = [params.groomName, params.brideName].filter(Boolean).join(' & ') || 'Kami';
		const dateStr = formatDateId(params.weddingDate);
		const rsvpUrl = params.onlineSlug
			? `${APP_URL}/undangan/${params.onlineSlug}?code=${encodeURIComponent(params.invitationCode)}`
			: `${APP_URL}/rsvp/${params.invitationCode}`;

		return (
			`Yth. *${params.guestName}*,\n\n` +
			`Pengingat konfirmasi kehadiran untuk pernikahan *${couple}* yang akan diselenggarakan pada *${dateStr}*.\n\n` +
			`Mohon berkenan membuka undangan dan mengisi konfirmasi kehadiran melalui tautan berikut:\n` +
			`${rsvpUrl}\n\n` +
			`Atau balas pesan ini: Ketik *1* (Hadir) atau *2* (Tidak Hadir). Terima kasih.`
		);
	}
}
