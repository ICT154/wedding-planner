import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ fetch, locals }) => {
	if (!locals.user || !locals.weddingId) {
		throw redirect(302, '/login');
	}

	const res = await fetch(`/api/weddings/${locals.weddingId}/guests`);
	const groups = res.ok ? (await res.json()).data : [];

	return {
		groups,
		weddingId: locals.weddingId,
	};
};
