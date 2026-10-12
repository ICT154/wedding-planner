import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import {
	guestGroups,
	guests,
	invitations,
	rsvps,
	qrTokens,
	checkIns,
	messageLogs,
	guestGifts,
} from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { createAuditLog } from '$lib/server/utils/audit';
import { z } from 'zod';

const updateGroupSchema = z.object({
	groupName: z.string().min(1).max(200).optional(),
	contactPhone: z.string().max(20).optional().nullable(),
	relationshipCategory: z
		.enum(['family_bride', 'family_groom', 'friend_bride', 'friend_groom', 'colleague', 'other'])
		.optional(),
	notes: z.string().optional().nullable(),
	invitationType: z.enum(['digital', 'physical', 'both']).optional(),
	isPhysicalDelivered: z.boolean().optional(),
	rsvpStatus: z.enum(['pending', 'attending', 'not_attending', 'maybe', 'checked_in']).optional(),
	attendeesCount: z.number().int().min(0).max(50).optional(),
	guests: z
		.array(
			z.object({
				id: z.string().optional(),
				name: z.string().min(1).max(200),
				phone: z.string().max(20).optional().nullable(),
				isPrimaryContact: z.boolean().optional().default(false),
				allowsPlusOne: z.boolean().optional().default(false),
			})
		)
		.optional(),
});

// GET /api/weddings/:id/guest-groups/:groupId
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const { id: weddingId, groupId } = params;

	const [group] = await db
		.select()
		.from(guestGroups)
		.where(and(eq(guestGroups.id, groupId), eq(guestGroups.weddingId, weddingId)))
		.limit(1);

	if (!group) return notFound('Kelompok Tamu');

	const groupGuests = await db.select().from(guests).where(eq(guests.groupId, groupId));

	const [invitation] = await db
		.select()
		.from(invitations)
		.where(eq(invitations.guestGroupId, groupId))
		.limit(1);

	let rsvp = null;
	let qrToken = null;

	if (invitation) {
		const [r] = await db.select().from(rsvps).where(eq(rsvps.invitationId, invitation.id)).limit(1);
		rsvp = r ?? null;

		const [t] = await db
			.select()
			.from(qrTokens)
			.where(eq(qrTokens.invitationId, invitation.id))
			.limit(1);
		qrToken = t?.token ?? null;
	}

	return ok({
		...group,
		guests: groupGuests,
		invitation: invitation
			? {
					...invitation,
					rsvp: rsvp ?? { status: 'pending', attendeesCount: groupGuests.length || 1 },
					qrToken,
			  }
			: null,
	});
};

