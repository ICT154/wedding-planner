import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { guestGifts } from '$lib/server/db/schema';
import { requireMember } from '$lib/server/utils/guards';
import { ok, notFound, validationError } from '$lib/server/utils/response';
import { createAuditLog } from '$lib/server/utils/audit';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';

const updateGiftSchema = z.object({
	guestGroupId: z.string().optional().nullable(),
	guestId: z.string().optional().nullable(),
	giverName: z.string().min(1).optional(),
	giftType: z.enum(['cash', 'transfer', 'physical_gift']).optional(),
	amount: z.number().nonnegative().optional().nullable(),
	giftDescription: z.string().optional().nullable(),
	bankDestination: z.string().optional().nullable(),
	receivedBy: z.string().optional().nullable(),
	notes: z.string().optional().nullable()
});

export const PATCH: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;

	const { id: weddingId, giftId } = params;
	const body = await request.json().catch(() => ({}));
	const parsed = updateGiftSchema.safeParse(body);

	if (!parsed.success) {
		return validationError(
			parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message }))
		);
	}

	const [existing] = await db
		.select()
		.from(guestGifts)
		.where(and(eq(guestGifts.id, giftId), eq(guestGifts.weddingId, weddingId)))
		.limit(1);

	if (!existing) {
		return notFound('Catatan tanda kasih');
	}

	const now = new Date();
	await db
		.update(guestGifts)
		.set({
			guestGroupId: parsed.data.guestGroupId !== undefined ? parsed.data.guestGroupId : existing.guestGroupId,
			guestId: parsed.data.guestId !== undefined ? parsed.data.guestId : existing.guestId,
			giverName: parsed.data.giverName ?? existing.giverName,
			giftType: parsed.data.giftType ?? existing.giftType,
			amount: parsed.data.amount !== undefined ? parsed.data.amount : existing.amount,
			giftDescription: parsed.data.giftDescription !== undefined ? parsed.data.giftDescription : existing.giftDescription,
			bankDestination: parsed.data.bankDestination !== undefined ? parsed.data.bankDestination : existing.bankDestination,
			receivedBy: parsed.data.receivedBy !== undefined ? parsed.data.receivedBy : existing.receivedBy,
			notes: parsed.data.notes !== undefined ? parsed.data.notes : existing.notes,
			updatedAt: now
		})
		.where(eq(guestGifts.id, giftId));

	// Catat IP dan User-Agent
	let ip = '127.0.0.1';
	try {
		ip = getClientAddress();
	} catch {
		const xff = request.headers.get('x-forwarded-for');
		ip = xff ? xff.split(',')[0].trim() : (request.headers.get('x-real-ip') || '127.0.0.1');
	}
	const userAgent = request.headers.get('user-agent') || 'Unknown Device';

	await createAuditLog({
		weddingId,
		userId: guard.user.id,
		action: 'gift.update',
		entityType: 'guest_gift',
		entityId: giftId,
		oldValues: existing,
		newValues: parsed.data,
		ipAddress: ip,
		userAgent,
	});

	return ok({ message: 'Data tanda kasih berhasil diperbarui' });
};

export const DELETE: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;

	const { id: weddingId, giftId } = params;

	const [existing] = await db
		.select()
		.from(guestGifts)
		.where(and(eq(guestGifts.id, giftId), eq(guestGifts.weddingId, weddingId)))
		.limit(1);

	if (!existing) {
		return notFound('Catatan tanda kasih');
	}

	await db.delete(guestGifts).where(eq(guestGifts.id, giftId));

	// Catat IP dan User-Agent
	let ip = '127.0.0.1';
	try {
		ip = getClientAddress();
	} catch {
		const xff = request.headers.get('x-forwarded-for');
		ip = xff ? xff.split(',')[0].trim() : (request.headers.get('x-real-ip') || '127.0.0.1');
	}
	const userAgent = request.headers.get('user-agent') || 'Unknown Device';

	await createAuditLog({
		weddingId,
		userId: guard.user.id,
		action: 'gift.delete',
		entityType: 'guest_gift',
		entityId: giftId,
		oldValues: existing,
		ipAddress: ip,
		userAgent,
	});

	return ok({ message: 'Data tanda kasih berhasil dihapus' });
};
