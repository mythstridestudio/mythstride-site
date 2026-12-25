import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const { describeLoginFailure, formatWait, readRetryAfterSeconds } = await import(
  pathToFileURL(path.join(root, "src/lib/api/login-failure.ts")).href
);
const problem = (seconds) =>
  JSON.stringify({ status: 429, code: "rate_limit.exceeded", args: { retryAfterSeconds: seconds } });

test("a wait is told apart from an outage and from a wrong password", () => {
  assert.deepEqual(describeLoginFailure({ status: 429, body: problem(900) }), {
    kind: "rateLimited",
    retryAfterSeconds: 900,
  });
  assert.equal(describeLoginFailure({ status: 401 }).kind, "invalidCredentials");
  assert.equal(describeLoginFailure({ status: 500 }).kind, "serverError");
  assert.equal(describeLoginFailure({ status: 502 }).kind, "serverError");
  assert.equal(describeLoginFailure({ name: "ApiNetworkError" }).kind, "unreachable");
  assert.equal(describeLoginFailure(null).kind, "serverError");
});

test("the wait is read from text, from an object, and never invented", () => {
  assert.equal(readRetryAfterSeconds(problem(30)), 30);
  assert.equal(readRetryAfterSeconds(JSON.parse(problem(30))), 30);
  // The previous API answered an account lock with a plain sentence.
  for (const body of ["Muitas tentativas.", "", null, undefined, problem(0), problem(-5), problem("30")])
    assert.equal(readRetryAfterSeconds(body), null);
});

test("the wait reads naturally and is never shorter than the real one", () => {
  assert.equal(formatWait(30, "pt"), "30 segundos");
  assert.equal(formatWait(60, "pt"), "1 minuto");
  assert.equal(formatWait(61, "pt"), "2 minutos");
  assert.equal(formatWait(900, "es"), "15 minutos");
  assert.equal(formatWait(900, "en"), "15 minutes");
});

test("a provider's refusal never reads as a wrong password", () => {
  assert.equal(describeLoginFailure({ status: 401 }, "google").kind, "socialFailed");
  assert.equal(describeLoginFailure({ status: 409, body: "conflict" }, "google").kind, "accountConflict");
  assert.equal(
    describeLoginFailure({ status: 400, body: JSON.stringify({ code: "auth.apple_email_required" }) }, "apple").kind,
    "appleEmailRequired",
  );
  assert.equal(describeLoginFailure({ status: 429, body: problem(60) }, "apple").kind, "rateLimited");
  assert.equal(describeLoginFailure({ status: 500 }, "apple").kind, "serverError");
});

test("the three languages carry the messages", async () => {
  for (const lang of ["pt", "en", "es"]) {
    const { login } = JSON.parse(await readFile(path.join(root, `src/lib/translations/${lang}.json`), "utf8"));
    assert.match(login.messages.rateLimitedFor, /\{wait\}/);
    assert.ok(login.messages.rateLimited);
    for (const key of ["unreachable", "socialFailed", "accountConflict", "appleEmailRequired", "needsPlayer"])
      assert.ok(login.messages[key], `${lang} ${key}`);
    assert.ok(login.social.or && login.social.apple);
  }
});

test("the browser's proof survives logout and goes with the next login", async () => {
  const auth = await readFile(path.join(root, "src/lib/api/auth.ts"), "utf8");
  assert.match(auth, /deviceToken: readDeviceToken\(\)/);
  assert.match(auth, /keepDeviceToken\(response\.deviceToken\)/);
  assert.doesNotMatch(auth, /removeItem\(DEVICE_TOKEN_STORAGE_KEY\)/);
});