// PATCH /api/weddings/:id/guest-groups/:groupId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const { id: weddingId, groupId } = params;

	const [existingGroup] = await db
		.select()
		.from(guestGroups)
		.where(and(eq(guestGroups.id, groupId), eq(guestGroups.weddingId, weddingId)))
		.limit(1);

	if (!existingGroup) return notFound('Kelompok Tamu');

	const body = await request.json().catch(() => null);
	const parsed = updateGroupSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;
	const now = new Date();

	await db.transaction(async (tx) => {
		// 1. Update guest_groups fields if provided
		const groupUpdates: Record<string, unknown> = {};
		if (data.groupName !== undefined) groupUpdates.groupName = data.groupName;
		if (data.contactPhone !== undefined) groupUpdates.contactPhone = data.contactPhone;
		if (data.relationshipCategory !== undefined)
			groupUpdates.relationshipCategory = data.relationshipCategory;
		if (data.notes !== undefined) groupUpdates.notes = data.notes;

		if (Object.keys(groupUpdates).length > 0) {
			await tx.update(guestGroups).set(groupUpdates).where(eq(guestGroups.id, groupId));
		}

		// 2. Update invitation fields if provided
		if (data.invitationType !== undefined || data.isPhysicalDelivered !== undefined) {
			const invUpdates: Record<string, unknown> = { updatedAt: now };
			if (data.invitationType !== undefined) invUpdates.invitationType = data.invitationType;
			if (data.isPhysicalDelivered !== undefined) {
				invUpdates.isPhysicalDelivered = data.isPhysicalDelivered;
				if (data.isPhysicalDelivered) {
					invUpdates.deliveredAt = now;
				}
			}

			await tx.update(invitations).set(invUpdates).where(eq(invitations.guestGroupId, groupId));
		}

		// 3. Update RSVP fields if provided
		if (data.rsvpStatus !== undefined || data.attendeesCount !== undefined) {
			const rsvpUpdates: Record<string, unknown> = {
				updatedAt: now,
				isManuallyOverridden: true,
				overriddenBy: guard.user.id,
			};
			if (data.rsvpStatus !== undefined) rsvpUpdates.status = data.rsvpStatus;
			if (data.attendeesCount !== undefined) rsvpUpdates.attendeesCount = data.attendeesCount;

			await tx.update(rsvps).set(rsvpUpdates).where(eq(rsvps.guestGroupId, groupId));
		}

		// 4. Sync guests members if provided
		if (data.guests !== undefined) {
			await tx.delete(guests).where(eq(guests.groupId, groupId));

			if (data.guests.length > 0) {
				for (const g of data.guests) {
					await tx.insert(guests).values({
						id: g.id && g.id.length === 26 ? g.id : generateId(),
						weddingId,
						groupId,
						name: g.name,
						phone: g.phone || (g.isPrimaryContact ? (data.contactPhone ?? existingGroup.contactPhone) : null),
						isPrimaryContact: Boolean(g.isPrimaryContact),
						allowsPlusOne: Boolean(g.allowsPlusOne),
						createdAt: now,
						updatedAt: now,
					});
				}
			} else {
				// Ensure at least one primary guest exists using groupName
				await tx.insert(guests).values({
					id: generateId(),
					weddingId,
					groupId,
					name: data.groupName ?? existingGroup.groupName,
					phone: data.contactPhone ?? existingGroup.contactPhone,
					isPrimaryContact: true,
					allowsPlusOne: false,
					createdAt: now,
					updatedAt: now,
				});
			}
		} else if (data.groupName !== undefined || data.contactPhone !== undefined) {
			// Update primary guest name/phone if groupName or contactPhone changed
			const primaryGuest = await tx
				.select()
				.from(guests)
				.where(and(eq(guests.groupId, groupId), eq(guests.isPrimaryContact, true)))
				.limit(1);

			if (primaryGuest.length > 0) {
				await tx
					.update(guests)
					.set({
						name: data.groupName ?? primaryGuest[0].name,
						phone: data.contactPhone !== undefined ? data.contactPhone : primaryGuest[0].phone,
						updatedAt: now,
					})
					.where(eq(guests.id, primaryGuest[0].id));
			}
		}
	});

	await createAuditLog({
		weddingId,
		userId: guard.user.id,
		action: 'guest_group.update',
		entityType: 'guest_group',
		entityId: groupId,
		oldValues: existingGroup as any,
		newValues: data as any,
	});

	// Return updated group
	const [updatedGroup] = await db
		.select()
		.from(guestGroups)
		.where(eq(guestGroups.id, groupId))
		.limit(1);

	const groupGuests = await db.select().from(guests).where(eq(guests.groupId, groupId));

	const [invitation] = await db
		.select()
		.from(invitations)
		.where(eq(invitations.guestGroupId, groupId))
		.limit(1);

	let rsvp = null;
	if (invitation) {
		const [r] = await db.select().from(rsvps).where(eq(rsvps.invitationId, invitation.id)).limit(1);
		rsvp = r ?? null;
	}

	return ok({
		...updatedGroup,
		guests: groupGuests,
		invitation: invitation ? { ...invitation, rsvp } : null,
	});
};

// DELETE /api/weddings/:id/guest-groups/:groupId
export const DELETE: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const { id: weddingId, groupId } = params;

	const [existingGroup] = await db
		.select()
		.from(guestGroups)
		.where(and(eq(guestGroups.id, groupId), eq(guestGroups.weddingId, weddingId)))
		.limit(1);

	if (!existingGroup) return notFound('Kelompok Tamu');

	await db.transaction(async (tx) => {
		// 1. Detach from guest_gifts if any exists to avoid corrupting gift records
		await tx
			.update(guestGifts)
			.set({ guestGroupId: null, guestId: null })
			.where(eq(guestGifts.guestGroupId, groupId));

		// 2. Fetch all invitations for this group
		const invs = await tx
			.select({ id: invitations.id })
			.from(invitations)
			.where(eq(invitations.guestGroupId, groupId));

		// 3. Delete related invitation children
		for (const inv of invs) {
			await tx.delete(checkIns).where(eq(checkIns.invitationId, inv.id));
			await tx.delete(qrTokens).where(eq(qrTokens.invitationId, inv.id));
			await tx.delete(messageLogs).where(eq(messageLogs.invitationId, inv.id));
			await tx.delete(rsvps).where(eq(rsvps.invitationId, inv.id));
		}

		// Also clean up rsvps directly linked to groupId
		await tx.delete(rsvps).where(eq(rsvps.guestGroupId, groupId));

		// 4. Delete invitations
		await tx.delete(invitations).where(eq(invitations.guestGroupId, groupId));

		// 5. Delete individual guests
		await tx.delete(guests).where(eq(guests.groupId, groupId));

		// 6. Delete the guest group
		await tx.delete(guestGroups).where(eq(guestGroups.id, groupId));
	});

	await createAuditLog({
		weddingId,
		userId: guard.user.id,
		action: 'guest_group.delete',
		entityType: 'guest_group',
		entityId: groupId,
		oldValues: existingGroup as any,
	});

	return ok({ message: `Kelompok tamu "${existingGroup.groupName}" berhasil dihapus` });
};

