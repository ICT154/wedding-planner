import { mysqlTable, varchar, int, bigint, boolean, timestamp, text, mysqlEnum, date, json, tinyint, smallint, uniqueIndex, index } from 'drizzle-orm/mysql-core';
import { relations } from 'drizzle-orm';

// 1. users
export const users = mysqlTable('users', {
	id: varchar('id', { length: 26 }).primaryKey(),
	email: varchar('email', { length: 255 }).notNull().unique(),
	passwordHash: varchar('password_hash', { length: 255 }).notNull(),
	name: varchar('name', { length: 100 }).notNull(),
	phone: varchar('phone', { length: 20 }),
	isVerified: boolean('is_verified').default(false),
	failedLoginCount: tinyint('failed_login_count').default(0),
	lockedUntil: timestamp('locked_until', { mode: 'date' }),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 2. weddings
export const weddings = mysqlTable('weddings', {
	id: varchar('id', { length: 26 }).primaryKey(),
	brideName: varchar('bride_name', { length: 100 }),
	groomName: varchar('groom_name', { length: 100 }),
	weddingDate: date('wedding_date', { mode: 'date' }).notNull(),
	venueCity: varchar('venue_city', { length: 100 }),
	timezone: varchar('timezone', { length: 50 }).default('Asia/Jakarta'),
	totalPlannedBudget: bigint('total_planned_budget', { mode: 'number' }).notNull().default(0),
	contingencyPercentage: tinyint('contingency_percentage').default(5),
	rsvpDeadline: date('rsvp_deadline', { mode: 'date' }),
	status: mysqlEnum('status', ['active', 'archived']).default('active'),
	closedAt: timestamp('closed_at', { mode: 'date' }),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 3. weddingMembers
export const weddingMembers = mysqlTable('wedding_members', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	userId: varchar('user_id', { length: 26 }).notNull(),
	role: mysqlEnum('role', ['bride', 'groom', 'admin']).notNull(),
	invitedBy: varchar('invited_by', { length: 26 }),
	joinedAt: timestamp('joined_at', { mode: 'date' }).notNull().defaultNow(),
}, (table) => ({
	weddingUserIdx: uniqueIndex('wedding_user_idx').on(table.weddingId, table.userId),
}));

// 4. budgetCategories
export const budgetCategories = mysqlTable('budget_categories', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	name: varchar('name', { length: 100 }).notNull(),
	plannedAmount: bigint('planned_amount', { mode: 'number' }).notNull().default(0),
	sortOrder: smallint('sort_order').default(0),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 5. budgetItems
export const budgetItems = mysqlTable('budget_items', {
	id: varchar('id', { length: 26 }).primaryKey(),
	categoryId: varchar('category_id', { length: 26 }).notNull(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	name: varchar('name', { length: 200 }).notNull(),
	plannedCost: bigint('planned_cost', { mode: 'number' }).notNull().default(0),
	negotiatedCost: bigint('negotiated_cost', { mode: 'number' }),
	paidAmount: bigint('paid_amount', { mode: 'number' }).notNull().default(0),
	paymentDueDate: date('payment_due_date', { mode: 'date' }),
	paymentStatus: mysqlEnum('payment_status', ['unpaid', 'partial', 'paid', 'overdue']).default('unpaid'),
	vendorId: varchar('vendor_id', { length: 26 }),
	payer: varchar('payer', { length: 100 }),
	notes: text('notes'),
	isOverBudget: boolean('is_over_budget').default(false),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 6. payments
export const payments = mysqlTable('payments', {
	id: varchar('id', { length: 26 }).primaryKey(),
	budgetItemId: varchar('budget_item_id', { length: 26 }).notNull(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	amount: bigint('amount', { mode: 'number' }).notNull(),
	paymentType: mysqlEnum('payment_type', ['deposit', 'installment', 'full']).notNull(),
	paymentDate: date('payment_date', { mode: 'date' }).notNull(),
	payer: varchar('payer', { length: 100 }),
	paymentMethod: varchar('payment_method', { length: 50 }),
	notes: text('notes'),
	recordedBy: varchar('recorded_by', { length: 26 }),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
});

// 7. savingsGoals
export const savingsGoals = mysqlTable('savings_goals', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull().unique(),
	savingsTarget: bigint('savings_target', { mode: 'number' }).notNull(),
	currentSavings: bigint('current_savings', { mode: 'number' }).notNull().default(0),
	startDate: date('start_date', { mode: 'date' }).notNull(),
	monthlyTarget: bigint('monthly_target', { mode: 'number' }).notNull(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 8. savingsTransactions
export const savingsTransactions = mysqlTable('savings_transactions', {
	id: varchar('id', { length: 26 }).primaryKey(),
	savingsGoalId: varchar('savings_goal_id', { length: 26 }).notNull(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	transactionMonth: date('transaction_month', { mode: 'date' }).notNull(),
	targetAmount: bigint('target_amount', { mode: 'number' }).notNull(),
	actualAmount: bigint('actual_amount', { mode: 'number' }).notNull(),
	depositType: mysqlEnum('deposit_type', ['mandatory', 'extra', 'investment_gain', 'investment_loss']).default('mandatory'),
	instrument: mysqlEnum('instrument', ['bank', 'gold', 'mutual_fund', 'deposit', 'cash', 'other']).default('bank'),
	saver: varchar('saver', { length: 100 }).default('Mempelai Bersama (CPP & CPW)'),
	notes: text('notes'),
	recordedBy: varchar('recorded_by', { length: 26 }),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
}, (table) => ({
	goalMonthIdx: index('goal_month_idx').on(table.savingsGoalId, table.transactionMonth),
}));

// 9. vendors
export const vendors = mysqlTable('vendors', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	name: varchar('name', { length: 200 }).notNull(),
	category: varchar('category', { length: 100 }).notNull(),
	location: varchar('location', { length: 200 }),
	serviceArea: varchar('service_area', { length: 200 }),
	priceMin: bigint('price_min', { mode: 'number' }),
	priceMax: bigint('price_max', { mode: 'number' }),
	capacityMin: int('capacity_min'),
	capacityMax: int('capacity_max'),
	serviceType: varchar('service_type', { length: 50 }),
	eventStyle: varchar('event_style', { length: 100 }),
	contactName: varchar('contact_name', { length: 100 }),
	contactPhone: varchar('contact_phone', { length: 20 }),
	contactIg: varchar('contact_ig', { length: 100 }),
	portfolioUrl: varchar('portfolio_url', { length: 500 }),
	status: mysqlEnum('status', ['prospect','contacted','negotiating','booked','rejected']).default('prospect'),
	availabilityNote: text('availability_note'),
	notes: text('notes'),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 9b. vendorCategories
export const vendorCategories = mysqlTable('vendor_categories', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	name: varchar('name', { length: 100 }).notNull(),
	icon: varchar('icon', { length: 50 }),
	sortOrder: int('sort_order').default(0),
	isDefault: boolean('is_default').default(false),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 10. vendorPackages
export const vendorPackages = mysqlTable('vendor_packages', {
	id: varchar('id', { length: 26 }).primaryKey(),
	vendorId: varchar('vendor_id', { length: 26 }).notNull(),
	name: varchar('name', { length: 200 }).notNull(),
	price: bigint('price', { mode: 'number' }),
	capacity: int('capacity'),
	inclusions: text('inclusions'),
	exclusions: text('exclusions'),
	isSelected: boolean('is_selected').default(false),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
});

// 11. vendorEvaluations
export const vendorEvaluations = mysqlTable('vendor_evaluations', {
	id: varchar('id', { length: 26 }).primaryKey(),
	vendorId: varchar('vendor_id', { length: 26 }).notNull(),
	evaluatedBy: varchar('evaluated_by', { length: 26 }).notNull(),
	rating: tinyint('rating').notNull(),
	pros: text('pros'),
	cons: text('cons'),
	notes: text('notes'),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
}, (table) => ({
	vendorEvaluatorIdx: uniqueIndex('vendor_evaluator_idx').on(table.vendorId, table.evaluatedBy),
}));

// 12. woComparisons
export const woComparisons = mysqlTable('wo_comparisons', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	woVendorId: varchar('wo_vendor_id', { length: 26 }),
	packagePrice: bigint('package_price', { mode: 'number' }).notNull(),
	includedServices: json('included_services').notNull(),
	excludedServices: json('excluded_services'),
	estimatedCoordHoursPerWeek: varchar('estimated_coord_hours_per_week', { length: 10 }),
	userEffortDescription: text('user_effort_description'),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 13. tasks
export const tasks = mysqlTable('tasks', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	title: varchar('title', { length: 200 }).notNull(),
	description: text('description'),
	category: varchar('category', { length: 100 }),
	dueDate: date('due_date', { mode: 'date' }),
	relativeDeadlineDays: int('relative_deadline_days'),
	milestoneLabel: varchar('milestone_label', { length: 10 }),
	priority: mysqlEnum('priority', ['high', 'medium', 'low']).default('medium'),
	status: mysqlEnum('status', ['todo', 'in_progress', 'blocked', 'done']).default('todo'),
	isOverdue: boolean('is_overdue').default(false),
	assigneeId: varchar('assignee_id', { length: 26 }),
	vendorId: varchar('vendor_id', { length: 26 }),
	notes: text('notes'),
	completedAt: timestamp('completed_at', { mode: 'date' }),
	createdBy: varchar('created_by', { length: 26 }),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 14. taskDependencies
export const taskDependencies = mysqlTable('task_dependencies', {
	id: varchar('id', { length: 26 }).primaryKey(),
	taskId: varchar('task_id', { length: 26 }).notNull(),
	dependsOnTaskId: varchar('depends_on_task_id', { length: 26 }).notNull(),
}, (table) => ({
	taskDepIdx: uniqueIndex('task_dep_idx').on(table.taskId, table.dependsOnTaskId),
}));

// 15. guestGroups
export const guestGroups = mysqlTable('guest_groups', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	groupName: varchar('group_name', { length: 200 }).notNull(),
	contactPhone: varchar('contact_phone', { length: 20 }),
	relationshipCategory: mysqlEnum('relationship_category', ['family_bride','family_groom','friend_bride','friend_groom','colleague','other']).notNull(),
	notes: text('notes'),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
});

// 16. guests
export const guests = mysqlTable('guests', {
	id: varchar('id', { length: 26 }).primaryKey(),
	groupId: varchar('group_id', { length: 26 }),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	name: varchar('name', { length: 200 }).notNull(),
	phone: varchar('phone', { length: 20 }),
	isPrimaryContact: boolean('is_primary_contact').default(false),
	allowsPlusOne: boolean('allows_plus_one').default(false),
	plusOneName: varchar('plus_one_name', { length: 200 }),
	notes: text('notes'),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 17. invitations
export const invitations = mysqlTable('invitations', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	guestGroupId: varchar('guest_group_id', { length: 26 }).notNull(),
	invitationCode: varchar('invitation_code', { length: 20 }).unique(),
	invitationType: mysqlEnum('invitation_type', ['digital', 'physical', 'both']).default('digital'),
	isPhysicalDelivered: boolean('is_physical_delivered').default(false),
	deliveryChannel: mysqlEnum('delivery_channel', ['whatsapp', 'manual']).default('whatsapp'),
	deliveryStatus: mysqlEnum('delivery_status', ['pending', 'queued', 'sent', 'delivered', 'read', 'failed']).default('pending'),
	sentAt: timestamp('sent_at', { mode: 'date' }),
	deliveredAt: timestamp('delivered_at', { mode: 'date' }),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 18. rsvps
export const rsvps = mysqlTable('rsvps', {
	id: varchar('id', { length: 26 }).primaryKey(),
	invitationId: varchar('invitation_id', { length: 26 }).notNull().unique(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	guestGroupId: varchar('guest_group_id', { length: 26 }).notNull(),
	status: mysqlEnum('status', ['pending', 'attending', 'not_attending', 'maybe', 'checked_in']).default('pending'),
	attendeesCount: tinyint('attendees_count').default(1),
	respondedAt: timestamp('responded_at', { mode: 'date' }),
	responseChannel: mysqlEnum('response_channel', ['whatsapp', 'manual', 'web']),
	isManuallyOverridden: boolean('is_manually_overridden').default(false),
	overriddenBy: varchar('overridden_by', { length: 26 }),
	overrideReason: text('override_reason'),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

// 19. qrTokens
export const qrTokens = mysqlTable('qr_tokens', {
	id: varchar('id', { length: 26 }).primaryKey(),
	invitationId: varchar('invitation_id', { length: 26 }).notNull().unique(),
	token: varchar('token', { length: 100 }).notNull().unique(),
	validFrom: date('valid_from', { mode: 'date' }).notNull(),
	validUntil: date('valid_until', { mode: 'date' }).notNull(),
	isActive: boolean('is_active').default(true),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
});

// 20. checkIns
export const checkIns = mysqlTable('check_ins', {
	id: varchar('id', { length: 26 }).primaryKey(),
	qrTokenId: varchar('qr_token_id', { length: 26 }),
	invitationId: varchar('invitation_id', { length: 26 }).notNull(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	checkedInAt: timestamp('checked_in_at', { mode: 'date' }).notNull(),
	checkedInBy: varchar('checked_in_by', { length: 26 }).notNull(),
	attendeesCheckedIn: tinyint('attendees_checked_in').default(1),
	isManualCheckin: boolean('is_manual_checkin').default(false),
	isOverride: boolean('is_override').default(false),
	overrideReason: text('override_reason'),
	deviceInfo: varchar('device_info', { length: 200 }),
	isOfflineSynced: boolean('is_offline_synced').default(false),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
});

// 21. notifications
export const notifications = mysqlTable('notifications', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	userId: varchar('user_id', { length: 26 }),
	type: varchar('type', { length: 100 }).notNull(),
	title: varchar('title', { length: 200 }).notNull(),
	body: text('body').notNull(),
	channel: mysqlEnum('channel', ['in_app', 'whatsapp']).notNull(),
	isRead: boolean('is_read').default(false),
	readAt: timestamp('read_at', { mode: 'date' }),
	relatedEntityType: varchar('related_entity_type', { length: 50 }),
	relatedEntityId: varchar('related_entity_id', { length: 26 }),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
});

// 22. messageLogs
export const messageLogs = mysqlTable('message_logs', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	invitationId: varchar('invitation_id', { length: 26 }),
	recipientPhone: varchar('recipient_phone', { length: 20 }).notNull(),
	direction: mysqlEnum('direction', ['outbound', 'inbound']).notNull(),
	messageType: mysqlEnum('message_type', ['invitation', 'rsvp_reminder', 'payment_reminder', 'rsvp_response', 'task_reminder', 'confirmation']).notNull(),
	providerMessageId: varchar('provider_message_id', { length: 200 }),
	status: mysqlEnum('status', ['queued', 'sent', 'delivered', 'read', 'failed']).default('queued'),
	statusUpdatedAt: timestamp('status_updated_at', { mode: 'date' }),
	rawPayload: json('raw_payload'),
	errorMessage: text('error_message'),
	retryCount: tinyint('retry_count').default(0),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
});

// 23. auditLogs
export const auditLogs = mysqlTable('audit_logs', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }),
	userId: varchar('user_id', { length: 26 }),
	action: varchar('action', { length: 100 }).notNull(),
	entityType: varchar('entity_type', { length: 50 }).notNull(),
	entityId: varchar('entity_id', { length: 26 }).notNull(),
	oldValues: json('old_values'),
	newValues: json('new_values'),
	ipAddress: varchar('ip_address', { length: 45 }),
	userAgent: varchar('user_agent', { length: 500 }),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
});

// 24. guestGifts (Tanda Kasih & Amplop Pernikahan / Envelopes & Gifts Tracker)
export const guestGifts = mysqlTable('guest_gifts', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	guestGroupId: varchar('guest_group_id', { length: 26 }),
	guestId: varchar('guest_id', { length: 26 }),
	giverName: varchar('giver_name', { length: 255 }).notNull(),
	giftType: mysqlEnum('gift_type', ['cash', 'transfer', 'physical_gift']).notNull().default('cash'),
	amount: bigint('amount', { mode: 'number' }),
	giftDescription: text('gift_description'),
	bankDestination: varchar('bank_destination', { length: 100 }),
	receivedAt: timestamp('received_at', { mode: 'date' }).defaultNow(),
	receivedBy: varchar('received_by', { length: 255 }),
	notes: text('notes'),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Wedding = typeof weddings.$inferSelect;
export type InsertWedding = typeof weddings.$inferInsert;
export type WeddingMember = typeof weddingMembers.$inferSelect;
export type InsertWeddingMember = typeof weddingMembers.$inferInsert;
export type BudgetCategory = typeof budgetCategories.$inferSelect;
export type InsertBudgetCategory = typeof budgetCategories.$inferInsert;
export type BudgetItem = typeof budgetItems.$inferSelect;
export type InsertBudgetItem = typeof budgetItems.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;
export type SavingsGoal = typeof savingsGoals.$inferSelect;
export type InsertSavingsGoal = typeof savingsGoals.$inferInsert;
export type SavingsTransaction = typeof savingsTransactions.$inferSelect;
export type InsertSavingsTransaction = typeof savingsTransactions.$inferInsert;
export type Vendor = typeof vendors.$inferSelect;
export type InsertVendor = typeof vendors.$inferInsert;
export type VendorPackage = typeof vendorPackages.$inferSelect;
export type InsertVendorPackage = typeof vendorPackages.$inferInsert;
export type VendorEvaluation = typeof vendorEvaluations.$inferSelect;
export type InsertVendorEvaluation = typeof vendorEvaluations.$inferInsert;
export type WoComparison = typeof woComparisons.$inferSelect;
export type InsertWoComparison = typeof woComparisons.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;
export type TaskDependency = typeof taskDependencies.$inferSelect;
export type InsertTaskDependency = typeof taskDependencies.$inferInsert;
export type GuestGroup = typeof guestGroups.$inferSelect;
export type InsertGuestGroup = typeof guestGroups.$inferInsert;
export type Guest = typeof guests.$inferSelect;
export type InsertGuest = typeof guests.$inferInsert;
export type Invitation = typeof invitations.$inferSelect;
export type InsertInvitation = typeof invitations.$inferInsert;
export type Rsvp = typeof rsvps.$inferSelect;
export type InsertRsvp = typeof rsvps.$inferInsert;
export type QrToken = typeof qrTokens.$inferSelect;
export type InsertQrToken = typeof qrTokens.$inferInsert;
export type CheckIn = typeof checkIns.$inferSelect;
export type InsertCheckIn = typeof checkIns.$inferInsert;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;
export type MessageLog = typeof messageLogs.$inferSelect;
export type InsertMessageLog = typeof messageLogs.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;
export type GuestGift = typeof guestGifts.$inferSelect;
export type InsertGuestGift = typeof guestGifts.$inferInsert;

// 25. masterServices (Master Data Layanan Pernikahan / Service Catalog)
export const masterServices = mysqlTable('master_services', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull(),
	name: varchar('name', { length: 200 }).notNull(),
	category: varchar('category', { length: 100 }).default('Umum'),
	description: text('description'),
	isDefault: boolean('is_default').default(false),
	sortOrder: smallint('sort_order').default(0),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

export type MasterService = typeof masterServices.$inferSelect;
export type InsertMasterService = typeof masterServices.$inferInsert;

// 26. weddingInvitations (Konfigurasi Undangan Pernikahan Online Publik)
export const weddingInvitations = mysqlTable('wedding_invitations', {
	id: varchar('id', { length: 26 }).primaryKey(),
	weddingId: varchar('wedding_id', { length: 26 }).notNull().unique(),
	slug: varchar('slug', { length: 120 }).notNull().unique(),
	isPublished: boolean('is_published').notNull().default(false),
	theme: mysqlEnum('theme', ['botanical_ivory', 'royal_emerald', 'javanese_heritage'])
		.notNull()
		.default('botanical_ivory'),
	coverPhotoUrl: varchar('cover_photo_url', { length: 500 }),
	heroPhotoUrl: varchar('hero_photo_url', { length: 500 }),
	musicUrl: varchar('music_url', { length: 500 }),
	musicTitle: varchar('music_title', { length: 150 }),
	openingGreeting: varchar('opening_greeting', { length: 200 }),
	quoteText: text('quote_text'),
	quoteSource: varchar('quote_source', { length: 150 }),
	groomFullName: varchar('groom_full_name', { length: 150 }),
	groomParents: varchar('groom_parents', { length: 255 }),
	groomPhotoUrl: varchar('groom_photo_url', { length: 500 }),
	groomInstagram: varchar('groom_instagram', { length: 100 }),
	brideFullName: varchar('bride_full_name', { length: 150 }),
	brideParents: varchar('bride_parents', { length: 255 }),
	bridePhotoUrl: varchar('bride_photo_url', { length: 500 }),
	brideInstagram: varchar('bride_instagram', { length: 100 }),
	events: json('events'),
	loveStory: json('love_story'),
	gallery: json('gallery'),
	showGiftSection: boolean('show_gift_section').notNull().default(true),
	giftAccounts: json('gift_accounts'),
	giftAddress: text('gift_address'),
	giftRecipient: varchar('gift_recipient', { length: 150 }),
	dressCode: varchar('dress_code', { length: 200 }),
	closingNote: text('closing_note'),
	viewCount: int('view_count').notNull().default(0),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
});

export type WeddingInvitation = typeof weddingInvitations.$inferSelect;
export type InsertWeddingInvitation = typeof weddingInvitations.$inferInsert;

// 27. invitationWishes (Buku Tamu Ucapan & Doa Undangan Online)
export const invitationWishes = mysqlTable(
	'invitation_wishes',
	{
		id: varchar('id', { length: 26 }).primaryKey(),
		weddingId: varchar('wedding_id', { length: 26 }).notNull(),
		invitationId: varchar('invitation_id', { length: 26 }),
		senderName: varchar('sender_name', { length: 150 }).notNull(),
		attendance: mysqlEnum('attendance', ['attending', 'not_attending', 'maybe'])
			.notNull()
			.default('attending'),
		attendeesCount: tinyint('attendees_count').notNull().default(1),
		message: text('message').notNull(),
		isHidden: boolean('is_hidden').notNull().default(false),
		createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	},
	(table) => ({
		wishesWeddingCreatedIdx: index('wishes_wedding_created_idx').on(
			table.weddingId,
			table.createdAt
		),
	})
);

export type InvitationWish = typeof invitationWishes.$inferSelect;
export type InsertInvitationWish = typeof invitationWishes.$inferInsert;

