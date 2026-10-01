import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { weddings, users } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}
	if (!locals.weddingId) {
		throw redirect(302, '/dashboard');
	}

	const [wedding] = await db
		.select()
		.from(weddings)
		.where(eq(weddings.id, locals.weddingId))
		.limit(1);

	const [currentUser] = await db
		.select({
			id: users.id,
			name: users.name,
			email: users.email,
			phone: users.phone,
			createdAt: users.createdAt
		})
		.from(users)
		.where(eq(users.id, locals.user.id))
		.limit(1);

	if (!wedding) {
		throw redirect(302, '/dashboard');
	}

	return {
		weddingId: locals.weddingId,
		wedding: {
			id: wedding.id,
			brideName: wedding.brideName ?? '',
			groomName: wedding.groomName ?? '',
			weddingDate: wedding.weddingDate ? wedding.weddingDate.toISOString().split('T')[0] : '',
			venueCity: wedding.venueCity ?? '',
			timezone: wedding.timezone ?? 'Asia/Jakarta',
			totalPlannedBudget: Number(wedding.totalPlannedBudget ?? 0),
			contingencyPercentage: Number(wedding.contingencyPercentage ?? 5),
			rsvpDeadline: wedding.rsvpDeadline ? wedding.rsvpDeadline.toISOString().split('T')[0] : ''
		},
		user: currentUser || locals.user
	};
};
