import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { weddingInvitations, invitationWishes } from '$lib/server/db/schema';
import { eq, and, ne, desc } from 'drizzle-orm';
import { ok, forbidden, notFound, validationError, conflict } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { createAuditLog } from '$lib/server/utils/audit';
import {
	ensureWeddingInvitation,
	isSafeMediaUrl,
	serializeOnlineInvitation,
	SLUG_REGEX,
} from '$lib/server/invitation/defaults';
import { z } from 'zod';

const safeUrlSchema = z
	.string()
	.max(500)
	.optional()
	.nullable()
	.refine((val) => isSafeMediaUrl(val), {
		message: 'URL harus diawali http://, https://, atau hasil upload lokal.',
	});

const eventSchema = z.object({
	id: z.string().min(1).max(60),
	title: z.string().min(1).max(120),
	date: z.string().min(1).max(30),
	startTime: z.string().min(1).max(20),
	endTime: z.string().max(30).optional().default(''),
	timezone: z.enum(['WIB', 'WITA', 'WIT']).default('WIB'),
	venueName: z.string().min(1).max(180),
	address: z.string().max(400).default(''),
	mapsUrl: safeUrlSchema.transform((v) => v ?? ''),
	note: z.string().max(300).optional().default(''),
});

const loveStorySchema = z.object({
	id: z.string().min(1).max(60),
	year: z.string().min(1).max(40),
	title: z.string().min(1).max(120),
	description: z.string().min(1).max(600),
});

const gallerySchema = z.object({
	id: z.string().min(1).max(60),
	url: z
		.string()
		.min(1)
		.max(500)
		.refine((val) => isSafeMediaUrl(val), { message: 'URL foto galeri tidak valid.' }),
	caption: z.string().max(200).optional().default(''),
});

const giftAccountSchema = z.object({
	id: z.string().min(1).max(60),
	bankName: z.string().min(1).max(80),
	accountNumber: z.string().min(1).max(60),
	accountHolder: z.string().min(1).max(120),
});

const updateInvitationSchema = z.object({
	slug: z
		.string()
		.trim()
		.toLowerCase()
		.min(3, 'Alamat link minimal 3 karakter.')
		.max(100, 'Alamat link maksimal 100 karakter.')
		.regex(SLUG_REGEX, 'Gunakan huruf kecil, angka, dan tanda hubung (-) saja.'),
	isPublished: z.boolean(),
	theme: z.enum(['botanical_ivory', 'royal_emerald', 'javanese_heritage']),
	coverPhotoUrl: safeUrlSchema,
	heroPhotoUrl: safeUrlSchema,
	musicUrl: safeUrlSchema,
	musicTitle: z.string().max(150).optional().nullable(),
	openingGreeting: z.string().max(200).optional().nullable(),
	quoteText: z.string().max(1000).optional().nullable(),
	quoteSource: z.string().max(150).optional().nullable(),
	groomFullName: z.string().max(150).optional().nullable(),
	groomParents: z.string().max(255).optional().nullable(),
	groomPhotoUrl: safeUrlSchema,
	groomInstagram: z.string().max(100).optional().nullable(),
	brideFullName: z.string().max(150).optional().nullable(),
	brideParents: z.string().max(255).optional().nullable(),
	bridePhotoUrl: safeUrlSchema,
	brideInstagram: z.string().max(100).optional().nullable(),
	events: z.array(eventSchema).max(6).default([]),
	loveStory: z.array(loveStorySchema).max(10).default([]),
	gallery: z.array(gallerySchema).max(20).default([]),
	showGiftSection: z.boolean().default(true),
	giftAccounts: z.array(giftAccountSchema).max(8).default([]),
	giftAddress: z.string().max(500).optional().nullable(),
	giftRecipient: z.string().max(150).optional().nullable(),
	dressCode: z.string().max(200).optional().nullable(),
	closingNote: z.string().max(800).optional().nullable(),
});

