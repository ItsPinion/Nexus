import assert from "node:assert/strict";
import test from "node:test";
import { parseApiEnv } from "./env.js";

const validEnv = {
  DATABASE_URL: "postgresql://nexus:test-password@127.0.0.1:55439/nexus",
  API_PORT: "3100",
  WEB_ORIGIN: "http://localhost:5173",
  DATABASE_URL_DIRECT:
    "postgresql://nexus:direct-test-password@127.0.0.1:5432/nexus",
};

test("API environment accepts valid values and applies defaults", () => {
  const parsed = parseApiEnv(validEnv);
  assert.equal(parsed.API_PORT, 3100);
  assert.equal(parsed.WEB_ORIGIN, "http://localhost:5173");
  assert.equal(parsed.DATABASE_URL, validEnv.DATABASE_URL);
  assert.equal(parsed.DATABASE_URL_DIRECT, validEnv.DATABASE_URL_DIRECT);

  const defaults = parseApiEnv({ DATABASE_URL: validEnv.DATABASE_URL });
  assert.equal(defaults.API_PORT, 3000);
  assert.equal(defaults.WEB_ORIGIN, "http://localhost:5173");
  assert.equal(defaults.DATABASE_URL_DIRECT, undefined);
});

test("API environment rejects missing or non-PostgreSQL database URLs", () => {
  assert.throws(() => parseApiEnv({}), /DATABASE_URL/);
  assert.throws(
    () => parseApiEnv({ ...validEnv, DATABASE_URL: "https://example.com" }),
    /postgres or postgresql protocol/,
  );
});

test("API environment rejects invalid ports and CORS origins without echoing values", () => {
  assert.throws(
    () => parseApiEnv({ ...validEnv, API_PORT: "70000" }),
    /API_PORT/,
  );
  assert.throws(
    () => parseApiEnv({ ...validEnv, WEB_ORIGIN: "not-a-url" }),
    /WEB_ORIGIN/,
  );
  assert.throws(
    () => parseApiEnv({ ...validEnv, DATABASE_URL: "not-a-url" }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /DATABASE_URL/);
      assert.doesNotMatch(error.message, /not-a-url/);
      return true;
    },
  );
});
