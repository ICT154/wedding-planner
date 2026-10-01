import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendorPackages, vendors } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, created, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireOwner } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const packageSchema = z.object({
  id: z.string().optional(),
  vendorId: z.string().min(1),
  name: z.string().min(2).max(200),
  price: z.number().int().min(0),
  capacity: z.number().int().min(0).optional(),
  inclusions: z.array(z.string()).default([]),
  exclusions: z.array(z.string()).default([]),
  isSelected: z.boolean().default(false),
});

// POST /api/weddings/:id/wo-comparison/packages
export const POST: RequestHandler = async ({ params, request, locals }) => {
  const guard = requireOwner(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const body = await request.json().catch(() => null);
  const parsed = packageSchema.safeParse(body);
  if (!parsed.success) {
    return validationError(
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    );
  }

  const { id: pkgId, vendorId, name, price, capacity, inclusions, exclusions, isSelected } = parsed.data;

  // Verify vendor belongs to this wedding
  const [vendor] = await db
    .select()
    .from(vendors)
    .where(eq(vendors.id, vendorId))
    .limit(1);

  if (!vendor || vendor.weddingId !== params.id) {
    return notFound('Vendor WO');
  }

  // If this package is set to isSelected, unselect any other package
  if (isSelected) {
    const allPkgs = await db.select().from(vendorPackages);
    for (const p of allPkgs) {
      if (p.isSelected) {
        await db.update(vendorPackages).set({ isSelected: false }).where(eq(vendorPackages.id, p.id));
      }
    }
  }

  if (pkgId) {
    // Update existing package
    await db
      .update(vendorPackages)
      .set({
        name,
        price,
        capacity: capacity ?? 0,
        inclusions: JSON.stringify(inclusions),
        exclusions: JSON.stringify(exclusions),
        isSelected,
      })
      .where(eq(vendorPackages.id, pkgId));

    const [updated] = await db
      .select()
      .from(vendorPackages)
      .where(eq(vendorPackages.id, pkgId))
      .limit(1);

    return ok(updated);
  } else {
    // Create new package
    const id = generateId();
    await db.insert(vendorPackages).values({
      id,
      vendorId,
      name,
      price,
      capacity: capacity ?? 0,
      inclusions: JSON.stringify(inclusions),
      exclusions: JSON.stringify(exclusions),
      isSelected,
      createdAt: new Date(),
    });

    const [createdPkg] = await db
      .select()
      .from(vendorPackages)
      .where(eq(vendorPackages.id, id))
      .limit(1);

    return created(createdPkg);
  }
};
