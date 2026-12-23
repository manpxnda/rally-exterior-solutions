/**
 * Inventory summary for Beacon — what the business's scorecard may read.
 * ----------------------------------------------------------------------------
 * Beacon (the executive scorecard) reads a summary of the inventory app's
 * state once an hour. The summary carries counts, quantities, dates and item
 * names only: never a customer's name or address, never a unit cost or a job's
 * cost. It is computed here, server-side, from the same state the app saves to
 * Redis, so the app itself does not change.
 *
 * Division shape (see public/inventory/index.html, normalizeDivision):
 *   inventory[]: { id, name, cat, unit, variants[]: { id, label, qty, reserved, reorderAt, unitCost, muteReorder } }
 *   projects[]:  { id, name, address, date, footage, status: planned | reserved | installed, items[], neededItems[] }
 *   installs[]:  { projectId, date, lines[], totalCost, footage, costPerFoot }
 *   ledger[]:    { at, g, v, n, u, b, a, d, k, who, ref?, refName?, note? }
 */

type Variant = { id?: unknown; label?: unknown; qty?: unknown; reserved?: unknown; reorderAt?: unknown; muteReorder?: unknown };
type Item = { id?: unknown; name?: unknown; cat?: unknown; unit?: unknown; variants?: unknown };
type Line = { groupId?: unknown; variantId?: unknown; qty?: unknown };
type Project = { id?: unknown; date?: unknown; footage?: unknown; status?: unknown; items?: unknown; neededItems?: unknown };
type Install = { projectId?: unknown; date?: unknown; footage?: unknown };
type Division = { inventory?: unknown; projects?: unknown; installs?: unknown; ledger?: unknown };

export type LowStock = { item: string; variant: string; available: number; reorderAt: number };
export type Upcoming = { date: string | null; status: string; footage: number; short: number };
export type DivisionSummary = {
  items: number;
  variants: number;
  onHand: number;
  reserved: number;
  available: number;
  lowStock: LowStock[];
  projects: { open: number; ready: number; planned: number; readyShare: number | null; shortLines: number };
  upcoming: Upcoming[];
  installs: { count: number; feet: number; lastDate: string | null };
  feetByMonth: Record<string, number>;
  installsByMonth: Record<string, number>;
  ledgerEntries: number;
  lastChangeAt: string | null;
};
export type InventorySummary = {
  ok: true;
  version: 1;
  updatedAt: number;
  savedAt: string | null;
  divisions: Record<string, DivisionSummary>;
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const monthOf = (date: string) => (/^\d{4}-\d{2}/.test(date) ? date.slice(0, 7) : null);
export const LOW_STOCK_MAX = 40;
export const UPCOMING_MAX = 12;

export function summarizeDivision(raw: unknown): DivisionSummary {
  const d = (raw && typeof raw === "object" ? raw : {}) as Division;
  const items = arr<Item>(d.inventory);
  const have = new Map<string, number>(); // "groupId|variantId" → available (qty − reserved)
  let variants = 0, onHand = 0, reserved = 0;
  const lowStock: LowStock[] = [];
  for (const it of items) {
    for (const v of arr<Variant>(it.variants)) {
      variants++;
      const qty = num(v.qty), res = num(v.reserved), reorderAt = num(v.reorderAt), avail = qty - res;
      onHand += qty; reserved += res;
      have.set(str(it.id) + "|" + str(v.id), avail);
      if (reorderAt > 0 && !v.muteReorder && avail <= reorderAt && lowStock.length < LOW_STOCK_MAX) {
        lowStock.push({ item: str(it.name), variant: str(v.label), available: avail, reorderAt });
      }
    }
  }
  // Out of stock first, then the least available, then the deepest under its reorder point.
  lowStock.sort((a, b) => a.available - b.available || (a.available - a.reorderAt) - (b.available - b.reorderAt));

  const installs = arr<Install>(d.installs);
  const installed = new Set(installs.map((i) => str(i.projectId)));
  const projects = arr<Project>(d.projects);
  let open = 0, ready = 0, planned = 0, shortLines = 0;
  const upcoming: Upcoming[] = [];
  for (const p of projects) {
    const status = str(p.status) || "planned";
    if (status === "installed" || installed.has(str(p.id))) continue;
    open++;
    const reservedFor = new Map<string, number>();
    for (const l of arr<Line>(p.items)) reservedFor.set(str(l.groupId) + "|" + str(l.variantId), (reservedFor.get(str(l.groupId) + "|" + str(l.variantId)) || 0) + num(l.qty));
    let short = 0;
    for (const n of arr<Line>(p.neededItems)) if (num(n.qty) > (reservedFor.get(str(n.groupId) + "|" + str(n.variantId)) || 0)) short++;
    shortLines += short;
    if (status === "reserved" && short === 0) ready++; else planned++;
    upcoming.push({ date: str(p.date) || null, status: status === "reserved" && short === 0 ? "reserved" : "planned", footage: num(p.footage), short });
  }
  upcoming.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));

  const feetByMonth: Record<string, number> = {}, installsByMonth: Record<string, number> = {};
  let feet = 0, lastDate: string | null = null;
  for (const i of installs) {
    const date = str(i.date), m = monthOf(date), f = num(i.footage);
    feet += f;
    if (m) { feetByMonth[m] = (feetByMonth[m] || 0) + f; installsByMonth[m] = (installsByMonth[m] || 0) + 1; }
    if (date && (!lastDate || date > lastDate)) lastDate = date;
  }
  const ledger = arr<{ at?: unknown }>(d.ledger);
  let lastChangeAt: string | null = null;
  for (const e of ledger) { const at = str(e.at); if (at && (!lastChangeAt || at > lastChangeAt)) lastChangeAt = at; }

  return {
    items: items.length, variants, onHand, reserved, available: onHand - reserved, lowStock,
    projects: { open, ready, planned, readyShare: open ? ready / open : null, shortLines },
    upcoming: upcoming.slice(0, UPCOMING_MAX),
    installs: { count: installs.length, feet, lastDate },
    feetByMonth, installsByMonth, ledgerEntries: ledger.length, lastChangeAt,
  };
}

/** The whole state (the { divisions, nextId } shape, or the pre-division flat shape, which is the permanent division). */
export function summarizeInventory(state: unknown, meta: { updatedAt?: unknown; savedAt?: unknown } = {}): InventorySummary {
  const s = (state && typeof state === "object" ? state : {}) as { divisions?: unknown; inventory?: unknown };
  const divisions: Record<string, DivisionSummary> = {};
  if (s.divisions && typeof s.divisions === "object") {
    for (const [key, div] of Object.entries(s.divisions as Record<string, unknown>)) if (/^[a-z][a-z0-9_-]{0,39}$/.test(key)) divisions[key] = summarizeDivision(div);
  } else if (Array.isArray(s.inventory)) {
    divisions.permanent = summarizeDivision(s);
  }
  return { ok: true, version: 1, updatedAt: num(meta.updatedAt), savedAt: typeof meta.savedAt === "string" ? meta.savedAt : null, divisions };
}

/** Constant-time comparison of two short secrets (same length or not). */
export function tokenMatches(presented: string | null | undefined, expected: string | undefined): boolean {
  if (!presented || !expected || expected.length < 24) return false;
  let diff = presented.length ^ expected.length;
  for (let i = 0; i < Math.max(presented.length, expected.length); i++) diff |= (presented.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  return diff === 0;
}
export const bearerOf = (header: string | null | undefined) => (header && /^Bearer\s+(\S+)$/i.test(header) ? header.replace(/^Bearer\s+/i, "").trim() : null);
