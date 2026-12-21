import { NextResponse } from "next/server";
import { site } from "@/lib/site";
import { deliverLead } from "@/lib/leadDelivery";

export const runtime = "nodejs";
// Leads must never be statically cached.
export const dynamic = "force-dynamic";

type LeadPayload = {
  name?: string;
  phone?: string;
  email?: string;
  service?: string;
  zip?: string;
  /** Added 2026-09 (lighting journeys): street address of the home. */
  address?: string;
  details?: string;
  /** Added 2026-09 (Christmas remote quote): optional front-of-home photo as a
   *  JPEG data URL. Emailed as an attachment; NOT forwarded to the webhook. */
  photo?: string;
  source?: string;
  submittedAt?: string;
  attribution?: Record<string, string>;
  company?: string; // honeypot
  // A2P 10DLC SMS consent
  sms_marketing_consent?: string;
  sms_informational_consent?: string;
  consent_timestamp?: string;
  consent_page?: string;
};

/**
 * Lead intake endpoint.
 * ----------------------------------------------------------------------------
 * Delivers each submission to whichever destinations are configured via env:
 *   • LEAD_WEBHOOK_URL  → POST JSON (GoHighLevel / Zapier / Make / n8n)
 *   • RESEND_API_KEY    → email notification to LEAD_EMAIL_TO
 * Each destination gets one retry. If any still fails, an alert email goes to
 * LEAD_ALERT_EMAIL_TO (or LEAD_EMAIL_TO). If NO destination accepted the lead,
 * the visitor gets an error (502) so the form asks them to call, instead of a
 * false "received". Logic lives in src/lib/leadDelivery.ts (tested).
 * Locally with nothing configured the lead is logged and the request succeeds.
 */
export async function POST(req: Request) {
  let body: LeadPayload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  // Honeypot — silently accept bot submissions without delivering them.
  if (body.company) {
    return NextResponse.json({ ok: true });
  }

  const name = (body.name || "").trim();
  const phone = (body.phone || "").trim();
  if (!name || !phone) {
    return NextResponse.json(
      { ok: false, error: "Name and phone are required." },
      { status: 422 }
    );
  }

  const lead = {
    name,
    phone,
    email: (body.email || "").trim(),
    service: (body.service || "").trim() || "unspecified",
    zip: (body.zip || "").trim(),
    address: (body.address || "").trim(),
    details: (body.details || "").trim(),
    source: (body.source || "website").trim(),
    submittedAt: body.submittedAt || new Date().toISOString(),
    attribution: body.attribution || {},
    sms_marketing_consent: body.sms_marketing_consent === "yes" ? "yes" : "no",
    sms_informational_consent:
      body.sms_informational_consent === "yes" ? "yes" : "no",
    consent_timestamp: (body.consent_timestamp || "").trim(),
    consent_page: (body.consent_page || "").trim(),
  };

  // Photo stays out of the webhook payload (size); it rides along on the email.
  const photo = typeof body.photo === "string" && body.photo.startsWith("data:image/") ? body.photo : "";

  const outcome = await deliverLead(lead, photo, {
    fetch,
    env: process.env,
    siteName: site.name,
  });

  if (!outcome.delivered) {
    return NextResponse.json(
      { ok: false, error: "We could not send your request. Please call or text us." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
