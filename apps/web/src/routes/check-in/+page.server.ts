import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ fetch, locals }) => {
	if (!locals.user || !locals.weddingId) {
		throw redirect(302, '/login');
	}

	const [statsRes, guestsRes] = await Promise.all([
		fetch(`/api/weddings/${locals.weddingId}/check-in/stats`),
		fetch(`/api/weddings/${locals.weddingId}/guests`),
	]);

	const stats = statsRes.ok ? (await statsRes.json()).data : null;
	const groups = guestsRes.ok ? (await guestsRes.json()).data : [];

	return {
		stats,
		groups,
		weddingId: locals.weddingId,
	};
};
