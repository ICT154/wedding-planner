import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ fetch, locals, url }) => {
	if (!locals.user || !locals.weddingId) {
		throw redirect(302, '/login');
	}

	const [invRes, guestsRes] = await Promise.all([
		fetch(`/api/weddings/${locals.weddingId}/invitation`),
		fetch(`/api/weddings/${locals.weddingId}/guests`),
	]);

	const invJson = invRes.ok ? await invRes.json() : null;
	const guestsJson = guestsRes.ok ? await guestsRes.json() : null;

	return {
		weddingId: locals.weddingId,
		role: locals.userRole ?? 'admin',
		origin: url.origin,
		wedding: invJson?.data?.wedding ?? null,
		invitation: invJson?.data?.invitation ?? null,
		wishes: invJson?.data?.wishes ?? [],
		guestGroups: guestsJson?.data ?? [],
	};
};
