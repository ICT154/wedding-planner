import path from 'node:path';
import { db } from '$lib/server/db';
import { weddings, weddingInvitations, type Wedding, type WeddingInvitation } from '$lib/server/db/schema';
import { eq, and, ne } from 'drizzle-orm';
import { generateId } from '$lib/server/utils/ulid';
import type {
	InvitationEvent,
	LoveStoryItem,
	GalleryPhotoItem,
	GiftAccountItem,
	InvitationTheme,
	OnlineInvitationData,
} from '@wedding/shared-types';

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function getUploadRootDir(): string {
	const configured = process.env.UPLOAD_DIR?.trim() || './static/uploads';
	return path.resolve(process.cwd(), configured);
}

export function slugifyText(input: string): string {
	const cleaned = input
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9\s-]/g, '')
		.trim()
		.replace(/[\s_-]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return cleaned.slice(0, 80);
}

export async function generateUniqueSlug(
	groomName?: string | null,
	brideName?: string | null,
	excludeWeddingId?: string
): Promise<string> {
	const firstGroom = (groomName || '').trim().split(/\s+/)[0] || '';
	const firstBride = (brideName || '').trim().split(/\s+/)[0] || '';
	const base =
		slugifyText([firstGroom, firstBride].filter(Boolean).join('-')) ||
		`undangan-${generateId().slice(-6).toLowerCase()}`;

	let candidate = base;
	let suffix = 2;

	while (true) {
		const conditions = excludeWeddingId
			? and(eq(weddingInvitations.slug, candidate), ne(weddingInvitations.weddingId, excludeWeddingId))
			: eq(weddingInvitations.slug, candidate);
		const [existing] = await db
			.select({ id: weddingInvitations.id })
			.from(weddingInvitations)
			.where(conditions)
			.limit(1);

		if (!existing) return candidate;
		candidate = `${base}-${suffix}`;
		suffix += 1;
	}
}

export function isSafeMediaUrl(url: string | null | undefined): boolean {
	if (!url || !url.trim()) return true;
	const trimmed = url.trim();
	if (trimmed.startsWith('/api/uploads/')) return true;
	try {
		const parsed = new URL(trimmed);
		return parsed.protocol === 'https:' || parsed.protocol === 'http:';
	} catch {
		return false;
	}
}

function formatDateIso(d: Date | string | null | undefined): string {
	if (!d) return new Date().toISOString().split('T')[0];
	const dateObj = typeof d === 'string' ? new Date(d) : d;
	if (Number.isNaN(dateObj.getTime())) return new Date().toISOString().split('T')[0];
	return dateObj.toISOString().split('T')[0];
}

export function buildDefaultEvents(wedding: Pick<Wedding, 'weddingDate' | 'venueCity'>): InvitationEvent[] {
	const dateStr = formatDateIso(wedding.weddingDate);
	const city = wedding.venueCity?.trim() || 'Lokasi Acara';
	return [
		{
			id: 'akad',
			title: 'Akad Nikah',
			date: dateStr,
			startTime: '08:00',
			endTime: '10:00',
			timezone: 'WIB',
			venueName: `Masjid / Gedung Akad`,
			address: city,
			mapsUrl: '',
			note: 'Mohon hadir 15 menit sebelum prosesi akad dimulai.',
		},
		{
			id: 'resepsi',
			title: 'Resepsi Pernikahan',
			date: dateStr,
			startTime: '11:00',
			endTime: '14:00',
			timezone: 'WIB',
			venueName: `Gedung Resepsi`,
			address: city,
			mapsUrl: '',
			note: '',
		},
	];
}

export function serializeOnlineInvitation(row: WeddingInvitation): OnlineInvitationData {
	const events = Array.isArray(row.events) ? (row.events as InvitationEvent[]) : [];
	const loveStory = Array.isArray(row.loveStory) ? (row.loveStory as LoveStoryItem[]) : [];
	const gallery = Array.isArray(row.gallery) ? (row.gallery as GalleryPhotoItem[]) : [];
	const giftAccounts = Array.isArray(row.giftAccounts) ? (row.giftAccounts as GiftAccountItem[]) : [];

	return {
		id: row.id,
		weddingId: row.weddingId,
		slug: row.slug,
		isPublished: Boolean(row.isPublished),
		theme: (row.theme as InvitationTheme) || 'botanical_ivory',
		coverPhotoUrl: row.coverPhotoUrl ?? null,
		heroPhotoUrl: row.heroPhotoUrl ?? null,
		musicUrl: row.musicUrl ?? null,
		musicTitle: row.musicTitle ?? null,
		openingGreeting: row.openingGreeting ?? null,
		quoteText: row.quoteText ?? null,
		quoteSource: row.quoteSource ?? null,
		groomFullName: row.groomFullName ?? null,
		groomParents: row.groomParents ?? null,
		groomPhotoUrl: row.groomPhotoUrl ?? null,
		groomInstagram: row.groomInstagram ?? null,
		brideFullName: row.brideFullName ?? null,
		brideParents: row.brideParents ?? null,
		bridePhotoUrl: row.bridePhotoUrl ?? null,
		brideInstagram: row.brideInstagram ?? null,
		events,
		loveStory,
		gallery,
		showGiftSection: Boolean(row.showGiftSection),
		giftAccounts,
		giftAddress: row.giftAddress ?? null,
		giftRecipient: row.giftRecipient ?? null,
		dressCode: row.dressCode ?? null,
		closingNote: row.closingNote ?? null,
		viewCount: row.viewCount ?? 0,
	};
}

export async function ensureWeddingInvitation(weddingId: string): Promise<{
	wedding: Wedding;
	invitation: OnlineInvitationData;
} | null> {
	const [wedding] = await db
		.select()
		.from(weddings)
		.where(eq(weddings.id, weddingId))
		.limit(1);

	if (!wedding) return null;

	const [existing] = await db
		.select()
		.from(weddingInvitations)
		.where(eq(weddingInvitations.weddingId, weddingId))
		.limit(1);

	if (existing) {
		return { wedding, invitation: serializeOnlineInvitation(existing) };
	}

	const slug = await generateUniqueSlug(wedding.groomName, wedding.brideName, weddingId);
	const now = new Date();
	const id = generateId();

	const newRecord = {
		id,
		weddingId,
		slug,
		isPublished: false,
		theme: 'botanical_ivory' as const,
		coverPhotoUrl: null,
		heroPhotoUrl: null,
		musicUrl: null,
		musicTitle: null,
		openingGreeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
		quoteText:
			'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.',
		quoteSource: 'QS. Ar-Rum: 21',
		groomFullName: wedding.groomName || null,
		groomParents: null,
		groomPhotoUrl: null,
		groomInstagram: null,
		brideFullName: wedding.brideName || null,
		brideParents: null,
		bridePhotoUrl: null,
		brideInstagram: null,
		events: buildDefaultEvents(wedding),
		loveStory: [],
		gallery: [],
		showGiftSection: true,
		giftAccounts: [],
		giftAddress: null,
		giftRecipient: null,
		dressCode: null,
		closingNote:
			'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi pernikahan kami.',
		viewCount: 0,
		createdAt: now,
		updatedAt: now,
	};

	await db.insert(weddingInvitations).values(newRecord);

	const [createdRow] = await db
		.select()
		.from(weddingInvitations)
		.where(eq(weddingInvitations.id, id))
		.limit(1);

	return {
		wedding,
		invitation: serializeOnlineInvitation(createdRow),
	};
}
