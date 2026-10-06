CREATE TABLE `master_services` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`name` varchar(200) NOT NULL,
	`category` varchar(100) DEFAULT 'Umum',
	`description` text,
	`is_default` boolean DEFAULT false,
	`sort_order` smallint DEFAULT 0,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `master_services_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vendor_categories` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`name` varchar(100) NOT NULL,
	`icon` varchar(50),
	`sort_order` int DEFAULT 0,
	`is_default` boolean DEFAULT false,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `vendor_categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `savings_transactions` DROP INDEX `goal_month_idx`;--> statement-breakpoint
ALTER TABLE `vendors` MODIFY COLUMN `category` varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE `invitations` ADD `invitation_type` enum('digital','physical','both') DEFAULT 'digital';--> statement-breakpoint
ALTER TABLE `invitations` ADD `is_physical_delivered` boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE `savings_transactions` ADD `deposit_type` enum('mandatory','extra','investment_gain','investment_loss') DEFAULT 'mandatory';--> statement-breakpoint
ALTER TABLE `savings_transactions` ADD `instrument` enum('bank','gold','mutual_fund','deposit','cash','other') DEFAULT 'bank';--> statement-breakpoint
ALTER TABLE `savings_transactions` ADD `saver` varchar(100) DEFAULT 'Mempelai Bersama (CPP & CPW)';--> statement-breakpoint
ALTER TABLE `savings_transactions` ADD `updated_at` timestamp DEFAULT (now());--> statement-breakpoint
CREATE INDEX `goal_month_idx` ON `savings_transactions` (`savings_goal_id`,`transaction_month`);