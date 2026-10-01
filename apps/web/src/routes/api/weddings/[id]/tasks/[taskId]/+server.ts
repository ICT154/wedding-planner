import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { tasks, taskDependencies, weddings } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { calcRelativeDeadlineDays, getMilestoneLabel } from '@wedding/shared-utils';
import { z } from 'zod';

// GET /api/weddings/:id/tasks/:taskId
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [task] = await db
		.select()
		.from(tasks)
		.where(and(eq(tasks.id, params.taskId), eq(tasks.weddingId, params.id)))
		.limit(1);

	if (!task) return notFound('Task');

	const deps = await db
		.select()
		.from(taskDependencies)
		.where(eq(taskDependencies.taskId, params.taskId));

	return ok({
		...task,
		dependencies: deps.map((d) => d.dependsOnTaskId),
	});
};

const updateTaskSchema = z.object({
	title: z.string().min(1).max(200).optional(),
	description: z.string().optional().nullable(),
	category: z.string().max(100).optional().nullable(),
	dueDate: z.string().optional().nullable(),
	priority: z.enum(['high', 'medium', 'low']).optional(),
	status: z.enum(['todo', 'in_progress', 'blocked', 'done']).optional(),
	assigneeId: z.string().optional().nullable(),
	vendorId: z.string().optional().nullable(),
	notes: z.string().optional().nullable(),
	dependencies: z.array(z.string()).optional(),
});

// PATCH /api/weddings/:id/tasks/:taskId
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(tasks)
		.where(and(eq(tasks.id, params.taskId), eq(tasks.weddingId, params.id)))
		.limit(1);

	if (!existing) return notFound('Task');

	const body = await request.json().catch(() => null);
	const parsed = updateTaskSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;
	let relativeDays = existing.relativeDeadlineDays;
	let milestone = existing.milestoneLabel;

	if (data.dueDate !== undefined) {
		if (data.dueDate) {
			const parsedDate = new Date(data.dueDate);
			if (!isNaN(parsedDate.getTime())) {
				const [wedding] = await db
					.select({ weddingDate: weddings.weddingDate })
					.from(weddings)
					.where(eq(weddings.id, params.id))
					.limit(1);

				if (wedding?.weddingDate) {
					relativeDays = calcRelativeDeadlineDays(new Date(wedding.weddingDate), parsedDate);
					milestone = getMilestoneLabel(relativeDays);
				}
			}
		} else {
			relativeDays = null;
			milestone = null;
		}
	}

	await db.transaction(async (tx) => {
		await tx
			.update(tasks)
			.set({
				...(data.title !== undefined ? { title: data.title } : {}),
				...(data.description !== undefined ? { description: data.description } : {}),
				...(data.category !== undefined ? { category: data.category } : {}),
				...(data.dueDate !== undefined
					? { dueDate: data.dueDate ? new Date(data.dueDate) : null }
					: {}),
				relativeDeadlineDays: relativeDays,
				milestoneLabel: milestone,
				...(data.priority !== undefined ? { priority: data.priority } : {}),
				...(data.status !== undefined
					? {
							status: data.status,
							completedAt: data.status === 'done' ? new Date() : null,
					  }
					: {}),
				...(data.assigneeId !== undefined ? { assigneeId: data.assigneeId } : {}),
				...(data.vendorId !== undefined ? { vendorId: data.vendorId } : {}),
				...(data.notes !== undefined ? { notes: data.notes } : {}),
				updatedAt: new Date(),
			})
			.where(eq(tasks.id, params.taskId));

		if (data.dependencies !== undefined) {
			await tx.delete(taskDependencies).where(eq(taskDependencies.taskId, params.taskId));
			for (const depId of data.dependencies) {
				if (depId && depId !== params.taskId) {
					await tx.insert(taskDependencies).values({
						id: generateId(),
						taskId: params.taskId,
						dependsOnTaskId: depId,
					});
				}
			}
		}
	});

	const [updated] = await db
		.select()
		.from(tasks)
		.where(eq(tasks.id, params.taskId))
		.limit(1);

	const deps = await db
		.select()
		.from(taskDependencies)
		.where(eq(taskDependencies.taskId, params.taskId));

	return ok({
		...updated,
		dependencies: deps.map((d) => d.dependsOnTaskId),
	});
};

// DELETE /api/weddings/:id/tasks/:taskId
export const DELETE: RequestHandler = async ({ params, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [existing] = await db
		.select()
		.from(tasks)
		.where(and(eq(tasks.id, params.taskId), eq(tasks.weddingId, params.id)))
		.limit(1);

	if (!existing) return notFound('Task');

	await db.transaction(async (tx) => {
		await tx
			.delete(taskDependencies)
			.where(
				eq(taskDependencies.taskId, params.taskId)
			);
		await tx
			.delete(taskDependencies)
			.where(
				eq(taskDependencies.dependsOnTaskId, params.taskId)
			);
		await tx.delete(tasks).where(eq(tasks.id, params.taskId));
	});

	return ok({ message: 'Task berhasil dihapus' });
};
