import { test } from "node:test";
import assert from "node:assert/strict";
import {
  encryptSocialSecret,
  decryptSocialSecret,
  hashOAuthState,
  verifyOAuthState,
} from "./token-vault.js";

const key = Buffer.alloc(32, 7);
test("token vault encrypts and decrypts secrets", () => {
  const secret = "access-token-sensitive-value";
  const encrypted = encryptSocialSecret(secret, key);
  assert.notEqual(encrypted.ciphertext, secret);
  assert.equal(decryptSocialSecret(encrypted, key), secret);
});
test("token vault uses distinct IVs and detects tampering", () => {
  const a = encryptSocialSecret("secret", key);
  const b = encryptSocialSecret("secret", key);
  assert.notEqual(a.iv, b.iv);
  assert.throws(() =>
    decryptSocialSecret(
      { ...a, ciphertext: Buffer.from("tampered").toString("base64url") },
      key,
    ),
  );
});
test("token vault rejects invalid keys and payload versions", () => {
  assert.throws(() => encryptSocialSecret("secret", Buffer.alloc(8)));
  assert.throws(() =>
    decryptSocialSecret(
      { version: 2, iv: "", ciphertext: "", tag: "" } as never,
      key,
    ),
  );
});
test("OAuth state hashes are verifiable without storing the raw state", () => {
  const state = "random-oauth-state-token-value";
  const digest = hashOAuthState(state);
  assert.notEqual(digest, state);
  assert.equal(verifyOAuthState(state, digest), true);
  assert.equal(verifyOAuthState("wrong-state-value", digest), false);
  assert.equal(verifyOAuthState(state, "not-a-digest"), false);
});
