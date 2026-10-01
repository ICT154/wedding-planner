import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { tasks, taskDependencies, weddings } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { ok, created, notFound, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { calcRelativeDeadlineDays, getMilestoneLabel } from '@wedding/shared-utils';
import { z } from 'zod';

// GET /api/weddings/:id/tasks
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const allTasks = await db
		.select()
		.from(tasks)
		.where(eq(tasks.weddingId, params.id));

	const allDependencies = await db.select().from(taskDependencies);

	// Map dependencies
	const tasksWithDependencies = allTasks.map((t) => {
		const deps = allDependencies
			.filter((d) => d.taskId === t.id)
			.map((d) => d.dependsOnTaskId);

		// Check if any dependency is not done
		const hasUnfinishedDependency = deps.some((depId) => {
			const depTask = allTasks.find((item) => item.id === depId);
			return depTask && depTask.status !== 'done';
		});

		// Dynamic blocked status check per BR-018
		let currentStatus = t.status ?? 'todo';
		if (hasUnfinishedDependency && currentStatus !== 'done') {
			currentStatus = 'blocked';
		}

		return {
			...t,
			status: currentStatus,
			dependencies: deps,
		};
	});

	return ok(tasksWithDependencies);
};

const createTaskSchema = z.object({
	title: z.string().min(1).max(200),
	description: z.string().optional(),
	category: z.string().max(100).optional(),
	dueDate: z.string().date().optional(),
	priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
	assigneeId: z.string().optional(),
	vendorId: z.string().optional(),
	notes: z.string().optional(),
	dependencies: z.array(z.string()).optional(),
});

// POST /api/weddings/:id/tasks
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const [wedding] = await db
		.select({ weddingDate: weddings.weddingDate })
		.from(weddings)
		.where(eq(weddings.id, params.id))
		.limit(1);

	if (!wedding) return notFound('Wedding');

	const body = await request.json().catch(() => null);
	const parsed = createTaskSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const data = parsed.data;
	let relativeDays: number | undefined;
	let milestone: string | undefined;

	if (data.dueDate && wedding.weddingDate) {
		const dueDate = new Date(data.dueDate);
		relativeDays = calcRelativeDeadlineDays(new Date(wedding.weddingDate), dueDate);
		milestone = getMilestoneLabel(relativeDays);
	}

	// Check if any dependency is not done (BR-018)
	let initialStatus: 'todo' | 'in_progress' | 'blocked' | 'done' = 'todo';
	if (data.dependencies && data.dependencies.length > 0) {
		const depTasks = await db.select().from(tasks).where(eq(tasks.weddingId, params.id));
		const isBlocked = data.dependencies.some((depId) => {
			const dep = depTasks.find((t) => t.id === depId);
			return dep && dep.status !== 'done';
		});
		if (isBlocked) initialStatus = 'blocked';
	}

	const id = generateId();

	await db.transaction(async (tx) => {
		await tx.insert(tasks).values({
			id,
			weddingId: params.id,
			title: data.title,
			description: data.description,
			category: data.category,
			dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
			relativeDeadlineDays: relativeDays,
			milestoneLabel: milestone,
			priority: data.priority,
			status: initialStatus,
			isOverdue: data.dueDate ? new Date(data.dueDate) < new Date() : false,
			assigneeId: data.assigneeId,
			vendorId: data.vendorId,
			notes: data.notes,
			createdBy: guard.user.id,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		if (data.dependencies && data.dependencies.length > 0) {
			for (const depId of data.dependencies) {
				await tx.insert(taskDependencies).values({
					id: generateId(),
					taskId: id,
					dependsOnTaskId: depId,
				});
			}
		}
	});

	const [createdTask] = await db
		.select()
		.from(tasks)
		.where(eq(tasks.id, id))
		.limit(1);

	return created(createdTask);
};
