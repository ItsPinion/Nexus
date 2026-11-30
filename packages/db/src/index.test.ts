import assert from "node:assert/strict";
import test from "node:test";
import { createDatabase } from "./index.js";

test("database client can ping PostgreSQL and close its connection pool", async () => {
  const connectionString = process.env.DATABASE_URL;
  assert.ok(
    connectionString,
    "DATABASE_URL must be set by the Phase 2 test harness",
  );
  const database = createDatabase(connectionString);

  try {
    await database.ping();
  } finally {
    await database.close();
  }
});
