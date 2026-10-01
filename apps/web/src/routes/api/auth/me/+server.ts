import type { RequestHandler } from './$types';
import { ok, unauthorized } from '$lib/server/utils/response';

// GET /api/auth/me
export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) return unauthorized();

	return ok({
		user: locals.user,
		weddingId: locals.weddingId ?? null,
		role: locals.userRole ?? null,
	});
};
