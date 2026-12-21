/**
 * Lead delivery with one retry and a failure alert (added 2026-12-21).
 * ----------------------------------------------------------------------------
 * Before this, /api/lead told the visitor "received" even when both the
 * webhook and the info@ email failed, so the lead survived only in Vercel logs.
 *
 * Rules:
 *   • Each configured destination (webhook, email) is tried, and retried ONCE
 *     after a short pause if it throws or answers non-2xx.
 *   • The lead counts as delivered if at least one destination succeeded.
 *   • If any configured destination still failed after its retry, an alert
 *     email goes to LEAD_ALERT_EMAIL_TO (falls back to LEAD_EMAIL_TO) with the
 *     full lead, without the photo, so someone can enter it by hand.
 *   • If nothing was delivered (all failed, or in production nothing is
 *     configured), the caller must report failure to the visitor.
 *
 * Kept free of Next.js and "@/" imports so `node --test` can load it directly
 * (tests/api/lead-delivery.test.mjs). Only erasable TypeScript syntax is used.
 */

export type DestinationResult = "sent" | "skipped";

export type DeliveryOutcome = {
  /** At least one destination accepted the lead. */
  delivered: boolean;
  /** Per destination: sent, skipped (not configured) or failed (after retry). */
  webhook: "sent" | "skipped" | "failed";
  email: "sent" | "skipped" | "failed";
  /** Error text per failed destination (last attempt). */
  errors: string[];
  /** Whether an alert email was attempted / accepted. */
  alert: "not-needed" | "sent" | "failed" | "not-configured";
};

export type LeadRecord = {
  name: string;
  phone: string;
  email: string;
  service: string;
  zip: string;
  address: string;
  details: string;
  source: string;
  submittedAt: string;
  attribution: Record<string, string>;
  sms_marketing_consent: string;
  sms_informational_consent: string;
  consent_timestamp: string;
  consent_page: string;
};

export type DeliveryDeps = {
  fetch: typeof fetch;
  env: Record<string, string | undefined>;
  siteName: string;
  /** Pause before the retry. Tests pass 0. */
  retryDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  log?: Pick<Console, "error" | "info">;
};

const DEFAULT_RETRY_DELAY_MS = 800;

export async function deliverLead(
  lead: LeadRecord,
  photo: string,
  deps: DeliveryDeps
): Promise<DeliveryOutcome> {
  const log = deps.log ?? console;
  const delay = deps.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  const [webhook, email] = await Promise.all([
    withRetry(() => forwardToWebhook({ ...lead, has_photo: photo ? "yes" : "no" }, deps), delay, sleep),
    withRetry(() => sendLeadEmail(lead, photo, deps), delay, sleep),
  ]);

  const errors: string[] = [];
  if (webhook.state === "failed") errors.push(`webhook: ${webhook.error}`);
  if (email.state === "failed") errors.push(`email: ${email.error}`);

  const delivered = webhook.state === "sent" || email.state === "sent";
  const production = deps.env.NODE_ENV === "production";
  // In production a lead with no destination configured is a lost lead too.
  const nothingConfigured = webhook.state === "skipped" && email.state === "skipped";

  const outcome: DeliveryOutcome = {
    delivered: delivered || (nothingConfigured && !production),
    webhook: webhook.state,
    email: email.state,
    errors,
    alert: "not-needed",
  };

  if (errors.length > 0 || (nothingConfigured && production)) {
    if (nothingConfigured) errors.push("no delivery destination is configured");
    // Full lead in the server log so it is never only in someone's memory.
    log.error("[lead] DELIVERY PROBLEM", JSON.stringify({ outcome: { ...outcome, alert: undefined }, lead }));
    outcome.alert = await sendAlert(lead, outcome, deps).catch((err) => {
      log.error("[lead] alert email failed", String(err));
      return "failed" as const;
    });
  } else if (nothingConfigured) {
    log.info("[lead] (no delivery destination configured)", lead);
  }

  return outcome;
}

async function withRetry(
  attempt: () => Promise<DestinationResult>,
  delay: number,
  sleep: (ms: number) => Promise<void>
): Promise<{ state: "sent" | "skipped" | "failed"; error?: string }> {
  let lastError = "";
  for (let i = 0; i < 2; i++) {
    try {
      return { state: await attempt() };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (i === 0 && delay > 0) await sleep(delay);
    }
  }
  return { state: "failed", error: lastError };
}

async function forwardToWebhook(lead: object, deps: DeliveryDeps): Promise<DestinationResult> {
  const url = deps.env.LEAD_WEBHOOK_URL;
  if (!url) return "skipped";

  const res = await deps.fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(deps.env.LEAD_WEBHOOK_SECRET ? { "X-Rally-Secret": deps.env.LEAD_WEBHOOK_SECRET } : {}),
    },
    body: JSON.stringify(lead),
  });
  if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
  return "sent";
}

