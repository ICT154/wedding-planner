import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { guestGifts, guestGroups, guests } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}
	if (!locals.weddingId) {
		throw redirect(302, '/dashboard');
	}

	const weddingId = locals.weddingId;

	// 1. Ambil daftar tanda kasih / amplop
	const gifts = await db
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

	// 2. Hitung KPI Ringkasan
	let totalCash = 0;
	let totalTransfer = 0;
	let physicalGiftCount = 0;

	for (const item of gifts) {
		const amt = Number(item.amount ?? 0);
		if (item.giftType === 'cash') totalCash += amt;
		else if (item.giftType === 'transfer') totalTransfer += amt;
		else if (item.giftType === 'physical_gift') physicalGiftCount++;
	}

	const totalAmount = totalCash + totalTransfer;

	// 3. Ambil daftar tamu / kelompok untuk dropdown selector
	const rawGroups = await db
		.select({
			id: guestGroups.id,
			groupName: guestGroups.groupName,
			relationshipCategory: guestGroups.relationshipCategory
		})
		.from(guestGroups)
		.where(eq(guestGroups.weddingId, weddingId))
		.orderBy(guestGroups.groupName);

	return {
		weddingId,
		gifts,
		guestGroups: rawGroups,
		summary: {
			totalAmount,
			totalCash,
			totalTransfer,
			physicalGiftCount,
			totalGivers: gifts.length
		}
	};
};
