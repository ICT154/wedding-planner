import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { tasks, taskDependencies } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, conflict, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { z } from 'zod';

const updateStatusSchema = z.object({
	status: z.enum(['todo', 'in_progress', 'blocked', 'done']),
});

// PATCH /api/weddings/:id/tasks/:taskId/status
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [task] = await db
		.select()
		.from(tasks)
		.where(and(eq(tasks.id, params.taskId), eq(tasks.weddingId, params.id)))
		.limit(1);

	if (!task) return notFound('Task');

	const body = await request.json().catch(() => null);
	const parsed = updateStatusSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const newStatus = parsed.data.status;

	// BR-018: If attempting to change to in_progress or done, check if dependencies are fulfilled
	if (newStatus === 'in_progress' || newStatus === 'done') {
		const deps = await db
			.select()
			.from(taskDependencies)
			.where(eq(taskDependencies.taskId, params.taskId));

		if (deps.length > 0) {
			const depIds = deps.map((d) => d.dependsOnTaskId);
			const allTasks = await db.select().from(tasks).where(eq(tasks.weddingId, params.id));
			const uncompletedDeps = allTasks.filter(
				(t) => depIds.includes(t.id) && t.status !== 'done'
			);

			if (uncompletedDeps.length > 0) {
				const depTitles = uncompletedDeps.map((d) => `"${d.title}"`).join(', ');
				return conflict(
					'DEPENDENCY_BLOCKED',
					`Task ini tidak dapat dikerjakan/diselesaikan karena menunggu task berikut selesai: ${depTitles}`
				);
			}
		}
	}

	const completedAt = newStatus === 'done' ? new Date() : null;

	await db
		.update(tasks)
		.set({
			status: newStatus,
			completedAt,
			updatedAt: new Date(),
		})
		.where(eq(tasks.id, params.taskId));

	const [updated] = await db
		.select()
		.from(tasks)
		.where(eq(tasks.id, params.taskId))
		.limit(1);

	return ok(updated);
};
