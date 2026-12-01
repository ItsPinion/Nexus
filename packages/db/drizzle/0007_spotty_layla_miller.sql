ALTER TABLE "publishing_attempts" ALTER COLUMN "attempt_number" SET DATA TYPE integer USING "attempt_number"::integer;--> statement-breakpoint
ALTER TABLE "publishing_jobs" ALTER COLUMN "attempts" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "publishing_jobs" ALTER COLUMN "attempts" SET DATA TYPE integer USING "attempts"::integer;--> statement-breakpoint
ALTER TABLE "publishing_jobs" ALTER COLUMN "attempts" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "publishing_jobs" ALTER COLUMN "max_attempts" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "publishing_jobs" ALTER COLUMN "max_attempts" SET DATA TYPE integer USING "max_attempts"::integer;--> statement-breakpoint
ALTER TABLE "publishing_jobs" ALTER COLUMN "max_attempts" SET DEFAULT 5;
