import "dotenv/config";
import { defineConfig } from "drizzle-kit";
import { parseDatabaseEnv } from "./src/env.js";

const { DATABASE_URL, MIGRATION_DATABASE_URL } = parseDatabaseEnv(process.env);

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Use Neon’s direct (non-pooled) endpoint for Drizzle Kit migrations.
    // Local development falls back to DATABASE_URL when no direct URL is set.
    url: MIGRATION_DATABASE_URL ?? DATABASE_URL,
  },
});
