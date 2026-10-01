import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendorPackages, vendors } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, created, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const packageSchema = z.object({
	name: z.string().min(1).max(200),
	price: z.number().int().min(0).optional(),
	capacity: z.number().int().min(0).optional(),
	inclusions: z.string().optional(),
	exclusions: z.string().optional(),
	isSelected: z.boolean().optional().default(false),
});

// POST /api/weddings/:id/vendors/:vendorId/packages
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [vendor] = await db
		.select()
		.from(vendors)
		.where(and(eq(vendors.id, params.vendorId), eq(vendors.weddingId, params.id)))
		.limit(1);

	if (!vendor) return notFound('Vendor');

	const body = await request.json().catch(() => null);
	const parsed = packageSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const id = generateId();
	await db.insert(vendorPackages).values({
		id,
		vendorId: params.vendorId,
		name: parsed.data.name,
		price: parsed.data.price,
		capacity: parsed.data.capacity,
		inclusions: parsed.data.inclusions,
		exclusions: parsed.data.exclusions,
		isSelected: parsed.data.isSelected,
		createdAt: new Date(),
	});

	const [pkg] = await db.select().from(vendorPackages).where(eq(vendorPackages.id, id)).limit(1);
	return created(pkg);
};
