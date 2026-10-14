import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { guestGifts, guestGroups, guests, auditLogs } from '$lib/server/db/schema';
import { requireMember } from '$lib/server/utils/guards';
import { ok, created, validationError, notFound } from '$lib/server/utils/response';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';
import { eq, desc, and, sql } from 'drizzle-orm';
import { z } from 'zod';

const createGiftSchema = z.object({
	guestGroupId: z.string().optional().nullable(),
	guestId: z.string().optional().nullable(),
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
			updatedAt: guestGifts.updatedAt,
			groupName: guestGroups.groupName,
			relationshipCategory: guestGroups.relationshipCategory
		})
		.from(guestGifts)
		.leftJoin(guestGroups, eq(guestGifts.guestGroupId, guestGroups.id))
		.where(eq(guestGifts.weddingId, weddingId))
		.orderBy(desc(guestGifts.receivedAt));

	// Hitung jumlah revisi/edit dari audit_logs
	const auditCounts = await db
		.select({
			entityId: auditLogs.entityId,
			count: sql<number>`count(*)`.as('count'),
		})
		.from(auditLogs)
		.where(
			and(
				eq(auditLogs.weddingId, weddingId),
				eq(auditLogs.entityType, 'guest_gift'),
				eq(auditLogs.action, 'gift.update')
			)
		)
		.groupBy(auditLogs.entityId);

	const updateCountMap = new Map(auditCounts.map((r) => [r.entityId, Number(r.count)]));

	const enrichedList = list.map((item) => {
		const logsCount = updateCountMap.get(item.id) || 0;
		const isTimeEdited =
			item.updatedAt && item.createdAt
				? Math.abs(new Date(item.updatedAt).getTime() - new Date(item.createdAt).getTime()) > 2000
				: false;
		const editCount = logsCount > 0 ? logsCount : (isTimeEdited ? 1 : 0);
		return {
			...item,
			editCount,
			isEdited: editCount > 0,
		};
	});

	// Hitung KPI ringkasan
	let totalCash = 0;
	let totalTransfer = 0;
	let physicalGiftCount = 0;

	for (const item of enrichedList) {
		const amt = Number(item.amount ?? 0);
		if (item.giftType === 'cash') totalCash += amt;
		else if (item.giftType === 'transfer') totalTransfer += amt;
		else if (item.giftType === 'physical_gift') physicalGiftCount++;
	}

	const totalAmount = totalCash + totalTransfer;

	// Filter jika query parameter ada
	const filtered = enrichedList.filter((item) => {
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

export const POST: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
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

	// Catat IP dan User-Agent
	let ip = '127.0.0.1';
	try {
		ip = getClientAddress();
	} catch {
		const xff = request.headers.get('x-forwarded-for');
		ip = xff ? xff.split(',')[0].trim() : (request.headers.get('x-real-ip') || '127.0.0.1');
	}
	const userAgent = request.headers.get('user-agent') || 'Unknown Device';

	// Audit log
	await createAuditLog({
		weddingId,
		userId: guard.user.id,
		action: 'gift.create',
		entityType: 'guest_gift',
		entityId: giftId,
		newValues: parsed.data,
		ipAddress: ip,
		userAgent,
	});

	return created({ id: giftId, message: 'Tanda kasih / amplop berhasil dicatat' });
};
