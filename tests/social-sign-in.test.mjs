import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const { isAppleCancel, newNonce, sha256Hex } = await import(
  pathToFileURL(path.join(root, "src/lib/api/social-sign-in.ts")).href
);

test("the nonce is random and hashed the way the API recomputes it", async () => {
  assert.match(newNonce(), /^[0-9a-f]{64}$/);
  assert.notEqual(newNonce(), newNonce());
  // Lowercase hex SHA-256, the published value for "abc".
  assert.equal(await sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("closing Apple's window is not an error", () => {
  assert.ok(isAppleCancel({ error: "user_cancelled_authorize" }));
  assert.ok(isAppleCancel({ error: "popup_closed_by_user" }));
  assert.ok(!isAppleCancel({ error: "invalid_client" }));
  assert.ok(!isAppleCancel(new Error("x")));
});

test("the providers use the app's endpoints and are hidden without an id", async () => {
  const endpoints = await readFile(path.join(root, "src/lib/api/endpoints.ts"), "utf8");
  assert.match(endpoints, /google: "\/api\/auth\/google"/);
  assert.match(endpoints, /apple: "\/api\/auth\/apple"/);
  const buttons = await readFile(path.join(root, "src/app/(internal)/login/social-sign-in.tsx"), "utf8");
  assert.match(buttons, /if \(!GOOGLE_CLIENT_ID && !APPLE_CLIENT_ID\) return null;/);
});
