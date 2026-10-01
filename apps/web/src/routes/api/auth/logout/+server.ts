import type { RequestHandler } from './$types';
import { clearSessionCookie } from '$lib/server/auth/session';
import { ok } from '$lib/server/utils/response';

// POST /api/auth/logout
export const POST: RequestHandler = async ({ cookies }) => {
	clearSessionCookie(cookies);
	return ok({ message: 'Logout berhasil' });
};
