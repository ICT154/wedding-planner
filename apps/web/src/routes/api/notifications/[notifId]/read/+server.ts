import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { notifications } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, notFound } from '$lib/server/utils/response';
import { requireAuth } from '$lib/server/utils/guards';

// PATCH /api/notifications/:notifId/read
export const PATCH: RequestHandler = async ({ params, locals }) => {
	const guard = requireAuth(locals);
	if (!guard.ok) return guard.error;

	const [existing] = await db
		.select()
		.from(notifications)
		.where(eq(notifications.id, params.notifId))
		.limit(1);

	if (!existing) return notFound('Notifikasi');

	await db
		.update(notifications)
		.set({
			isRead: true,
			readAt: new Date(),
		})
		.where(eq(notifications.id, params.notifId));

	return ok({ message: 'Notifikasi ditandai sudah dibaca' });
};
