import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { notifications } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { ok, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';

// GET /api/weddings/:id/notifications
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const unreadOnly = url.searchParams.get('unread') === 'true';

	let list = await db
		.select()
		.from(notifications)
		.where(eq(notifications.weddingId, params.id))
		.orderBy(desc(notifications.createdAt));

	if (unreadOnly) {
		list = list.filter((n) => !n.isRead);
	}

	return ok(list);
};
