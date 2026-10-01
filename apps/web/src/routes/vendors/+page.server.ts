import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ fetch, locals }) => {
	if (!locals.user || !locals.weddingId) {
		throw redirect(302, '/login');
	}

	const [vendorsRes, categoriesRes] = await Promise.all([
		fetch(`/api/weddings/${locals.weddingId}/vendors`),
		fetch(`/api/weddings/${locals.weddingId}/vendor-categories`),
	]);

	const vendors = vendorsRes.ok ? (await vendorsRes.json()).data : [];
	const categories = categoriesRes.ok ? (await categoriesRes.json()).data : [];

	return {
		vendors,
		categories,
		weddingId: locals.weddingId,
	};
};
