import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { invitationWishes } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';
import { ok, forbidden, notFound, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { z } from 'zod';

const patchWishSchema = z.object({
	isHidden: z.boolean(),
});

// PATCH /api/weddings/:id/invitation/wishes/:wishId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	const parsed = patchWishSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const [existing] = await db
		.select()
		.from(invitationWishes)
		.where(
			and(
				eq(invitationWishes.id, params.wishId),
				eq(invitationWishes.weddingId, params.id)
			)
		)
		.limit(1);

	if (!existing) return notFound('Ucapan tamu');

	await db
		.update(invitationWishes)
		.set({ isHidden: parsed.data.isHidden })
		.where(eq(invitationWishes.id, existing.id));

	return ok({ id: existing.id, isHidden: parsed.data.isHidden });
};

// DELETE /api/weddings/:id/invitation/wishes/:wishId
export const DELETE: RequestHandler = async ({ params, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select({ id: invitationWishes.id })
		.from(invitationWishes)
		.where(
			and(
				eq(invitationWishes.id, params.wishId),
				eq(invitationWishes.weddingId, params.id)
			)
		)
		.limit(1);

	if (!existing) return notFound('Ucapan tamu');

	await db.delete(invitationWishes).where(eq(invitationWishes.id, existing.id));
	return ok({ deleted: true, id: existing.id });
};
