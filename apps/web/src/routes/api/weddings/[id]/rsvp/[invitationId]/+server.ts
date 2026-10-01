import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { rsvps, invitations } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { createAuditLog } from '$lib/server/utils/audit';
import { z } from 'zod';

const overrideRsvpSchema = z.object({
	status: z.enum(['pending', 'attending', 'not_attending', 'maybe', 'checked_in']),
	attendeesCount: z.number().int().min(0).max(50).optional().default(1),
	overrideReason: z.string().optional().default('Manual update oleh koordinator/admin'),
});

// PATCH /api/weddings/:id/rsvp/:invitationId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [invitation] = await db
		.select()
		.from(invitations)
		.where(and(eq(invitations.id, params.invitationId), eq(invitations.weddingId, params.id)))
		.limit(1);

	if (!invitation) return notFound('Undangan');

	const body = await request.json().catch(() => null);
	const parsed = overrideRsvpSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const [existingRsvp] = await db
		.select()
		.from(rsvps)
		.where(eq(rsvps.invitationId, params.invitationId))
		.limit(1);

	const now = new Date();
	const { status, attendeesCount, overrideReason } = parsed.data;

	if (existingRsvp) {
		await db
			.update(rsvps)
			.set({
				status,
				attendeesCount,
				isManuallyOverridden: true,
				overriddenBy: guard.user.id,
				overrideReason,
				updatedAt: now,
			})
			.where(eq(rsvps.id, existingRsvp.id));
	}

	await createAuditLog({
		weddingId: params.id,
		userId: guard.user.id,
		action: 'rsvp.override',
		entityType: 'rsvp',
		entityId: existingRsvp?.id ?? params.invitationId,
		oldValues: existingRsvp as any,
		newValues: { status, attendeesCount, overrideReason },
	});

	const [updated] = await db
		.select()
		.from(rsvps)
		.where(eq(rsvps.invitationId, params.invitationId))
		.limit(1);

	return ok(updated);
};
