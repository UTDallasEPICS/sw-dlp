CREATE TABLE `adminNote` (
	`id` text PRIMARY KEY NOT NULL,
	`userId` text NOT NULL,
	`authorId` text,
	`note` text NOT NULL,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`authorId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `adminNote_userId_idx` ON `adminNote` (`userId`);