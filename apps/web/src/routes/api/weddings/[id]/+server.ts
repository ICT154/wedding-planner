import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { weddings } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, notFound, forbidden, unauthorized, validationError } from '$lib/server/utils/response';
import { requireOwner, requireMember } from '$lib/server/utils/guards';
import { z } from 'zod';
import { createAuditLog } from '$lib/server/utils/audit';
import { calcRelativeDeadlineDays, getMilestoneLabel } from '@wedding/shared-utils';
import { tasks } from '$lib/server/db/schema';

// GET /api/weddings/:id
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;

	if (guard.weddingId !== params.id) return forbidden();

	const [wedding] = await db
		.select()
		.from(weddings)
		.where(eq(weddings.id, params.id))
		.limit(1);

	if (!wedding) return notFound('Wedding');

	return ok(wedding);
};

const updateWeddingSchema = z.object({
	brideName: z.string().max(100).optional(),
	groomName: z.string().max(100).optional(),
	weddingDate: z.string().date().optional(),
	venueCity: z.string().max(100).optional(),
	timezone: z.string().max(50).optional(),
	totalPlannedBudget: z.number().int().min(0).optional(),
	contingencyPercentage: z.number().int().min(0).max(50).optional(),
	rsvpDeadline: z.string().date().optional().nullable(),
});

// PATCH /api/weddings/:id
export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;

	if (guard.weddingId !== params.id) return forbidden();

	const body = await request.json().catch(() => null);
	if (!body) return ok({});

	const parsed = updateWeddingSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message }))
		);
	}

	const data = parsed.data;
	const [oldWedding] = await db.select().from(weddings).where(eq(weddings.id, params.id));
	if (!oldWedding) return notFound('Wedding');

	const weddingDateChanged =
		data.weddingDate && data.weddingDate !== oldWedding.weddingDate?.toString();

	await db
		.update(weddings)
		.set({
			...data,
			weddingDate: data.weddingDate ? new Date(data.weddingDate) : undefined,
			rsvpDeadline:
				data.rsvpDeadline !== undefined
					? data.rsvpDeadline
						? new Date(data.rsvpDeadline)
						: null
					: undefined,
			updatedAt: new Date(),
		})
		.where(eq(weddings.id, params.id));

	// Jika wedding date berubah, recalculate task milestones (BR-005)
	if (weddingDateChanged && data.weddingDate) {
		const weddingDate = new Date(data.weddingDate);
		const allTasks = await db
			.select({ id: tasks.id, dueDate: tasks.dueDate })
			.from(tasks)
			.where(eq(tasks.weddingId, params.id));

		for (const task of allTasks) {
			if (task.dueDate) {
				const days = calcRelativeDeadlineDays(weddingDate, task.dueDate);
				const label = getMilestoneLabel(days);
				await db
					.update(tasks)
					.set({ relativeDeadlineDays: days, milestoneLabel: label })
					.where(eq(tasks.id, task.id));
			}
		}
	}

	await createAuditLog({
		weddingId: params.id,
		userId: guard.user.id,
		action: 'wedding.update',
		entityType: 'wedding',
		entityId: params.id,
		oldValues: oldWedding as any,
		newValues: data as any,
	});

	const [updated] = await db.select().from(weddings).where(eq(weddings.id, params.id));
	return ok(updated);
};
