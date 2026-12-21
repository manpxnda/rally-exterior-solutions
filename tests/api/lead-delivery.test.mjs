// Unit tests for src/lib/leadDelivery.ts (lead delivery: retry + alert + honest failure).
// Run: node --test tests/api/lead-delivery.test.mjs   (Node 22.18+ strips TypeScript types natively; on older 22.x add
// --experimental-strip-types). No network: fetch is faked, all data is synthetic.
import { test } from "node:test";
import assert from "node:assert/strict";
import { deliverLead } from "../../src/lib/leadDelivery.ts";

const lead = {
  name: "Test Person",
  phone: "(555) 010-0000",
  email: "test@example.com",
  service: "permanent-lighting",
  zip: "00000",
  address: "1 Example St",
  details: "<b>synthetic</b>",
  source: "website",
  submittedAt: "2026-12-21T12:00:00.000Z",
  attribution: { utm_source: "test" },
  sms_marketing_consent: "no",
  sms_informational_consent: "yes",
  consent_timestamp: "",
  consent_page: "/design-consultation",
};

const ENV = {
  NODE_ENV: "production",
  LEAD_WEBHOOK_URL: "https://hooks.example.test/lead",
  RESEND_API_KEY: "re_test",
  LEAD_EMAIL_TO: "inbox@example.test",
};

/** Fake fetch. `plan` maps "webhook" | "email" | "alert" to a list of statuses, one per call
 *  (last one repeats); a status of "throw" simulates a network error. Records every call. */
function fakeFetch(plan) {
  const calls = [];
  const count = { webhook: 0, email: 0, alert: 0 };
  const fn = async (url, init) => {
    const body = JSON.parse(init.body);
    const kind = url.includes("resend.com")
      ? (body.subject.includes("lead delivery") ? "alert" : "email")
      : "webhook";
    calls.push({ kind, url, body });
    const list = plan[kind] ?? [200];
    const status = list[Math.min(count[kind]++, list.length - 1)];
    if (status === "throw") throw new Error("network down");
    return { ok: status >= 200 && status < 300, status };
  };
  return { fn, calls, count };
}

const quietLog = () => {
  const lines = [];
  return { lines, error: (...a) => lines.push(["error", ...a]), info: (...a) => lines.push(["info", ...a]) };
};

const run = (plan, env = ENV, photo = "") => {
  const f = fakeFetch(plan);
  const log = quietLog();
  return deliverLead(lead, photo, { fetch: f.fn, env, siteName: "Test Co", retryDelayMs: 0, log })
    .then((outcome) => ({ outcome, ...f, log }));
};

test("both destinations succeed first time: delivered, no retry, no alert", async () => {
  const { outcome, count } = await run({ webhook: [200], email: [200] });
  assert.equal(outcome.delivered, true);
  assert.equal(outcome.webhook, "sent");
  assert.equal(outcome.email, "sent");
  assert.equal(outcome.alert, "not-needed");
  assert.deepEqual(count, { webhook: 1, email: 1, alert: 0 });
});

test("a destination that fails once is retried once and then succeeds", async () => {
  const { outcome, count } = await run({ webhook: [500, 200], email: ["throw", 200] });
  assert.equal(outcome.delivered, true);
  assert.equal(outcome.webhook, "sent");
  assert.equal(outcome.email, "sent");
  assert.equal(outcome.alert, "not-needed");
  assert.deepEqual(count, { webhook: 2, email: 2, alert: 0 });
});

test("both fail after retry: NOT delivered, alert email sent with the lead", async () => {
  const { outcome, count, calls, log } = await run({ webhook: [503], email: [500], alert: [200] });
  assert.equal(outcome.delivered, false);
  assert.equal(outcome.webhook, "failed");
  assert.equal(outcome.email, "failed");
  assert.equal(outcome.alert, "sent");
  assert.deepEqual(count, { webhook: 2, email: 2, alert: 1 }, "exactly one retry each");
  const alert = calls.find((c) => c.kind === "alert").body;
  assert.match(alert.subject, /^FAILED lead delivery: Test Person/);
  assert.deepEqual(alert.to, ["inbox@example.test"]);
  assert.match(alert.html, /\(555\) 010-0000/);
  assert.match(alert.html, /NOT delivered/);
  assert.match(alert.html, /&lt;b&gt;synthetic&lt;\/b&gt;/, "lead text is HTML-escaped");
  assert.equal(alert.attachments, undefined, "alert never carries the photo");
  assert.ok(log.lines.some((l) => l[0] === "error" && String(l[1]).includes("DELIVERY PROBLEM")));
  assert.ok(log.lines.some((l) => String(l[2]).includes("Test Person")), "full lead is in the log");
});

