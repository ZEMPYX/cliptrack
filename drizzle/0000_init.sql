CREATE TABLE `campaigns` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`creator` text NOT NULL,
	`rate_cents_per_1k` integer NOT NULL,
	`min_views` integer DEFAULT 0 NOT NULL,
	`max_payout_cents` integer,
	`budget_cents` integer,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `clips` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`campaign_id` integer NOT NULL,
	`title` text NOT NULL,
	`url` text NOT NULL,
	`platform` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`posted_at` integer NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clips_url_unique` ON `clips` (`url`);--> statement-breakpoint
CREATE INDEX `clips_campaign_idx` ON `clips` (`campaign_id`);--> statement-breakpoint
CREATE TABLE `view_snapshots` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`clip_id` integer NOT NULL,
	`views` integer NOT NULL,
	`recorded_at` integer NOT NULL,
	FOREIGN KEY (`clip_id`) REFERENCES `clips`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `snapshots_clip_idx` ON `view_snapshots` (`clip_id`,`recorded_at`);