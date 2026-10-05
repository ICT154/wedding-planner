import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { tasks, weddings } from '$lib/server/db/schema';
import { eq, asc } from 'drizzle-orm';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}
	if (!locals.weddingId) {
		throw redirect(302, '/dashboard');
	}

	const weddingId = locals.weddingId;

	const allTasks = await db
		.select()
		.from(tasks)
		.where(eq(tasks.weddingId, weddingId))
		.orderBy(asc(tasks.dueDate), asc(tasks.createdAt));

	const [wedding] = await db
		.select({
			weddingDate: weddings.weddingDate,
			groomName: weddings.groomName,
			brideName: weddings.brideName,
		})
		.from(weddings)
		.where(eq(weddings.id, weddingId))
		.limit(1);

	return {
		weddingId,
		tasks: allTasks,
		wedding,
	};
};
