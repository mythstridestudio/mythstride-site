import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const read = (relative) => readFile(path.join(root, relative), "utf8");
const format = await import(pathToFileURL(path.join(root, "src/lib/commerce/format.ts")).href);

test("amounts become integer cents, and anything else is refused", () => {
  assert.equal(format.toMinor("12,5"), 1250);
  assert.equal(format.toMinor("0.07"), 7);
  assert.equal(format.toMinor("19.99"), 1999);
  for (const bad of ["", "-1", "1.234", "1.000,00", "R$ 10", "1e3"]) assert.equal(format.toMinor(bad), null, bad);
});

test("CPF check digits are verified", () => {
  assert.equal(format.isValidCpf("529.982.247-25"), true);
  assert.equal(format.isValidCpf("529.982.247-24"), false);
  assert.equal(format.isValidCpf("111.111.111-11"), false);
});

test("CEP is masked from digits only", () => {
  assert.equal(format.maskCep("01310100"), "01310-100");
  assert.equal(format.maskCep("abc01310-1009999"), "01310-100");
});

test("the buyer is only ever sent to an https payment page", () => {
  assert.equal(format.safeHttpsUrl("https://pay.example/x"), "https://pay.example/x");
  for (const bad of ["javascript:alert(1)", "http://pay.example", "//pay.example", "", null]) {
    assert.equal(format.safeHttpsUrl(bad), null, String(bad));
  }
});

test("a scheduled date survives the round trip through the local input", () => {
  const stored = "2027-03-10T15:30:00.000Z";
  assert.equal(new Date(format.toLocalInput(stored)).toISOString(), stored);
});

test("checkout sends no price and collects no card data", async () => {
  const client = await read("src/lib/api/commerce.ts");
  const request = client.slice(client.indexOf("interface CheckoutRequest"), client.indexOf("export type OrderStatus"));
  assert.doesNotMatch(request, /price|total|amount/i);

  for (const file of [
    "src/app/(internal)/checkout/checkout-content.tsx",
    "src/components/commerce/OrderPanel.tsx",
  ]) {
    assert.doesNotMatch(await read(file), /cc-number|cc-csc|cardNumber|cvv/i, file);
  }
});

test("delivery status numbers match the API's order", async () => {
  const admin = await read("src/lib/api/commerce-admin.ts");
  assert.match(admin, /"NotRequired", "Pending", "Preparing", "ReadyToShip", "Shipped", "Delivered", "Returned"/);
});

test("the refusal reason is read from the platform error contract", async () => {
  const { readCommerceFailure } = await import(pathToFileURL(path.join(root, "src/lib/commerce/failure.ts")).href);
  const problem = { code: "domain.conflict", args: { reason: "SoldOut", orderId: "abc" } };

  // The client leaves application/problem+json as text.
  for (const body of [problem, JSON.stringify(problem)]) {
    assert.deepEqual(readCommerceFailure({ status: 409, body }),
      { status: 409, reason: "SoldOut", field: undefined, orderId: "abc" });
  }
  assert.equal(readCommerceFailure({ status: 502, body: "<html>" }).reason, undefined);
  assert.deepEqual(readCommerceFailure(new Error("offline")), { status: 0 });
});

test("the elevation ticket lives in memory and lapses on its own", async () => {
  const elevation = await import(pathToFileURL(path.join(root, "src/lib/commerce/elevation.ts")).href);
  elevation.keepElevation("ticket", new Date(Date.now() + 60_000).toISOString());
  assert.equal(elevation.elevationHeader(), "ticket");
  assert.equal(elevation.elevationHeader(Date.now() + 61_000), null);
  elevation.keepElevation("ticket", "not a date");
  assert.equal(elevation.elevationHeader(), null);
  assert.doesNotMatch(await read("src/lib/commerce/elevation.ts"), /Storage|cookie/);
});

test("a pending order without a charge can ask for one again", async () => {
  const { chargeMissing } = await import(pathToFileURL(path.join(root, "src/lib/commerce/format.ts")).href);
  assert.equal(chargeMissing({ method: "pix", pixCopyPaste: null, checkoutUrl: null }), true);
  assert.equal(chargeMissing({ method: "pix", pixCopyPaste: "000201", checkoutUrl: null }), false);
  assert.equal(chargeMissing({ method: "card", pixCopyPaste: null, checkoutUrl: null }), true);
  assert.equal(chargeMissing({ method: "card", pixCopyPaste: null, checkoutUrl: "https://pay.example" }), false);
  // A provider page that takes Pix gives an address, not a code.
  assert.equal(chargeMissing({ method: "pix", pixCopyPaste: null, checkoutUrl: "https://pay.example" }), false);
});

test("a refund states the returned total the operator saw", async () => {
  assert.match(await read("src/lib/api/commerce-admin.ts"), /\{ amountMinor, expectedRefundedMinor \}/);
});
