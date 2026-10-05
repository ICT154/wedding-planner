import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { invitations } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { z } from 'zod';

const updateInvitationSchema = z.object({
	invitationType: z.enum(['digital', 'physical', 'both']).optional(),
	isPhysicalDelivered: z.boolean().optional(),
	deliveryStatus: z.enum(['pending', 'queued', 'sent', 'delivered', 'read', 'failed']).optional(),
});

// PATCH /api/weddings/:id/invitations/:invitationId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(invitations)
		.where(and(eq(invitations.id, params.invitationId), eq(invitations.weddingId, params.id)))
		.limit(1);

	if (!existing) return notFound('Undangan');

	const body = await request.json().catch(() => null);
	const parsed = updateInvitationSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;

	await db
		.update(invitations)
		.set({
			...(data.invitationType !== undefined ? { invitationType: data.invitationType } : {}),
			...(data.isPhysicalDelivered !== undefined
				? {
						isPhysicalDelivered: data.isPhysicalDelivered,
						deliveredAt: data.isPhysicalDelivered ? new Date() : existing.deliveredAt,
				  }
				: {}),
			...(data.deliveryStatus !== undefined
				? {
						deliveryStatus: data.deliveryStatus,
						sentAt: data.deliveryStatus === 'sent' ? new Date() : existing.sentAt,
				  }
				: {}),
			updatedAt: new Date(),
		})
		.where(eq(invitations.id, params.invitationId));

	const [updated] = await db
		.select()
		.from(invitations)
		.where(eq(invitations.id, params.invitationId))
		.limit(1);

	return ok(updated);
};
