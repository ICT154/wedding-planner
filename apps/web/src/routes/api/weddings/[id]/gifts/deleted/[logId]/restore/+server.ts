import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { auditLogs, guestGifts } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';

// POST /api/weddings/:id/gifts/deleted/:logId/restore
export const POST: RequestHandler = async ({ params, request, locals, getClientAddress }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [log] = await db
		.select()
		.from(auditLogs)
		.where(
			and(
				eq(auditLogs.id, params.logId),
				eq(auditLogs.weddingId, params.id),
				eq(auditLogs.entityType, 'guest_gift'),
				eq(auditLogs.action, 'gift.delete')
			)
		)
		.limit(1);

	if (!log) {
		return notFound('Log penghapusan tanda kasih');
	}

	let oldVal: any = log.oldValues;
	if (typeof oldVal === 'string') {
		try {
			oldVal = JSON.parse(oldVal);
		} catch {
			// keep as is
		}
	}

	if (!oldVal) {
		return validationError([{ field: 'oldValues', message: 'Data cadangan tanda kasih tidak valid' }]);
	}

	const newId = generateId();
	const receivedDate = oldVal.receivedAt ? new Date(oldVal.receivedAt) : new Date();

	await db.transaction(async (tx) => {
		// 1. Masukkan kembali catatan tanda kasih ke tabel aktif
		await tx.insert(guestGifts).values({
			id: newId,
			weddingId: params.id,
			guestGroupId: oldVal.guestGroupId || null,
			guestId: oldVal.guestId || null,
			giverName: oldVal.giverName || 'Anonim / Hamba Allah',
			giftType: oldVal.giftType || 'cash',
			amount: Number(oldVal.amount) || 0,
			giftDescription: oldVal.giftDescription || null,
			bankDestination: oldVal.bankDestination || null,
			receivedBy: oldVal.receivedBy || guard.user.name,
			receivedAt: receivedDate,
			notes: oldVal.notes
				? (oldVal.notes.includes('[Dipulihkan]') ? oldVal.notes : `[Dipulihkan] ${oldVal.notes}`)
				: '[Dipulihkan dari log penghapusan]',
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		// 2. Hapus log penghapusan agar tidak bisa dipulihkan berulang
		await tx.delete(auditLogs).where(eq(auditLogs.id, log.id));
	});

	// Catat audit log pemulihan tanda kasih
	let ip = '127.0.0.1';
	try {
		ip = getClientAddress();
	} catch {
		const xff = request.headers.get('x-forwarded-for');
		ip = xff ? xff.split(',')[0].trim() : (request.headers.get('x-real-ip') || '127.0.0.1');
	}
	const userAgent = request.headers.get('user-agent') || 'Unknown Device';

	await createAuditLog({
		weddingId: params.id,
		userId: guard.user.id,
		action: 'gift.restore',
		entityType: 'guest_gift',
		entityId: newId,
		newValues: oldVal,
		ipAddress: ip,
		userAgent,
	});

	return ok({ message: 'Catatan tanda kasih berhasil dipulihkan', restoredId: newId });
};

