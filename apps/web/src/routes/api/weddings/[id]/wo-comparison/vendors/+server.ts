import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { vendors } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, created, forbidden, validationError } from '$lib/server/utils/response';
import { requireOwner } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';

const createWoVendorSchema = z.object({
  name: z.string().min(2).max(200),
  location: z.string().optional(),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['prospect', 'contacted', 'negotiating', 'booked', 'rejected']).default('prospect'),
});

// POST /api/weddings/:id/wo-comparison/vendors
export const POST: RequestHandler = async ({ params, request, locals }) => {
  const guard = requireOwner(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const body = await request.json().catch(() => null);
  const parsed = createWoVendorSchema.safeParse(body);
  if (!parsed.success) {
    return validationError(
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    );
  }

  const id = generateId();
  await db.insert(vendors).values({
    id,
    weddingId: params.id,
    name: parsed.data.name.trim(),
    category: 'Wedding Organizer (WO)',
    location: parsed.data.location?.trim() || null,
    contactName: parsed.data.contactName?.trim() || null,
    contactPhone: parsed.data.contactPhone?.trim() || null,
    notes: parsed.data.notes?.trim() || null,
    status: parsed.data.status,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const [createdVendor] = await db
    .select()
    .from(vendors)
    .where(eq(vendors.id, id))
    .limit(1);

  return created(createdVendor);
};
