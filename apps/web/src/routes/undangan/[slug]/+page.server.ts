import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const slug = params.slug.trim().toLowerCase();
	const toParam = url.searchParams.get('to')?.trim() || null;
	const codeParam = url.searchParams.get('code')?.trim() || null;
	const previewParam = url.searchParams.get('preview') === '1';

	const query = new URLSearchParams();
	if (codeParam) query.set('code', codeParam);
	if (previewParam) query.set('preview', '1');

	const qs = query.toString();
	const res = await fetch(`/api/public/invitations/${encodeURIComponent(slug)}${qs ? `?${qs}` : ''}`);
	if (!res.ok) {
		throw error(404, 'Undangan belum tersedia atau tautan tidak ditemukan.');
	}

	const json = await res.json();
	const payload = json.data;

	return {
		wedding: payload.wedding,
		invitation: payload.invitation,
		personal: payload.personal ?? null,
		wishes: payload.wishes ?? [],
		totalWishes: payload.totalWishes ?? 0,
		isPreview: Boolean(payload.isPreview),
		recipientName: toParam,
		origin: url.origin,
		canonicalUrl: url.href,
	};
};
