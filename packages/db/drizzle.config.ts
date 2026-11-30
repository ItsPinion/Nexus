import "dotenv/config";
import { defineConfig } from "drizzle-kit";
import { parseDatabaseEnv } from "./src/env.js";

const { DATABASE_URL } = parseDatabaseEnv(process.env);

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: DATABASE_URL,
  },
});
