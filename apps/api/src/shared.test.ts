import assert from "node:assert/strict";
import test from "node:test";
import {
  apiErrorEnvelopeSchema,
  apiSuccessEnvelopeSchema,
} from "@nexus/shared";

const requestId = "f95b4f2c-d0a4-45f4-b43b-e99c8d7c9f88";

test("shared success envelope schema accepts data and request metadata", () => {
  const result = apiSuccessEnvelopeSchema.safeParse({
    data: { id: "nexus" },
    meta: { requestId, nextCursor: null },
  });
  assert.equal(result.success, true);
});

test("shared success envelope schema rejects missing or invalid request IDs", () => {
  assert.equal(
    apiSuccessEnvelopeSchema.safeParse({ data: {}, meta: {} }).success,
    false,
  );
  assert.equal(
    apiSuccessEnvelopeSchema.safeParse({
      data: {},
      meta: { requestId: "not-a-uuid" },
    }).success,
    false,
  );
});

test("shared error envelope schema requires code, message, details and request ID", () => {
  const valid = apiErrorEnvelopeSchema.safeParse({
    error: {
      code: "VALIDATION_ERROR",
      message: "The request could not be validated.",
      details: [{ path: "email", message: "Invalid email" }],
      requestId,
    },
  });
  assert.equal(valid.success, true);

  const invalid = apiErrorEnvelopeSchema.safeParse({
    error: { code: "ERROR", message: "Failed", requestId },
  });
  assert.equal(invalid.success, false);
});
