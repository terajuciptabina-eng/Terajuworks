import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [build, renovation, client, api] = await Promise.all([
  readFile(new URL("../buildplanner-v2.html", import.meta.url), "utf8"),
  readFile(new URL("../renovationplanner-v2.html", import.meta.url), "utf8"),
  readFile(new URL("../detailed-quotation-subscription.js", import.meta.url), "utf8"),
  readFile(new URL("../workers/api/src/subscription.js", import.meta.url), "utf8")
]);

test("BuildPlanner and RenovationPlanner load the same account subscription gate", () => {
  for (const html of [build, renovation]) {
    assert.ok(html.includes('src="detailed-quotation-subscription.js?v='));
    assert.ok(html.includes("openDetailedQuotationPromo()"));
    assert.ok(html.includes("setDetailedQuotationLocked(false)"));
  }
  assert.ok(build.includes("setDetailedQuotationLocked(type==='detail')"));
  assert.ok(renovation.includes("setDetailedQuotationLocked(true)"));
});

test("expired free promotion UI is not shipped in either planner", () => {
  for (const html of [build, renovation]) {
    assert.doesNotMatch(html, /DETAILED_QUOTATION_PROMO\s*=\s*true/);
    assert.doesNotMatch(html, /FREE until 31 October 2026/i);
  }
  assert.doesNotMatch(renovation, /src="detailed-quotation-promo-ui\.js"/);
});

test("client checks authenticated account entitlement and routes payment through subscription API", () => {
  assert.match(client, /https:\/\/auth\.hellogomogie\.com\/api\/subscription/);
  assert.match(client, /credentials:\s*"include"/);
  assert.match(client, /action:\s*"create"/);
  assert.match(client, /action:\s*"verify"/);
  assert.match(client, /RM9\.90/);
  assert.match(client, /Continue to ToyyibPay/);
  assert.doesNotMatch(client, /terajuDetailedQuotationPaid|localStorage\.setItem/);
});

test("server subscription entitlement is account-backed and lasts 30 days", () => {
  assert.match(api, /const PRICE_SEN = 990/);
  assert.match(api, /tw_detail_subscriptions/);
  assert.match(api, /tw_detail_subscription_payments/);
  assert.match(api, /datetime\('now','\+30 days'\)/);
});


test("ToyyibPay bill requires payer information and sends the signed-in account details", () => {
  assert.match(api, /billPayorInfo:\s*"1"/);
  assert.match(api, /billTo:\s*payerName/);
  assert.match(api, /billEmail:\s*payerEmail/);
  assert.match(api, /billPhone:\s*payerPhone/);
  assert.match(api, /safe\(account\.phone, 30\)/);
  assert.match(api, /phone number is missing from your TERAJUWORKS profile/i);
  assert.doesNotMatch(api, /billPayorInfo:\s*"0"/);
});

test("planner subscription checkout uses a premium responsive payment modal", () => {
  for (const html of [build, renovation]) {
    assert.match(html, /tc-detail-payment-premium/);
    assert.match(html, /linear-gradient\(135deg,#111827/);
    assert.match(html, /@media\(max-width:520px\)/);
  }
});
