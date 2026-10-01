import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { weddings } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ fetch, locals }) => {
	if (!locals.user || !locals.weddingId) {
		throw redirect(302, '/login');
	}

	const [tasksRes, vendorsRes, [wedding]] = await Promise.all([
		fetch(`/api/weddings/${locals.weddingId}/tasks`),
		fetch(`/api/weddings/${locals.weddingId}/vendors`),
		db.select().from(weddings).where(eq(weddings.id, locals.weddingId)).limit(1),
	]);

	const tasks = tasksRes.ok ? (await tasksRes.json()).data : [];
	const vendors = vendorsRes.ok ? (await vendorsRes.json()).data : [];

	return {
		tasks,
		vendors,
		wedding: wedding
			? {
					...wedding,
					weddingDate: wedding.weddingDate ? wedding.weddingDate.toISOString().split('T')[0] : null,
			  }
			: null,
		weddingId: locals.weddingId,
	};
};
