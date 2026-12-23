import { NextResponse } from "next/server";
import { readLatestInventory, redisConfigured } from "@/lib/inventoryStore";
import { bearerOf, summarizeInventory, tokenMatches } from "@/lib/inventorySummary";

/**
 * GET /inventory/api/summary — the inventory summary Beacon reads once an hour.
 * ----------------------------------------------------------------------------
 * Read-only. Proves itself with `Authorization: Bearer <INVENTORY_READ_TOKEN>`
 * (a long random string set in Vercel; the same value is a Beacon function
 * secret). The Basic Auth gate in middleware.ts lets this one path through on a
 * matching bearer; this route checks the token again. Counts, quantities, item
 * names and dates only: no customers, no addresses, no costs (see
 * lib/inventorySummary.ts). Nothing here writes.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

export async function GET(req: Request) {
  const expected = process.env.INVENTORY_READ_TOKEN;
  if (!expected) return NextResponse.json({ ok: false, error: "The inventory summary is not configured." }, { status: 503, headers: noStore });
  if (!tokenMatches(bearerOf(req.headers.get("authorization")), expected)) {
    return NextResponse.json({ ok: false, error: "The read token was not accepted." }, { status: 401, headers: noStore });
  }
  if (!redisConfigured()) return NextResponse.json({ ok: false, error: "Cloud sync is not configured." }, { status: 503, headers: noStore });
  try {
    const doc = await readLatestInventory();
    if (!doc || !doc.state) return NextResponse.json({ ok: false, error: "No inventory has been saved yet." }, { status: 404, headers: noStore });
    return NextResponse.json(summarizeInventory(doc.state, { updatedAt: doc.updatedAt, savedAt: doc.savedAt }), { headers: noStore });
  } catch (err) {
    console.error("[inventory] summary failed", err);
    return NextResponse.json({ ok: false, error: "Read failed." }, { status: 500, headers: noStore });
  }
}
