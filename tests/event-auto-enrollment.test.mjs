import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";

const client = stripTypeScriptTypes(await readFile(new URL("../src/lib/api/client.ts", import.meta.url), "utf8"));
const clientUrl = "data:text/javascript;base64," + Buffer.from(client).toString("base64");
const source = stripTypeScriptTypes(await readFile(new URL("../src/lib/api/event-auto-enrollment.ts", import.meta.url), "utf8"))
  .replace('from "./client"', 'from "' + clientUrl + '"');
const api = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));

test("admin configuration authenticates, encodes identity and requires explicit consent", async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test";
  const requests = [];
  const settings = { enabled: false, compatible: true, openNow: false, processed: 12, participants: 8 };
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return options.method === "PUT" ? new Response(null, { status: 204 }) : Response.json(settings);
  };
  try {
    assert.deepEqual(await api.getEventAutoEnrollment("admin-token", "event/a"), settings);
    assert.equal(requests[0].url, "https://api.example.test/api/event-auto-enrollment/event%2Fa");
    assert.equal(requests[0].options.cache, "no-store");
    assert.equal(requests[0].options.headers.get("Authorization"), "Bearer admin-token");
    await assert.rejects(api.configureEventAutoEnrollment("admin-token", "event/a", true, false));
    assert.equal(requests.length, 1, "unconfirmed enabling must not reach the API");
    await api.configureEventAutoEnrollment("admin-token", "event/a", true, true);
    assert.equal(requests[1].options.method, "PUT");
    assert.equal(requests[1].options.headers.get("Authorization"), "Bearer admin-token");
    assert.equal(requests[1].options.headers.get("Content-Type"), "application/json");
    assert.deepEqual(JSON.parse(requests[1].options.body), { enabled: true, confirmFreeVirtualEvent: true });
    await api.configureEventAutoEnrollment("admin-token", "event/a", false, false);
    assert.deepEqual(JSON.parse(requests[2].options.body), { enabled: false, confirmFreeVirtualEvent: false });
    for (const status of [401, 403, 404, 409, 429, 500]) {
      globalThis.fetch = async () => Response.json({ message: "Blocked" }, { status });
      await assert.rejects(api.configureEventAutoEnrollment("admin-token", "event/a", true, true), error => error.status === status);
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL;
    else process.env.NEXT_PUBLIC_API_BASE_URL = originalUrl;
  }
});