test("one destination fails, the other works: delivered, partial alert sent", async () => {
  const { outcome, calls } = await run({ webhook: [500], email: [200], alert: [200] });
  assert.equal(outcome.delivered, true);
  assert.equal(outcome.webhook, "failed");
  assert.equal(outcome.email, "sent");
  assert.equal(outcome.alert, "sent");
  assert.match(calls.find((c) => c.kind === "alert").body.subject, /^Partial lead delivery/);
});

test("lead email fails because of a photo but the photo-free alert gets through", async () => {
  const photo = "data:image/jpeg;base64,AAAA";
  const { outcome, calls } = await run({ webhook: [500], email: [422], alert: [200] }, ENV, photo);
  assert.equal(outcome.delivered, false);
  assert.equal(outcome.alert, "sent");
  const leadEmail = calls.find((c) => c.kind === "email").body;
  assert.equal(leadEmail.attachments[0].content, "AAAA");
  const hook = calls.find((c) => c.kind === "webhook").body;
  assert.equal(hook.has_photo, "yes");
  assert.equal(hook.photo, undefined, "photo never goes to the webhook");
});

test("alert goes to LEAD_ALERT_EMAIL_TO when set (comma list)", async () => {
  const env = { ...ENV, LEAD_ALERT_EMAIL_TO: "a@example.test, b@example.test" };
  const { calls } = await run({ webhook: [500], email: [500], alert: [200] }, env);
  assert.deepEqual(calls.find((c) => c.kind === "alert").body.to, ["a@example.test", "b@example.test"]);
});

test("alert email itself failing is reported, not thrown", async () => {
  const { outcome } = await run({ webhook: [500], email: [500], alert: [500] });
  assert.equal(outcome.delivered, false);
  assert.equal(outcome.alert, "failed");
});

test("only the webhook configured and it fails: not delivered, alert not configured", async () => {
  const env = { NODE_ENV: "production", LEAD_WEBHOOK_URL: ENV.LEAD_WEBHOOK_URL };
  const { outcome, count } = await run({ webhook: ["throw"] }, env);
  assert.equal(outcome.delivered, false);
  assert.equal(outcome.email, "skipped");
  assert.equal(outcome.alert, "not-configured");
  assert.equal(count.webhook, 2);
});

test("production with nothing configured counts as not delivered", async () => {
  const { outcome, calls } = await run({}, { NODE_ENV: "production" });
  assert.equal(outcome.delivered, false);
  assert.equal(calls.length, 0);
});

test("local dev with nothing configured still succeeds (form testable without secrets)", async () => {
  const { outcome, log } = await run({}, { NODE_ENV: "development" });
  assert.equal(outcome.delivered, true);
  assert.equal(outcome.alert, "not-needed");
  assert.ok(log.lines.some((l) => l[0] === "info"));
});

test("webhook secret header is sent when configured", async () => {
  const seen = [];
  const env = { ...ENV, LEAD_WEBHOOK_SECRET: "s3cret" };
  await deliverLead(lead, "", {
    fetch: async (url, init) => { seen.push({ url, headers: init.headers }); return { ok: true, status: 200 }; },
    env, siteName: "Test Co", retryDelayMs: 0, log: quietLog(),
  });
  assert.equal(seen.find((s) => s.url === ENV.LEAD_WEBHOOK_URL).headers["X-Rally-Secret"], "s3cret");
});

test("retry waits before the second attempt", async () => {
  const waits = [];
  const f = fakeFetch({ webhook: [500, 200], email: [200] });
  await deliverLead(lead, "", {
    fetch: f.fn, env: ENV, siteName: "Test Co", retryDelayMs: 750,
    sleep: async (ms) => { waits.push(ms); }, log: quietLog(),
  });
  assert.deepEqual(waits, [750]);
});
