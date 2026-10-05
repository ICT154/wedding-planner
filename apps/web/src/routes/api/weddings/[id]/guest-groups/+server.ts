import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { guestGroups, guests, invitations, rsvps, qrTokens, weddings } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, created, forbidden, validationError, notFound } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { z } from 'zod';
import crypto from 'crypto';

const createGroupSchema = z.object({
	groupName: z.string().min(1).max(200),
	contactPhone: z.string().max(20).optional(),
	relationshipCategory: z.enum([
		'family_bride',
		'family_groom',
		'friend_bride',
		'friend_groom',
		'colleague',
		'other',
	]),
	notes: z.string().optional(),
	invitationType: z.enum(['digital', 'physical', 'both']).optional().default('digital'),
	isPhysicalDelivered: z.boolean().optional().default(false),
	guests: z.array(
		z.object({
			name: z.string().min(1).max(200),
			phone: z.string().max(20).optional(),
			isPrimaryContact: z.boolean().optional().default(false),
			allowsPlusOne: z.boolean().optional().default(false),
		})
	).optional().default([]),
});

// POST /api/weddings/:id/guest-groups
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [wedding] = await db
		.select({ weddingDate: weddings.weddingDate })
		.from(weddings)
		.where(eq(weddings.id, params.id))
		.limit(1);

	if (!wedding) return notFound('Wedding');

	const body = await request.json().catch(() => null);
	const parsed = createGroupSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;
	const groupId = generateId();
	const invitationId = generateId();
	const rsvpId = generateId();
	const qrTokenId = generateId();

	// Generate clean invitation code: e.g. WD-A1B2C3
	const code = 'WD-' + crypto.randomBytes(3).toString('hex').toUpperCase();
	// Generate signed opaque token
	const rawToken = crypto.randomBytes(24).toString('hex');

	const weddingDate = wedding.weddingDate ? new Date(wedding.weddingDate) : new Date();
	const validFrom = new Date(weddingDate);
	validFrom.setDate(validFrom.getDate() - 1);
	const validUntil = new Date(weddingDate);
	validUntil.setDate(validUntil.getDate() + 1);

	const initialAttendeesCount = Math.max(1, data.guests.length);

	await db.transaction(async (tx) => {
		// 1. Insert Group
		await tx.insert(guestGroups).values({
			id: groupId,
			weddingId: params.id,
			groupName: data.groupName,
			contactPhone: data.contactPhone,
			relationshipCategory: data.relationshipCategory,
			notes: data.notes,
			createdAt: new Date(),
		});

		// 2. Insert Guests if provided
		if (data.guests && data.guests.length > 0) {
			for (const g of data.guests) {
				await tx.insert(guests).values({
					id: generateId(),
					weddingId: params.id,
					groupId,
					name: g.name,
					phone: g.phone || data.contactPhone,
					isPrimaryContact: g.isPrimaryContact,
					allowsPlusOne: g.allowsPlusOne,
					createdAt: new Date(),
					updatedAt: new Date(),
				});
			}
		} else {
			// Create a default guest with groupName
			await tx.insert(guests).values({
				id: generateId(),
				weddingId: params.id,
				groupId,
				name: data.groupName,
				phone: data.contactPhone,
				isPrimaryContact: true,
				allowsPlusOne: false,
				createdAt: new Date(),
				updatedAt: new Date(),
			});
		}

		// 3. Create Invitation
		await tx.insert(invitations).values({
			id: invitationId,
			weddingId: params.id,
			guestGroupId: groupId,
			invitationCode: code,
			invitationType: data.invitationType,
			isPhysicalDelivered: data.isPhysicalDelivered,
			deliveryChannel: 'whatsapp',
			deliveryStatus: 'pending',
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		// 4. Create Initial RSVP record
		await tx.insert(rsvps).values({
			id: rsvpId,
			invitationId,
			weddingId: params.id,
			guestGroupId: groupId,
			status: 'pending',
			attendeesCount: initialAttendeesCount,
			updatedAt: new Date(),
		});

		// 5. Create QR token
		await tx.insert(qrTokens).values({
			id: qrTokenId,
			invitationId,
			token: rawToken,
			validFrom,
			validUntil,
			isActive: true,
			createdAt: new Date(),
		});
	});

	const [createdGroup] = await db
		.select()
		.from(guestGroups)
		.where(eq(guestGroups.id, groupId))
		.limit(1);

	return created({
		...createdGroup,
		invitationCode: code,
		qrToken: rawToken,
	});
};
