CREATE TABLE `studio_records` (
	`id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `studio_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
