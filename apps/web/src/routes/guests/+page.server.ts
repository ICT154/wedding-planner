import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ fetch, locals }) => {
	if (!locals.user || !locals.weddingId) {
		throw redirect(302, '/login');
	}

	const [guestsRes, invRes] = await Promise.all([
		fetch(`/api/weddings/${locals.weddingId}/guests`),
		fetch(`/api/weddings/${locals.weddingId}/invitation`),
	]);

	const groups = guestsRes.ok ? (await guestsRes.json()).data : [];
	const invJson = invRes.ok ? await invRes.json() : null;
	const inv = invJson?.data?.invitation;

	return {
		groups,
		weddingId: locals.weddingId,
		onlineInvitation: inv
			? { slug: inv.slug as string, isPublished: Boolean(inv.isPublished) }
			: null,
	};
};