function emailConfig(deps: DeliveryDeps) {
  return {
    apiKey: deps.env.RESEND_API_KEY,
    to: deps.env.LEAD_EMAIL_TO,
    from: deps.env.LEAD_EMAIL_FROM || "leads@rallyexteriorsolutions.com",
  };
}

async function resendSend(apiKey: string, body: object, deps: DeliveryDeps): Promise<void> {
  const res = await deps.fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
}

function leadTable(lead: LeadRecord, photoNote: string): string {
  const row = (k: string, v: string) => `<tr><td><strong>${k}</strong></td><td>${v}</td></tr>`;
  return `
    <table cellpadding="6" style="font-family:sans-serif;font-size:14px">
      ${row("Name", escapeHtml(lead.name))}
      ${row("Phone", `<a href="tel:${escapeHtml(lead.phone)}">${escapeHtml(lead.phone)}</a>`)}
      ${row("Email", escapeHtml(lead.email) || "—")}
      ${row("Service", escapeHtml(lead.service))}
      ${row("ZIP", escapeHtml(lead.zip) || "—")}
      ${row("Address", escapeHtml(lead.address) || "—")}
      ${row("Photo", photoNote)}
      ${row("Details", escapeHtml(lead.details) || "—")}
      ${row("Source", escapeHtml(lead.source))}
      ${row("Submitted", escapeHtml(lead.submittedAt))}
      ${row("SMS marketing consent", escapeHtml(lead.sms_marketing_consent))}
      ${row("SMS informational consent", escapeHtml(lead.sms_informational_consent))}
      ${row("Consent timestamp", escapeHtml(lead.consent_timestamp) || "—")}
      ${row("Consent page", escapeHtml(lead.consent_page) || "—")}
    </table>`;
}

function attributionHtml(lead: LeadRecord): string {
  const text = Object.entries(lead.attribution)
    .map(([k, v]) => `${escapeHtml(k)}: ${escapeHtml(String(v))}`)
    .join("<br/>");
  return text ? `<p style="font-family:sans-serif;font-size:12px;color:#555">${text}</p>` : "";
}

async function sendLeadEmail(lead: LeadRecord, photo: string, deps: DeliveryDeps): Promise<DestinationResult> {
  const { apiKey, to, from } = emailConfig(deps);
  if (!apiKey || !to) return "skipped";

  const html = `
    <h2>New estimate request — ${escapeHtml(deps.siteName)}</h2>
    ${leadTable(lead, photo ? "Attached (front of home)" : "—")}
    ${attributionHtml(lead)}
  `;

  await resendSend(
    apiKey,
    {
      from: `${deps.siteName} <${from}>`,
      to: [to],
      reply_to: lead.email || undefined,
      subject: `New Estimate Request: ${lead.name} — ${lead.service}`,
      html,
      ...(photo
        ? {
            attachments: [
              { filename: "front-of-home.jpg", content: photo.replace(/^data:image\/\w+;base64,/, "") },
            ],
          }
        : {}),
    },
    deps
  );
  return "sent";
}

/**
 * Alert email. Sent through Resend like the lead email, but smaller (no photo),
 * so it can still arrive when the lead email failed because of the attachment
 * or a passing Resend error. If Resend is down entirely the alert fails too;
 * the full lead is then in the Vercel log line tagged "[lead] DELIVERY PROBLEM".
 */
async function sendAlert(
  lead: LeadRecord,
  outcome: DeliveryOutcome,
  deps: DeliveryDeps
): Promise<"sent" | "not-configured"> {
  const { apiKey, from } = emailConfig(deps);
  const to = deps.env.LEAD_ALERT_EMAIL_TO || deps.env.LEAD_EMAIL_TO;
  if (!apiKey || !to) return "not-configured";

  const headline = outcome.delivered
    ? "One lead destination failed. The lead reached the other one, but check it was not missed."
    : "This lead was NOT delivered. The customer was told to call. Enter it by hand now.";

  const html = `
    <h2>LEAD DELIVERY PROBLEM — ${escapeHtml(deps.siteName)}</h2>
    <p style="font-family:sans-serif;font-size:14px"><strong>${headline}</strong></p>
    <ul style="font-family:sans-serif;font-size:14px">
      <li>Webhook: ${outcome.webhook.toUpperCase()}</li>
      <li>Email to ${escapeHtml(deps.env.LEAD_EMAIL_TO || "(not set)")}: ${outcome.email.toUpperCase()}</li>
      ${outcome.errors.map((e) => `<li>Error: ${escapeHtml(e)}</li>`).join("")}
    </ul>
    ${leadTable(lead, "Not included in alerts")}
    ${attributionHtml(lead)}
  `;

  await resendSend(
    apiKey,
    {
      from: `${deps.siteName} <${from}>`,
      to: to.split(",").map((s) => s.trim()).filter(Boolean),
      subject: `${outcome.delivered ? "Partial" : "FAILED"} lead delivery: ${lead.name} — ${lead.service}`,
      html,
    },
    deps
  );
  return "sent";
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
