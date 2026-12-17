import assert from "node:assert/strict";
import test from "node:test";
import { createWorkerRoutes } from "./worker-route.js";

const secret = "unit-test-worker-secret-with-32-bytes-minimum";
const route = (options: Parameters<typeof createWorkerRoutes>[0] = {}) =>
  createWorkerRoutes({
    secret,
    processJobs: async () => 3,
    ...options,
  });

test("publishing worker route rejects requests when no sufficiently strong secret is configured", async () => {
  const missing = await createWorkerRoutes({
    processJobs: async () => 1,
  }).request("/publishing", { method: "POST" });
  const weak = await createWorkerRoutes({
    secret: "too-short",
    processJobs: async () => 1,
  }).request("/publishing", { method: "POST" });

  assert.equal(missing.status, 503);
  assert.equal(weak.status, 503);
});

test("publishing worker route rejects missing and invalid bearer tokens", async () => {
  const app = route();

  const missing = await app.request("/publishing", { method: "POST" });
  assert.equal(missing.status, 401);

  const invalid = await app.request("/publishing", {
    method: "POST",
    headers: { authorization: "Bearer wrong-secret" },
  });
  assert.equal(invalid.status, 401);
});

test("publishing worker route processes a bounded batch for an authenticated caller", async () => {
  let requestedBatchSize = 0;
  const app = createWorkerRoutes({
    secret,
    maxJobs: 12,
    processJobs: async (maxJobs) => {
      requestedBatchSize = maxJobs;
      return 4;
    },
  });

  const response = await app.request("/publishing", {
    method: "POST",
    headers: { authorization: `Bearer ${secret}` },
  });

  assert.equal(response.status, 200);
  assert.equal(requestedBatchSize, 12);
  assert.deepEqual(await response.json(), {
    data: { processed: 4, maxJobs: 12 },
  });
});
