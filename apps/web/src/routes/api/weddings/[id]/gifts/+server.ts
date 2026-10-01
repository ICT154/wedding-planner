import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { guestGifts, guestGroups, guests } from '$lib/server/db/schema';
import { requireMember } from '$lib/server/utils/guards';
import { ok, created, validationError, notFound } from '$lib/server/utils/response';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';
import { eq, desc } from 'drizzle-orm';
import { z } from 'zod';

const createGiftSchema = z.object({
	guestGroupId: z.string().optional(),
	guestId: z.string().optional(),
	giverName: z.string().min(1, 'Nama pemberi wajib diisi'),
	giftType: z.enum(['cash', 'transfer', 'physical_gift']).default('cash'),
	amount: z.number().nonnegative('Nominal tidak boleh negatif').optional().nullable(),
	giftDescription: z.string().optional().nullable(),
	bankDestination: z.string().optional().nullable(),
	receivedBy: z.string().optional().nullable(),
	notes: z.string().optional().nullable()
});

export const GET: RequestHandler = async ({ locals, params, url }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;

	const weddingId = params.id;
	const search = url.searchParams.get('q')?.toLowerCase() ?? '';
	const filterType = url.searchParams.get('type') ?? '';

	// Ambil semua gift untuk wedding ini
	const list = await db
		.select({
			id: guestGifts.id,
			weddingId: guestGifts.weddingId,
			guestGroupId: guestGifts.guestGroupId,
			guestId: guestGifts.guestId,
			giverName: guestGifts.giverName,
			giftType: guestGifts.giftType,
			amount: guestGifts.amount,
			giftDescription: guestGifts.giftDescription,
			bankDestination: guestGifts.bankDestination,
			receivedAt: guestGifts.receivedAt,
			receivedBy: guestGifts.receivedBy,
			notes: guestGifts.notes,
			createdAt: guestGifts.createdAt,
			groupName: guestGroups.groupName,
			relationshipCategory: guestGroups.relationshipCategory
		})
		.from(guestGifts)
		.leftJoin(guestGroups, eq(guestGifts.guestGroupId, guestGroups.id))
		.where(eq(guestGifts.weddingId, weddingId))
		.orderBy(desc(guestGifts.receivedAt));

	// Hitung KPI ringkasan
	let totalCash = 0;
	let totalTransfer = 0;
	let physicalGiftCount = 0;

	for (const item of list) {
		const amt = Number(item.amount ?? 0);
		if (item.giftType === 'cash') totalCash += amt;
		else if (item.giftType === 'transfer') totalTransfer += amt;
		else if (item.giftType === 'physical_gift') physicalGiftCount++;
	}

	const totalAmount = totalCash + totalTransfer;

	// Filter jika query parameter ada
	const filtered = list.filter((item) => {
		if (filterType && item.giftType !== filterType) return false;
		if (search) {
			const matchesGiver = item.giverName.toLowerCase().includes(search);
			const matchesGroup = item.groupName?.toLowerCase().includes(search);
			const matchesDesc = item.giftDescription?.toLowerCase().includes(search);
			if (!matchesGiver && !matchesGroup && !matchesDesc) return false;
		}
		return true;
	});

	return ok({
		gifts: filtered,
		summary: {
			totalAmount,
			totalCash,
			totalTransfer,
			physicalGiftCount,
			totalRecords: list.length
		}
	});
};

export const POST: RequestHandler = async ({ locals, params, request }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;

	const weddingId = params.id;
	const body = await request.json().catch(() => ({}));
	const parsed = createGiftSchema.safeParse(body);

	if (!parsed.success) {
		return validationError(
			parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message }))
		);
	}

	const giftId = generateId();
	const now = new Date();

	// Insert tanda kasih
	await db.insert(guestGifts).values({
		id: giftId,
		weddingId,
		guestGroupId: parsed.data.guestGroupId || null,
		guestId: parsed.data.guestId || null,
		giverName: parsed.data.giverName,
		giftType: parsed.data.giftType,
		amount: parsed.data.amount ?? 0,
		giftDescription: parsed.data.giftDescription || null,
		bankDestination: parsed.data.bankDestination || null,
		receivedBy: parsed.data.receivedBy || guard.user.name,
		notes: parsed.data.notes || null,
		receivedAt: now,
		createdAt: now,
		updatedAt: now
	});

	// Audit log
	await createAuditLog({
		weddingId,
		userId: guard.user.id,
		action: 'gift.create',
		entityType: 'guest_gift',
		entityId: giftId,
		newValues: parsed.data
	});

	return created({ id: giftId, message: 'Tanda kasih / amplop berhasil dicatat' });
};