// GET /api/weddings/:id/invitation
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const result = await ensureWeddingInvitation(params.id);
	if (!result) return notFound('Pernikahan');

	const wishes = await db
		.select()
		.from(invitationWishes)
		.where(eq(invitationWishes.weddingId, params.id))
		.orderBy(desc(invitationWishes.createdAt))
		.limit(200);

	return ok({
		wedding: {
			id: result.wedding.id,
			groomName: result.wedding.groomName,
			brideName: result.wedding.brideName,
			weddingDate: result.wedding.weddingDate
				? result.wedding.weddingDate.toISOString().split('T')[0]
				: null,
			venueCity: result.wedding.venueCity,
			rsvpDeadline: result.wedding.rsvpDeadline
				? result.wedding.rsvpDeadline.toISOString().split('T')[0]
				: null,
		},
		invitation: result.invitation,
		wishes: wishes.map((w) => ({
			id: w.id,
			weddingId: w.weddingId,
			invitationId: w.invitationId,
			senderName: w.senderName,
			attendance: w.attendance,
			attendeesCount: w.attendeesCount,
			message: w.message,
			isHidden: w.isHidden,
			createdAt: w.createdAt ? w.createdAt.toISOString() : new Date().toISOString(),
		})),
	});
};

// PUT /api/weddings/:id/invitation
export const PUT: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const ensured = await ensureWeddingInvitation(params.id);
	if (!ensured) return notFound('Pernikahan');

	const body = await request.json().catch(() => null);
	const parsed = updateInvitationSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const input = parsed.data;

	// Pastikan slug tidak dipakai pernikahan lain
	const [slugConflict] = await db
		.select({ id: weddingInvitations.id })
		.from(weddingInvitations)
		.where(
			and(
				eq(weddingInvitations.slug, input.slug),
				ne(weddingInvitations.weddingId, params.id)
			)
		)
		.limit(1);

	if (slugConflict) {
		return conflict(
			'SLUG_TAKEN',
			`Alamat link "/undangan/${input.slug}" sudah digunakan. Silakan pilih alamat lain.`
		);
	}

	const cleanStr = (val: string | null | undefined): string | null => {
		if (!val) return null;
		const t = val.trim();
		return t.length > 0 ? t : null;
	};

	const now = new Date();
	await db
		.update(weddingInvitations)
		.set({
			slug: input.slug,
			isPublished: input.isPublished,
			theme: input.theme,
			coverPhotoUrl: cleanStr(input.coverPhotoUrl),
			heroPhotoUrl: cleanStr(input.heroPhotoUrl),
			musicUrl: cleanStr(input.musicUrl),
			musicTitle: cleanStr(input.musicTitle),
			openingGreeting: cleanStr(input.openingGreeting),
			quoteText: cleanStr(input.quoteText),
			quoteSource: cleanStr(input.quoteSource),
			groomFullName: cleanStr(input.groomFullName),
			groomParents: cleanStr(input.groomParents),
			groomPhotoUrl: cleanStr(input.groomPhotoUrl),
			groomInstagram: cleanStr(input.groomInstagram)?.replace(/^@+/, '') ?? null,
			brideFullName: cleanStr(input.brideFullName),
			brideParents: cleanStr(input.brideParents),
			bridePhotoUrl: cleanStr(input.bridePhotoUrl),
			brideInstagram: cleanStr(input.brideInstagram)?.replace(/^@+/, '') ?? null,
			events: input.events,
			loveStory: input.loveStory,
			gallery: input.gallery,
			showGiftSection: input.showGiftSection,
			giftAccounts: input.giftAccounts,
			giftAddress: cleanStr(input.giftAddress),
			giftRecipient: cleanStr(input.giftRecipient),
			dressCode: cleanStr(input.dressCode),
			closingNote: cleanStr(input.closingNote),
			updatedAt: now,
		})
		.where(eq(weddingInvitations.weddingId, params.id));

	const [updated] = await db
		.select()
		.from(weddingInvitations)
		.where(eq(weddingInvitations.weddingId, params.id))
		.limit(1);

	await createAuditLog({
		weddingId: params.id,
		userId: guard.user.id,
		action: 'invitation.update',
		entityType: 'wedding_invitation',
		entityId: updated.id,
		oldValues: { slug: ensured.invitation.slug, isPublished: ensured.invitation.isPublished, theme: ensured.invitation.theme },
		newValues: { slug: updated.slug, isPublished: updated.isPublished, theme: updated.theme },
	});

	return ok(serializeOnlineInvitation(updated));
};
