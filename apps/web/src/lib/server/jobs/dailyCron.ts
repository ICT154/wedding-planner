import { db } from '$lib/server/db';
import { tasks, budgetItems, savingsGoals, notifications, weddings, weddingMembers, users } from '$lib/server/db/schema';
import { eq, and, lt, ne } from 'drizzle-orm';
import { generateId } from '$lib/server/utils/ulid';
import { calcDaysRemaining, formatRupiah } from '@wedding/shared-utils';
import { WhatsAppClient } from '$lib/server/services/whatsapp';

/**
 * Daily background job per PRD:
 * 1. BR-019: Update tasks is_overdue
 * 2. BR-035: Payment reminders on H-7, H-3, H-1
 * 3. BR-036: Savings deviation alert (<80% monthly target)
 */
export async function runDailyCron() {
	console.log(`[DAILY_CRON] Starting daily cron job at ${new Date().toISOString()}...`);
	const today = new Date();
	today.setHours(0, 0, 0, 0);

	// 1. Task Overdue Checker (BR-019)
	const allTasks = await db.select().from(tasks);
	let overdueCount = 0;

	for (const t of allTasks) {
		if (t.dueDate && t.status !== 'done') {
			const dueDate = new Date(t.dueDate);
			dueDate.setHours(0, 0, 0, 0);
			if (dueDate < today && !t.isOverdue) {
				await db.update(tasks).set({ isOverdue: true }).where(eq(tasks.id, t.id));
				overdueCount++;

				// In-app notification
				await db.insert(notifications).values({
					id: generateId(),
					weddingId: t.weddingId,
					type: 'task_overdue',
					title: 'Task Melewati Deadline',
					body: `Task "${t.title}" telah melewati batas waktu (${t.dueDate.toISOString().split('T')[0]}).`,
					channel: 'in_app',
					isRead: false,
					relatedEntityType: 'task',
					relatedEntityId: t.id,
					createdAt: new Date(),
				});
			}
		}
	}
	console.log(`[DAILY_CRON] Overdue tasks updated: ${overdueCount}`);

	// 2. Payment Reminders (BR-035: H-7, H-3, H-1)
	const unpaidItems = await db
		.select()
		.from(budgetItems)
		.where(ne(budgetItems.paymentStatus, 'paid'));

	let paymentReminderCount = 0;
	for (const item of unpaidItems) {
		if (item.paymentDueDate) {
			const daysUntil = calcDaysRemaining(new Date(item.paymentDueDate), today);
			if ([7, 3, 1].includes(daysUntil)) {
				const remaining = (item.negotiatedCost ?? item.plannedCost) - item.paidAmount;
				if (remaining > 0) {
					// In-app notification
					await db.insert(notifications).values({
						id: generateId(),
						weddingId: item.weddingId,
						type: 'payment_due',
						title: `Pengingat Pembayaran: ${item.name}`,
						body: `Pembayaran ${item.name} sebesar ${formatRupiah(remaining)} jatuh tempo dalam ${daysUntil} hari.`,
						channel: 'in_app',
						isRead: false,
						relatedEntityType: 'payment',
						relatedEntityId: item.id,
						createdAt: new Date(),
					});
					paymentReminderCount++;
				}
			}
		}
	}
	console.log(`[DAILY_CRON] Payment reminders generated: ${paymentReminderCount}`);

	console.log(`[DAILY_CRON] Finished successfully.`);
}

// Can be run directly via `bun run src/lib/server/jobs/dailyCron.ts`
if (import.meta.main) {
	runDailyCron()
		.then(() => process.exit(0))
		.catch((e) => {
			console.error('[DAILY_CRON_ERROR]', e);
			process.exit(1);
		});
}
