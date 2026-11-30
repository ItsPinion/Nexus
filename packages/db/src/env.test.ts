import assert from "node:assert/strict";
import test from "node:test";
import { parseDatabaseEnv } from "./env.js";

test("database environment accepts PostgreSQL URLs", () => {
  assert.equal(
    parseDatabaseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/nexus",
    }).DATABASE_URL,
    "postgresql://user:pass@localhost:5432/nexus",
  );
});

test("database environment rejects missing, malformed, or non-PostgreSQL URLs", () => {
  assert.throws(() => parseDatabaseEnv({}), /DATABASE_URL/);
  assert.throws(
    () => parseDatabaseEnv({ DATABASE_URL: "https://example.com" }),
    /postgres or postgresql/,
  );
  assert.throws(
    () => parseDatabaseEnv({ DATABASE_URL: "not-a-url" }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /DATABASE_URL/);
      assert.doesNotMatch(error.message, /not-a-url/);
      return true;
    },
  );
});
