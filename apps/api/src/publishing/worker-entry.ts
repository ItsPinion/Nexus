import "dotenv/config";
import { closeDatabase } from "@nexus/db";
import { processDueJobs } from "./worker.js";

const maxJobs = Number.parseInt(
  process.env.PUBLISHING_WORKER_MAX_JOBS ?? "50",
  10,
);

if (!Number.isSafeInteger(maxJobs) || maxJobs < 1 || maxJobs > 500) {
  throw new Error(
    "PUBLISHING_WORKER_MAX_JOBS must be an integer from 1 to 500.",
  );
}

try {
  const processed = await processDueJobs(maxJobs);
  console.info("Publishing worker execution completed", {
    processed,
    maxJobs,
  });
} catch (error) {
  console.error("Publishing worker execution failed", {
    name: error instanceof Error ? error.name : "unknown",
  });
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
