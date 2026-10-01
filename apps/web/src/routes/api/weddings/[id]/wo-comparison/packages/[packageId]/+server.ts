import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendorPackages, vendors } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireOwner } from '$lib/server/utils/guards';
import { z } from 'zod';

const updateSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  price: z.number().int().min(0).optional(),
  capacity: z.number().int().min(0).optional(),
  inclusions: z.array(z.string()).optional(),
  exclusions: z.array(z.string()).optional(),
  isSelected: z.boolean().optional(),
});

// PATCH /api/weddings/:id/wo-comparison/packages/:packageId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
  const guard = requireOwner(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const [existing] = await db
    .select()
    .from(vendorPackages)
    .where(eq(vendorPackages.id, params.packageId))
    .limit(1);

  if (!existing) return notFound('Paket WO');

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return validationError(
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    );
  }

  if (parsed.data.isSelected) {
    const allPkgs = await db.select().from(vendorPackages);
    for (const p of allPkgs) {
      if (p.isSelected) {
        await db.update(vendorPackages).set({ isSelected: false }).where(eq(vendorPackages.id, p.id));
      }
    }
  }

  await db
    .update(vendorPackages)
    .set({
      name: parsed.data.name,
      price: parsed.data.price,
      capacity: parsed.data.capacity,
      inclusions: parsed.data.inclusions ? JSON.stringify(parsed.data.inclusions) : undefined,
      exclusions: parsed.data.exclusions ? JSON.stringify(parsed.data.exclusions) : undefined,
      isSelected: parsed.data.isSelected,
    })
    .where(eq(vendorPackages.id, params.packageId));

  const [updated] = await db
    .select()
    .from(vendorPackages)
    .where(eq(vendorPackages.id, params.packageId))
    .limit(1);

  return ok(updated);
};

// DELETE /api/weddings/:id/wo-comparison/packages/:packageId
export const DELETE: RequestHandler = async ({ params, locals }) => {
  const guard = requireOwner(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const [existing] = await db
    .select()
    .from(vendorPackages)
    .where(eq(vendorPackages.id, params.packageId))
    .limit(1);

  if (!existing) return notFound('Paket WO');

  await db.delete(vendorPackages).where(eq(vendorPackages.id, params.packageId));

  return ok({ deletedId: params.packageId });
};
