import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { masterServices } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireOwner } from '$lib/server/utils/guards';
import { z } from 'zod';

const updateServiceSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  category: z.string().min(1).max(100).optional(),
  description: z.string().optional().nullable(),
  sortOrder: z.number().int().optional(),
});

// PATCH /api/weddings/:id/services/:serviceId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
  const guard = requireOwner(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const body = await request.json().catch(() => null);
  const parsed = updateServiceSchema.safeParse(body);
  if (!parsed.success) {
    return validationError(
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    );
  }

  const [existing] = await db
    .select()
    .from(masterServices)
    .where(and(eq(masterServices.id, params.serviceId), eq(masterServices.weddingId, params.id)))
    .limit(1);

  if (!existing) return notFound('Layanan Master');

  await db
    .update(masterServices)
    .set({
      name: parsed.data.name?.trim(),
      category: parsed.data.category?.trim(),
      description: parsed.data.description !== undefined ? parsed.data.description?.trim() : undefined,
      sortOrder: parsed.data.sortOrder,
      updatedAt: new Date(),
    })
    .where(eq(masterServices.id, params.serviceId));

  const [updated] = await db
    .select()
    .from(masterServices)
    .where(eq(masterServices.id, params.serviceId))
    .limit(1);

  return ok(updated);
};

// DELETE /api/weddings/:id/services/:serviceId
export const DELETE: RequestHandler = async ({ params, locals }) => {
  const guard = requireOwner(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const [existing] = await db
    .select()
    .from(masterServices)
    .where(and(eq(masterServices.id, params.serviceId), eq(masterServices.weddingId, params.id)))
    .limit(1);

  if (!existing) return notFound('Layanan Master');

  await db.delete(masterServices).where(eq(masterServices.id, params.serviceId));

  return ok({ deletedId: params.serviceId });
};
