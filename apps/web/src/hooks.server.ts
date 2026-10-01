import type { Handle } from '@sveltejs/kit';
import { verifyJwt } from '$lib/server/auth/jwt';
import { db } from '$lib/server/db';
import { weddingMembers } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const handle: Handle = async ({ event, resolve }) => {
	// Extract JWT from HttpOnly cookie
	const token = event.cookies.get('session');

	if (token) {
		try {
			const payload = await verifyJwt(token);
			event.locals.user = {
				id: payload.sub as string,
				name: payload.name as string,
				email: payload.email as string,
			};

			// Resolve weddingId and role for this user
			const membership = await db
				.select()
				.from(weddingMembers)
				.where(eq(weddingMembers.userId, payload.sub as string))
				.limit(1);

			if (membership.length > 0) {
				event.locals.weddingId = membership[0].weddingId;
				event.locals.userRole = membership[0].role as any;
			}
		} catch {
			// Invalid token — clear cookie
			event.cookies.delete('session', { path: '/' });
		}
	}

	return resolve(event);
};
