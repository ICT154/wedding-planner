import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { guestGifts, guestGroups, guests, budgetItems, weddings, auditLogs } from '$lib/server/db/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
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
			updatedAt: guestGifts.updatedAt,
			groupName: guestGroups.groupName,
			relationshipCategory: guestGroups.relationshipCategory
		})
		.from(guestGifts)
		.leftJoin(guestGroups, eq(guestGifts.guestGroupId, guestGroups.id))
		.where(eq(guestGifts.weddingId, weddingId))
		.orderBy(desc(guestGifts.receivedAt));

	// 1b. Hitung jumlah revisi/edit dari audit_logs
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

	const enrichedGifts = gifts.map((item) => {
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

	// 1c. Hitung jumlah tanda kasih yang dihapus
	const [deletedCountRow] = await db
		.select({
			count: sql<number>`count(*)`.as('count'),
		})
		.from(auditLogs)
		.where(
			and(
				eq(auditLogs.weddingId, weddingId),
				eq(auditLogs.entityType, 'guest_gift'),
				eq(auditLogs.action, 'gift.delete')
			)
		);

	const deletedCount = Number(deletedCountRow?.count || 0);

	// 2. Hitung KPI Ringkasan Tanda Kasih
	let totalCash = 0;
	let totalTransfer = 0;
	let physicalGiftCount = 0;
	let monetaryGiversCount = 0;

	for (const item of enrichedGifts) {
		const amt = Number(item.amount ?? 0);
		if (item.giftType === 'cash') {
			totalCash += amt;
			if (amt > 0) monetaryGiversCount++;
		} else if (item.giftType === 'transfer') {
			totalTransfer += amt;
			if (amt > 0) monetaryGiversCount++;
		} else if (item.giftType === 'physical_gift') {
			physicalGiftCount++;
		}
	}

	const totalAmount = totalCash + totalTransfer;

	// 3. Ambil total pengeluaran / budget pernikahan untuk analisis Break-even (balik modal)
	const budgetRows = await db
		.select({
			plannedCost: budgetItems.plannedCost,
			negotiatedCost: budgetItems.negotiatedCost,
		})
		.from(budgetItems)
		.where(eq(budgetItems.weddingId, weddingId));

	let totalBudget = 0;
	for (const row of budgetRows) {
		const cost = row.negotiatedCost != null ? Number(row.negotiatedCost) : Number(row.plannedCost || 0);
		totalBudget += cost;
	}

	if (totalBudget === 0) {
		const [wedding] = await db
			.select({ totalPlannedBudget: weddings.totalPlannedBudget })
			.from(weddings)
			.where(eq(weddings.id, weddingId))
			.limit(1);
		if (wedding?.totalPlannedBudget) {
			totalBudget = Number(wedding.totalPlannedBudget);
		}
	}

	// 4. Ambil daftar tamu / kelompok
	const rawGroups = await db
		.select({
			id: guestGroups.id,
			groupName: guestGroups.groupName,
			relationshipCategory: guestGroups.relationshipCategory
		})
		.from(guestGroups)
		.where(eq(guestGroups.weddingId, weddingId))
		.orderBy(guestGroups.groupName);

	const allGuestsList = await db
		.select({ id: guests.id })
		.from(guests)
		.where(eq(guests.weddingId, weddingId));

	const totalGuestsCount = Math.max(1, allGuestsList.length || rawGroups.length);

	// 5. Kalkulasi Rata-rata dan Balik Modal
	const avgPerGiver = monetaryGiversCount > 0 ? Math.round(totalAmount / monetaryGiversCount) : 0;
	const avgPerGuest = Math.round(totalAmount / totalGuestsCount);
	const breakEvenPerGuest = Math.round(totalBudget / totalGuestsCount);
	const recoveryRate = totalBudget > 0 ? Math.round((totalAmount / totalBudget) * 100) : 0;
	const netDiff = totalAmount - totalBudget;

	return {
		weddingId,
		gifts: enrichedGifts,
		guestGroups: rawGroups,
		deletedCount,
		summary: {
			totalAmount,
			totalCash,
			totalTransfer,
			physicalGiftCount,
			totalGivers: enrichedGifts.length,
			monetaryGiversCount,
			totalGuestsCount,
			totalBudget,
			avgPerGiver,
			avgPerGuest,
			breakEvenPerGuest,
			recoveryRate,
			netDiff,
		}
	};
};
