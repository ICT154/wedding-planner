import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ fetch, locals }) => {
	if (!locals.user || !locals.weddingId) {
		throw redirect(302, '/login');
	}

	const [summaryRes, categoriesRes, itemsRes, vendorsRes] = await Promise.all([
		fetch(`/api/weddings/${locals.weddingId}/budget/summary`),
		fetch(`/api/weddings/${locals.weddingId}/budget/categories`),
		fetch(`/api/weddings/${locals.weddingId}/budget/items`),
		fetch(`/api/weddings/${locals.weddingId}/vendors`),
	]);

	const summary = summaryRes.ok ? (await summaryRes.json()).data : null;
	const categories = categoriesRes.ok ? (await categoriesRes.json()).data : [];
	const items = itemsRes.ok ? (await itemsRes.json()).data : [];
	const vendors = vendorsRes.ok ? (await vendorsRes.json()).data : [];

	return {
		summary,
		categories,
		items,
		vendors,
		weddingId: locals.weddingId,
	};
};
