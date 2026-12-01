import { test } from "node:test";
import assert from "node:assert/strict";
import { mockProvider } from "./provider.js";

test("mock provider identities are deterministic and safe", () => {
  const first = mockProvider.listDemoIdentities();
  const second = mockProvider.listDemoIdentities();
  assert.deepEqual(first, second);
  assert.equal(first.length, 3);
  assert.ok(first.every((p) => p.scopes.includes("profile.read")));
});

test("metrics fixtures are normalized and deterministic", () => {
  for (const profile of mockProvider.listDemoIdentities()) {
    const first = mockProvider.getMetrics(profile.externalId);
    const second = mockProvider.getMetrics(profile.externalId);
    assert.deepEqual(first, second);
    assert.ok(first.length >= 2);
    assert.ok(first.every((m) => typeof m.metric === "string" && typeof m.value === "number" && Number.isFinite(Date.parse(m.capturedAt))));
  }
  assert.deepEqual(mockProvider.getMetrics("missing"), []);
});

test("mock capability claims accurately disable live actions", () => {
  assert.deepEqual(mockProvider.capabilities(), { publishing: false, metrics: true, tokenRefresh: false, liveApi: false });
});
