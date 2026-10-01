import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params, fetch }) => {
	const code = params.code.trim();

	const res = await fetch(`/api/invitations/${code}`);
	if (!res.ok) {
		throw error(404, 'Undangan tidak ditemukan atau kode tautan salah.');
	}

	const json = await res.json();
	return {
		invitationData: json.data,
		code,
	};
};
