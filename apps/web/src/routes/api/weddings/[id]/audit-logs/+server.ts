import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { auditLogs } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { ok, forbidden } from '$lib/server/utils/response';
import { requireOwner } from '$lib/server/utils/guards';

// GET /api/weddings/:id/audit-logs — Only Bride and Groom (PRD §3.2)
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const logs = await db
		.select()
		.from(auditLogs)
		.where(eq(auditLogs.weddingId, params.id))
		.orderBy(desc(auditLogs.createdAt))
		.limit(100);

	return ok(logs);
};
