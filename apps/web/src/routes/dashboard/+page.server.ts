import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ fetch, locals }) => {
	if (!locals.user || !locals.weddingId) {
		throw redirect(302, '/login');
	}

	const res = await fetch(`/api/weddings/${locals.weddingId}/dashboard`);
	if (!res.ok) {
		return {
			kpi: null,
			error: 'Gagal memuat data dashboard',
		};
	}

	const json = await res.json();
	return {
		kpi: json.data,
	};
};
