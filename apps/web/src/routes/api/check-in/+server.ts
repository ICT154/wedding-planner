import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { qrTokens, invitations, rsvps, checkIns, guestGroups } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, conflict, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';
import type { CheckInResult } from '@wedding/shared-types';
import { z } from 'zod';

// POST /api/check-in — QR scan check-in
export const POST: RequestHandler = async ({ request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;

	const body = await request.json().catch(() => null);
	const schema = z.object({
		token: z.string().min(1),
		weddingId: z.string().min(1),
		deviceInfo: z.string().optional(),
		override: z.boolean().optional().default(false),
		overrideReason: z.string().optional(),
	});

	const parsed = schema.safeParse(body);
	if (!parsed.success) {
		return ok({ status: 'invalid', message: 'Token tidak valid' } satisfies CheckInResult);
	}

	const { token, weddingId, deviceInfo, override, overrideReason } = parsed.data;

	if (guard.weddingId !== weddingId) return forbidden();

	// Cari QR token
	const [qr] = await db
		.select()
		.from(qrTokens)
		.where(eq(qrTokens.token, token))
		.limit(1);

	if (!qr) {
		return ok<CheckInResult>({
			status: 'invalid',
			message: 'QR tidak dikenal. Coba cari tamu secara manual.',
		});
	}

	if (!qr.isActive) {
		return ok<CheckInResult>({
			status: 'invalid',
			message: 'QR tidak aktif.',
		});
	}

	// Cek expired (BR-028)
	const today = new Date();
	const validFrom = new Date(qr.validFrom);
	const validUntil = new Date(qr.validUntil);
	validUntil.setHours(23, 59, 59, 999);
	if (today < validFrom || today > validUntil) {
		return ok<CheckInResult>({
			status: 'expired',
			message: `QR hanya berlaku dari ${qr.validFrom} hingga ${qr.validUntil}.`,
		});
	}

	// Cari invitation
	const [invitation] = await db
		.select()
		.from(invitations)
		.where(eq(invitations.id, qr.invitationId))
		.limit(1);

	if (!invitation) return notFound('Invitation');

	// Ambil data guest group
	const [group] = await db
		.select()
		.from(guestGroups)
		.where(eq(guestGroups.id, invitation.guestGroupId))
		.limit(1);

	// Ambil RSVP
	const [rsvp] = await db
		.select()
		.from(rsvps)
		.where(eq(rsvps.invitationId, qr.invitationId))
		.limit(1);

	const attendeesCount = rsvp?.attendeesCount ?? 1;

	// Cek sudah check-in (BR-029)
	const existingCheckIns = await db
		.select()
		.from(checkIns)
		.where(and(eq(checkIns.invitationId, qr.invitationId), eq(checkIns.isOverride, false)));

	if (existingCheckIns.length > 0 && !override) {
		const existing = existingCheckIns[0];
		return ok<CheckInResult>({
			status: 'already_checked_in',
			guestGroup: { name: group?.groupName ?? 'Unknown', attendeesCount },
			checkedInAt: existing.checkedInAt.toISOString(),
			message: `${group?.groupName} sudah check-in pukul ${existing.checkedInAt.toLocaleTimeString('id-ID')}.`,
			existingCheckIn: {
				checkedInAt: existing.checkedInAt.toISOString(),
				checkedInBy: existing.checkedInBy,
			},
		});
	}

	// Buat check-in record
	const checkInId = generateId();
	const now = new Date();

	await db.insert(checkIns).values({
		id: checkInId,
		qrTokenId: qr.id,
		invitationId: qr.invitationId,
		weddingId,
		checkedInAt: now,
		checkedInBy: guard.user.id,
		attendeesCheckedIn: attendeesCount,
		isManualCheckin: false,
		isOverride: override,
		overrideReason: override ? overrideReason : undefined,
		deviceInfo,
		isOfflineSynced: false,
		createdAt: now,
	});

	// Update RSVP status ke checked_in
	if (rsvp) {
		await db
			.update(rsvps)
			.set({ status: 'checked_in', updatedAt: now })
			.where(eq(rsvps.id, rsvp.id));
	}

	if (override) {
		await createAuditLog({
			weddingId,
			userId: guard.user.id,
			action: 'checkin.override',
			entityType: 'check_in',
			entityId: checkInId,
			newValues: { invitationId: qr.invitationId, override: true, reason: overrideReason },
		});
	}

	return ok<CheckInResult>({
		status: 'checked_in',
		guestGroup: { name: group?.groupName ?? 'Tamu', attendeesCount },
		checkedInAt: now.toISOString(),
		message: `Check-in berhasil! Selamat datang, ${group?.groupName ?? 'Tamu'} 🎉`,
	});
};
