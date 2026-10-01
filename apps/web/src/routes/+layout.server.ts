import type { LayoutServerLoad } from './$types';
import { db } from '$lib/server/db';
import { weddings } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const load: LayoutServerLoad = async ({ locals }) => {
	let weddingData = null;

	if (locals.weddingId) {
		const [w] = await db
			.select()
			.from(weddings)
			.where(eq(weddings.id, locals.weddingId))
			.limit(1);

		if (w) {
			weddingData = {
				id: w.id,
				brideName: w.brideName,
				groomName: w.groomName,
				weddingDate: w.weddingDate ? w.weddingDate.toISOString().split('T')[0] : null,
				venueCity: w.venueCity,
				status: w.status,
			};
		}
	}

	return {
		user: locals.user ?? null,
		weddingId: locals.weddingId ?? null,
		role: locals.userRole ?? null,
		wedding: weddingData,
	};
};
