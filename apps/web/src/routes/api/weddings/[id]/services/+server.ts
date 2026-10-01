import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { masterServices } from '$lib/server/db/schema';
import { eq, asc } from 'drizzle-orm';
import { ok, created, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

import { DEFAULT_SERVICES } from '$lib/server/constants/services';

// GET /api/weddings/:id/services
export const GET: RequestHandler = async ({ params, locals }) => {
  const guard = requireMember(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  let list = await db
    .select()
    .from(masterServices)
    .where(eq(masterServices.weddingId, params.id))
    .orderBy(asc(masterServices.sortOrder), asc(masterServices.name));

  // Auto-seed standard default services if empty
  if (list.length === 0) {
    for (const item of DEFAULT_SERVICES) {
      await db.insert(masterServices).values({
        id: generateId(),
        weddingId: params.id,
        name: item.name,
        category: item.category,
        sortOrder: item.sortOrder,
        isDefault: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    list = await db
      .select()
      .from(masterServices)
      .where(eq(masterServices.weddingId, params.id))
      .orderBy(asc(masterServices.sortOrder), asc(masterServices.name));
  }

  return ok(list);
};

const createServiceSchema = z.object({
  name: z.string().min(2).max(200),
  category: z.string().min(1).max(100).default('Umum'),
  description: z.string().optional(),
  sortOrder: z.number().int().optional(),
});

// POST /api/weddings/:id/services
export const POST: RequestHandler = async ({ params, request, locals }) => {
  const guard = requireOwner(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const body = await request.json().catch(() => null);
  const parsed = createServiceSchema.safeParse(body);
  if (!parsed.success) {
    return validationError(
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    );
  }

  const id = generateId();
  await db.insert(masterServices).values({
    id,
    weddingId: params.id,
    name: parsed.data.name.trim(),
    category: parsed.data.category.trim(),
    description: parsed.data.description?.trim(),
    sortOrder: parsed.data.sortOrder ?? 99,
    isDefault: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const [createdItem] = await db
    .select()
    .from(masterServices)
    .where(eq(masterServices.id, id))
    .limit(1);

  return created(createdItem);
};
