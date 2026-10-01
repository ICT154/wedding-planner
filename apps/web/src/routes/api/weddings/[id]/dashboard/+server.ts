import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import {
	weddings,
	budgetItems,
	budgetCategories,
	savingsGoals,
	savingsTransactions,
	tasks,
	guests,
	rsvps,
	checkIns,
	notifications,
	payments,
} from '$lib/server/db/schema';
import { eq, and, lt, gte, isNull, sql, count, sum, or } from 'drizzle-orm';
import { ok, notFound, forbidden } from '$lib/server/utils/response';
import { requireMember } from '$lib/server/utils/guards';
import { calculateSavings, calcDaysRemaining, calcPercentage } from '@wedding/shared-utils';
import type { DashboardKpi } from '@wedding/shared-types';

// GET /api/weddings/:id/dashboard
export const GET: RequestHandler = async ({ params, locals }) => {
	const guard = requireMember(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	const weddingId = params.id;

	const [wedding] = await db
		.select()
		.from(weddings)
		.where(eq(weddings.id, weddingId))
		.limit(1);

	if (!wedding || !wedding.weddingDate) return notFound('Wedding');

	const today = new Date();
	const weddingDate = new Date(wedding.weddingDate);
	const daysRemaining = calcDaysRemaining(weddingDate, today);

	// ─── Budget KPI ───────────────────────────────────────────────────────────
	const allItems = await db
		.select()
		.from(budgetItems)
		.where(eq(budgetItems.weddingId, weddingId));

	const plannedBudget = wedding.totalPlannedBudget ?? 0;
	const committedBudget = allItems.reduce((s, i) => s + (i.negotiatedCost ?? i.plannedCost ?? 0), 0);
	const paidBudget = allItems.reduce((s, i) => s + (i.paidAmount ?? 0), 0);
	const remainingBudget = committedBudget - paidBudget;
	const budgetVariance = committedBudget - plannedBudget;
	const contingencyFund = Math.round(plannedBudget * ((wedding.contingencyPercentage ?? 5) / 100));
	const percentageUsed = calcPercentage(paidBudget, plannedBudget);

	// ─── Savings KPI ──────────────────────────────────────────────────────────
	const [savingsGoal] = await db
		.select()
		.from(savingsGoals)
		.where(eq(savingsGoals.weddingId, weddingId))
		.limit(1);

	let savingsKpi = {
		monthsRemaining: 0,
		requiredMonthlySaving: 0,
		averageMonthlySaving: 0,
		projectedFinalSavings: 0,
		projectedShortfall: 0,
		projectedSurplus: 0,
		currentSavings: 0,
		savingsTarget: 0,
		remainingTarget: 0,
	};

	if (savingsGoal) {
		const txList = await db
			.select({ actualAmount: savingsTransactions.actualAmount })
			.from(savingsTransactions)
			.where(eq(savingsTransactions.savingsGoalId, savingsGoal.id));

		savingsKpi = calculateSavings({
			savingsTarget: savingsGoal.savingsTarget,
			currentSavings: savingsGoal.currentSavings,
			weddingDate,
			today,
			transactions: txList,
		});
	}

	// ─── Task KPI ─────────────────────────────────────────────────────────────
	const allTasks = await db.select().from(tasks).where(eq(tasks.weddingId, weddingId));

	const taskTotal = allTasks.length;
	const taskDone = allTasks.filter((t) => t.status === 'done').length;
	const taskInProgress = allTasks.filter((t) => t.status === 'in_progress').length;
	const taskBlocked = allTasks.filter((t) => t.status === 'blocked').length;
	const taskOverdue = allTasks.filter((t) => t.isOverdue && t.status !== 'done').length;
	const taskCompletionRate = calcPercentage(taskDone, taskTotal);

	// ─── Guest KPI ────────────────────────────────────────────────────────────
	const allGuests = await db.select().from(guests).where(eq(guests.weddingId, weddingId));
	const allRsvps = await db.select().from(rsvps).where(eq(rsvps.weddingId, weddingId));
	const totalInvited = allGuests.length;
	const attendingRsvps = allRsvps.filter((r) => r.status === 'attending');
	const notAttending = allRsvps.filter((r) => r.status === 'not_attending').length;
	const pendingRsvps = allRsvps.filter((r) => r.status === 'pending').length;
	const totalResponded = allRsvps.length - pendingRsvps;
	const attendingCount = attendingRsvps.reduce((s, r) => s + (r.attendeesCount ?? 1), 0);

	const allCheckIns = await db
		.select()
		.from(checkIns)
		.where(eq(checkIns.weddingId, weddingId));
	const checkedIn = allCheckIns.reduce((s, c) => s + (c.attendeesCheckedIn ?? 1), 0);
	const rsvpResponseRate = calcPercentage(totalResponded, allRsvps.length);

	// ─── Upcoming Deadlines ───────────────────────────────────────────────────
	const upcomingTasks = allTasks
		.filter((t) => t.dueDate && t.status !== 'done')
		.map((t) => ({
			type: 'task' as const,
			id: t.id,
			title: t.title,
			dueDate: t.dueDate!.toISOString().split('T')[0],
			daysUntilDue: calcDaysRemaining(new Date(t.dueDate!), today),
			priority: t.priority as any,
		}))
		.filter((t) => t.daysUntilDue >= 0 && t.daysUntilDue <= 30)
		.sort((a, b) => a.daysUntilDue - b.daysUntilDue)
		.slice(0, 5);

	// ─── Payment Reminders ────────────────────────────────────────────────────
	const unpaidItems = allItems
		.filter((i) => i.paymentStatus !== 'paid' && i.paymentDueDate)
		.map((i) => ({
			budgetItemId: i.id,
			budgetItemName: i.name,
			vendorName: undefined as string | undefined,
			remainingPayment: (i.negotiatedCost ?? i.plannedCost ?? 0) - (i.paidAmount ?? 0),
			dueDate: i.paymentDueDate!.toISOString().split('T')[0],
			daysUntilDue: calcDaysRemaining(new Date(i.paymentDueDate!), today),
			status: i.paymentStatus as any,
		}))
		.filter((i) => i.daysUntilDue >= 0 && i.daysUntilDue <= 14)
		.sort((a, b) => a.daysUntilDue - b.daysUntilDue)
		.slice(0, 5);

	const kpi: DashboardKpi = {
		weddingDate: weddingDate.toISOString().split('T')[0],
		daysRemaining,
		budget: {
			planned: plannedBudget,
			committed: committedBudget,
			paid: paidBudget,
			remaining: remainingBudget,
			variance: budgetVariance,
			percentageUsed,
			contingencyFund,
		},
		savings: savingsKpi,
		tasks: {
			total: taskTotal,
			done: taskDone,
			inProgress: taskInProgress,
			blocked: taskBlocked,
			overdue: taskOverdue,
			completionRate: taskCompletionRate,
		},
		guests: {
			totalInvited,
			totalRsvpResponded: totalResponded,
			attending: attendingCount,
			notAttending,
			pending: pendingRsvps,
			checkedIn,
			rsvpResponseRate,
		},
		upcomingDeadlines: upcomingTasks,
		paymentReminders: unpaidItems,
	};

	return ok(kpi);
};
