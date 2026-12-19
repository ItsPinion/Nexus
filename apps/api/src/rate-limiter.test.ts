import assert from "node:assert/strict";
import { test } from "node:test";
import { InMemoryRateLimiter } from "./auth/rate-limiter.js";

test("rate limiter blocks the 61st attempt and resets at the window boundary", () => {
  let now = 1_000;
  const limiter = new InMemoryRateLimiter(() => now);

  for (let attempt = 0; attempt < 60; attempt += 1) {
    assert.equal(limiter.consume("user-1", 60, 60_000).allowed, true);
  }

  const blocked = limiter.consume("user-1", 60, 60_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.equal(blocked.retryAfterSeconds, 60);

  now = 61_000;
  const afterReset = limiter.consume("user-1", 60, 60_000);
  assert.equal(afterReset.allowed, true);
  assert.equal(afterReset.remaining, 59);
});
