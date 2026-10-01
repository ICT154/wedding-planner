import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendorCategories } from '$lib/server/db/schema';
import { eq, asc } from 'drizzle-orm';
import { ok, created, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const DEFAULT_VENDOR_CATEGORIES = [
	{ name: 'Venue / Gedung', sortOrder: 1 },
	{ name: 'Katering (Catering)', sortOrder: 2 },
	{ name: 'Dekorasi & Pelaminan', sortOrder: 3 },
	{ name: 'Wedding Organizer (WO)', sortOrder: 4 },
	{ name: 'Fotografi Liputan', sortOrder: 5 },
	{ name: 'Videografi & Drone', sortOrder: 6 },
	{ name: 'Makeup Artist (MUA)', sortOrder: 7 },
	{ name: 'Busana / Gaun Pengantin', sortOrder: 8 },
	{ name: 'Undangan Fisik & Digital', sortOrder: 9 },
	{ name: 'Musik & Hiburan', sortOrder: 10 },
	{ name: 'Master of Ceremony (MC)', sortOrder: 11 },
	{ name: 'Souvenir Pernikahan', sortOrder: 12 },
	{ name: 'Transportasi & Mobil Pengantin', sortOrder: 13 },
	{ name: 'Lainnya', sortOrder: 14 },
];

// GET /api/weddings/:id/vendor-categories
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	let categories = await db
		.select()
		.from(vendorCategories)
		.where(eq(vendorCategories.weddingId, params.id))
		.orderBy(asc(vendorCategories.sortOrder), asc(vendorCategories.name));

	// If no custom categories exist yet, seed default ones for this wedding
	if (categories.length === 0) {
		for (const def of DEFAULT_VENDOR_CATEGORIES) {
			await db.insert(vendorCategories).values({
				id: generateId(),
				weddingId: params.id,
				name: def.name,
				sortOrder: def.sortOrder,
				isDefault: true,
				createdAt: new Date(),
				updatedAt: new Date(),
			});
		}

		categories = await db
			.select()
			.from(vendorCategories)
			.where(eq(vendorCategories.weddingId, params.id))
			.orderBy(asc(vendorCategories.sortOrder), asc(vendorCategories.name));
	}

	return ok(categories);
};

const createCategorySchema = z.object({
	name: z.string().min(1).max(100),
	icon: z.string().max(50).optional(),
	sortOrder: z.number().int().optional(),
});

// POST /api/weddings/:id/vendor-categories
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	const parsed = createCategorySchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const id = generateId();
	await db.insert(vendorCategories).values({
		id,
		weddingId: params.id,
		name: parsed.data.name.trim(),
		icon: parsed.data.icon,
		sortOrder: parsed.data.sortOrder ?? 99,
		isDefault: false,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	const [createdCat] = await db
		.select()
		.from(vendorCategories)
		.where(eq(vendorCategories.id, id))
		.limit(1);

	return created(createdCat);
};
