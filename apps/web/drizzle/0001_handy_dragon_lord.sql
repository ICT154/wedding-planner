CREATE TABLE `guest_gifts` (
	`id` varchar(26) NOT NULL,
	`wedding_id` varchar(26) NOT NULL,
	`guest_group_id` varchar(26),
	`guest_id` varchar(26),
	`giver_name` varchar(255) NOT NULL,
	`gift_type` enum('cash','transfer','physical_gift') NOT NULL DEFAULT 'cash',
	`amount` bigint,
	`gift_description` text,
	`bank_destination` varchar(100),
	`received_at` timestamp DEFAULT (now()),
	`received_by` varchar(255),
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `guest_gifts_id` PRIMARY KEY(`id`)
);
