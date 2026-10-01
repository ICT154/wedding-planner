import { db } from '$lib/server/db';
import { auditLogs } from '$lib/server/db/schema';
import { generateId } from './ulid';

export async function createAuditLog(params: {
	weddingId?: string;
	userId?: string;
	action: string;
	entityType: string;
	entityId: string;
	oldValues?: Record<string, unknown>;
	newValues?: Record<string, unknown>;
	ipAddress?: string;
	userAgent?: string;
}) {
	await db.insert(auditLogs).values({
		id: generateId(),
		weddingId: params.weddingId,
		userId: params.userId,
		action: params.action,
		entityType: params.entityType,
		entityId: params.entityId,
		oldValues: params.oldValues ? JSON.stringify(params.oldValues) : undefined,
		newValues: params.newValues ? JSON.stringify(params.newValues) : undefined,
		ipAddress: params.ipAddress,
		userAgent: params.userAgent,
		createdAt: new Date(),
	});
}
