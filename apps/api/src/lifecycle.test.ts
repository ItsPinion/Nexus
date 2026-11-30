import assert from "node:assert/strict";
import test from "node:test";
import { createShutdownHandler } from "./lifecycle.js";

test("graceful shutdown closes the server before the database and runs once", async () => {
  const calls: string[] = [];
  const shutdown = createShutdownHandler({
    closeServer: async () => {
      calls.push("server");
    },
    closeDatabase: async () => {
      calls.push("database");
    },
    log: () => undefined,
  });

  await Promise.all([shutdown("SIGTERM"), shutdown("SIGINT")]);
  assert.deepEqual(calls, ["server", "database"]);
});
