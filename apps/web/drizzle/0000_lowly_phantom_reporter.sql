CREATE TABLE `audit_logs` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26),
	`user_id` varchar(26),
	`action` varchar(100) NOT NULL,
	`entity_type` varchar(50) NOT NULL,
	`entity_id` varchar(26) NOT NULL,
	`old_values` json,
	`new_values` json,
	`ip_address` varchar(45),
	`user_agent` varchar(500),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `budget_categories` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`name` varchar(100) NOT NULL,
	`planned_amount` bigint NOT NULL DEFAULT 0,
	`sort_order` smallint DEFAULT 0,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `budget_categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `budget_items` (
	`id` varchar(26) NOT NULL,
	`category_id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`name` varchar(200) NOT NULL,
	`planned_cost` bigint NOT NULL DEFAULT 0,
	`negotiated_cost` bigint,
	`paid_amount` bigint NOT NULL DEFAULT 0,
	`payment_due_date` date,
	`payment_status` enum('unpaid','partial','paid','overdue') DEFAULT 'unpaid',
	`vendor_id` varchar(26),
	`payer` varchar(100),
	`notes` text,
	`is_over_budget` boolean DEFAULT false,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `budget_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `check_ins` (
	`id` varchar(26) NOT NULL,
	`qr_token_id` varchar(26),
	`invitation_id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`checked_in_at` timestamp NOT NULL,
	`checked_in_by` varchar(26) NOT NULL,
	`attendees_checked_in` tinyint DEFAULT 1,
	`is_manual_checkin` boolean DEFAULT false,
	`is_override` boolean DEFAULT false,
	`override_reason` text,
	`device_info` varchar(200),
	`is_offline_synced` boolean DEFAULT false,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `check_ins_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `guest_groups` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`group_name` varchar(200) NOT NULL,
	`contact_phone` varchar(20),
	`relationship_category` enum('family_bride','family_groom','friend_bride','friend_groom','colleague','other') NOT NULL,
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `guest_groups_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `guests` (
	`id` varchar(26) NOT NULL,
	`group_id` varchar(26),
	`wedding_id` varchar(26) NOT NULL,
	`name` varchar(200) NOT NULL,
	`phone` varchar(20),
	`is_primary_contact` boolean DEFAULT false,
	`allows_plus_one` boolean DEFAULT false,
	`plus_one_name` varchar(200),
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `guests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invitations` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`guest_group_id` varchar(26) NOT NULL,
	`invitation_code` varchar(20),
	`delivery_channel` enum('whatsapp','manual') DEFAULT 'whatsapp',
	`delivery_status` enum('pending','queued','sent','delivered','read','failed') DEFAULT 'pending',
	`sent_at` timestamp,
	`delivered_at` timestamp,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `invitations_id` PRIMARY KEY(`id`),
	CONSTRAINT `invitations_invitation_code_unique` UNIQUE(`invitation_code`)
);
--> statement-breakpoint
CREATE TABLE `message_logs` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`invitation_id` varchar(26),
	`recipient_phone` varchar(20) NOT NULL,
	`direction` enum('outbound','inbound') NOT NULL,
	`message_type` enum('invitation','rsvp_reminder','payment_reminder','rsvp_response','task_reminder','confirmation') NOT NULL,
	`provider_message_id` varchar(200),
	`status` enum('queued','sent','delivered','read','failed') DEFAULT 'queued',
	`status_updated_at` timestamp,
	`raw_payload` json,
	`error_message` text,
	`retry_count` tinyint DEFAULT 0,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `message_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`user_id` varchar(26),
	`type` varchar(100) NOT NULL,
	`title` varchar(200) NOT NULL,
	`body` text NOT NULL,
	`channel` enum('in_app','whatsapp') NOT NULL,
	`is_read` boolean DEFAULT false,
	`read_at` timestamp,
	`related_entity_type` varchar(50),
	`related_entity_id` varchar(26),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` varchar(26) NOT NULL,
	`budget_item_id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`amount` bigint NOT NULL,
	`payment_type` enum('deposit','installment','full') NOT NULL,
	`payment_date` date NOT NULL,
	`payer` varchar(100),
	`payment_method` varchar(50),
	`notes` text,
	`recorded_by` varchar(26),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `qr_tokens` (
	`id` varchar(26) NOT NULL,
	`invitation_id` varchar(26) NOT NULL,
	`token` varchar(100) NOT NULL,
	`valid_from` date NOT NULL,
	`valid_until` date NOT NULL,
	`is_active` boolean DEFAULT true,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `qr_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `qr_tokens_invitation_id_unique` UNIQUE(`invitation_id`),
	CONSTRAINT `qr_tokens_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `rsvps` (
	`id` varchar(26) NOT NULL,
	`invitation_id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`guest_group_id` varchar(26) NOT NULL,
	`status` enum('pending','attending','not_attending','maybe','checked_in') DEFAULT 'pending',
	`attendees_count` tinyint DEFAULT 1,
	`responded_at` timestamp,
	`response_channel` enum('whatsapp','manual','web'),
	`is_manually_overridden` boolean DEFAULT false,
	`overridden_by` varchar(26),
	`override_reason` text,
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `rsvps_id` PRIMARY KEY(`id`),
	CONSTRAINT `rsvps_invitation_id_unique` UNIQUE(`invitation_id`)
);
--> statement-breakpoint
CREATE TABLE `savings_goals` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`savings_target` bigint NOT NULL,
	`current_savings` bigint NOT NULL DEFAULT 0,
	`start_date` date NOT NULL,
	`monthly_target` bigint NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `savings_goals_id` PRIMARY KEY(`id`),
	CONSTRAINT `savings_goals_wedding_id_unique` UNIQUE(`wedding_id`)
);
--> statement-breakpoint
CREATE TABLE `savings_transactions` (
	`id` varchar(26) NOT NULL,
	`savings_goal_id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`transaction_month` date NOT NULL,
	`target_amount` bigint NOT NULL,
	`actual_amount` bigint NOT NULL,
	`notes` text,
	`recorded_by` varchar(26),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `savings_transactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `goal_month_idx` UNIQUE(`savings_goal_id`,`transaction_month`)
);
--> statement-breakpoint
CREATE TABLE `task_dependencies` (
	`id` varchar(26) NOT NULL,
	`task_id` varchar(26) NOT NULL,
	`depends_on_task_id` varchar(26) NOT NULL,
	CONSTRAINT `task_dependencies_id` PRIMARY KEY(`id`),
	CONSTRAINT `task_dep_idx` UNIQUE(`task_id`,`depends_on_task_id`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`category` varchar(100),
	`due_date` date,
	`relative_deadline_days` int,
	`milestone_label` varchar(10),
	`priority` enum('high','medium','low') DEFAULT 'medium',
	`status` enum('todo','in_progress','blocked','done') DEFAULT 'todo',
	`is_overdue` boolean DEFAULT false,
	`assignee_id` varchar(26),
	`vendor_id` varchar(26),
	`notes` text,
	`completed_at` timestamp,
	`created_by` varchar(26),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(26) NOT NULL,
	`email` varchar(255) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`name` varchar(100) NOT NULL,
	`phone` varchar(20),
	`is_verified` boolean DEFAULT false,
	`failed_login_count` tinyint DEFAULT 0,
	`locked_until` timestamp,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `vendor_evaluations` (
	`id` varchar(26) NOT NULL,
	`vendor_id` varchar(26) NOT NULL,
	`evaluated_by` varchar(26) NOT NULL,
	`rating` tinyint NOT NULL,
	`pros` text,
	`cons` text,
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `vendor_evaluations_id` PRIMARY KEY(`id`),
	CONSTRAINT `vendor_evaluator_idx` UNIQUE(`vendor_id`,`evaluated_by`)
);
--> statement-breakpoint
CREATE TABLE `vendor_packages` (
	`id` varchar(26) NOT NULL,
	`vendor_id` varchar(26) NOT NULL,
	`name` varchar(200) NOT NULL,
	`price` bigint,
	`capacity` int,
	`inclusions` text,
	`exclusions` text,
	`is_selected` boolean DEFAULT false,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `vendor_packages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`name` varchar(200) NOT NULL,
	`category` enum('venue','catering','decoration','wo','photography','videography','mua','attire','invitation','entertainment','mc','souvenir','transportation','other') NOT NULL,
	`location` varchar(200),
	`service_area` varchar(200),
	`price_min` bigint,
	`price_max` bigint,
	`capacity_min` int,
	`capacity_max` int,
	`service_type` varchar(50),
	`event_style` varchar(100),
	`contact_name` varchar(100),
	`contact_phone` varchar(20),
	`contact_ig` varchar(100),
	`portfolio_url` varchar(500),
	`status` enum('prospect','contacted','negotiating','booked','rejected') DEFAULT 'prospect',
	`availability_note` text,
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `vendors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `wedding_members` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`user_id` varchar(26) NOT NULL,
	`role` enum('bride','groom','admin') NOT NULL,
	`invited_by` varchar(26),
	`joined_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `wedding_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `wedding_user_idx` UNIQUE(`wedding_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `weddings` (
	`id` varchar(26) NOT NULL,
	`bride_name` varchar(100),
	`groom_name` varchar(100),
	`wedding_date` date NOT NULL,
	`venue_city` varchar(100),
	`timezone` varchar(50) DEFAULT 'Asia/Jakarta',
	`total_planned_budget` bigint NOT NULL DEFAULT 0,
	`contingency_percentage` tinyint DEFAULT 5,
	`rsvp_deadline` date,
	`status` enum('active','archived') DEFAULT 'active',
	`closed_at` timestamp,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `weddings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `wo_comparisons` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`wo_vendor_id` varchar(26),
	`package_price` bigint NOT NULL,
	`included_services` json NOT NULL,
	`excluded_services` json,
	`estimated_coord_hours_per_week` varchar(10),
	`user_effort_description` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `wo_comparisons_id` PRIMARY KEY(`id`)
);
