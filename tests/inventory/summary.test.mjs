// The inventory summary Beacon reads: counts, quantities, item names and dates only. Synthetic state, no network.
// Run: npm test (node --experimental-strip-types --test).
import test from "node:test";
import assert from "node:assert/strict";
import { summarizeInventory, summarizeDivision, tokenMatches, bearerOf, LOW_STOCK_MAX } from "../../src/lib/inventorySummary.ts";

const division = {
  inventory: [
    { id: "track", name: "Track (Black)", cat: "Track", unit: "ft", variants: [
      { id: "4", label: "4 ft", qty: 120, reserved: 100, reorderAt: 40, unitCost: 3.1 },
      { id: "8", label: "8 ft", qty: 10, reserved: 0, reorderAt: 20, unitCost: 5.9, muteReorder: true },
    ] },
    { id: "ps", name: "Power supply", cat: "Power", unit: "ea", variants: [{ id: "std", label: "Standard", qty: 2, reserved: 2, reorderAt: 2, unitCost: 80 }] },
  ],
  projects: [
    { id: "p1", name: "A Customer", address: "1 Private Lane", date: "2027-01-14", footage: 150, status: "reserved", items: [{ groupId: "track", variantId: "4", qty: 40 }], neededItems: [{ groupId: "track", variantId: "4", qty: 40 }] },
    { id: "p2", name: "Another Customer", address: "2 Private Lane", date: "2027-01-20", footage: 90, status: "planned", items: [{ groupId: "track", variantId: "4", qty: 10 }], neededItems: [{ groupId: "track", variantId: "4", qty: 24 }, { groupId: "ps", variantId: "std", qty: 1 }] },
    { id: "p3", name: "Done Customer", date: "2026-11-02", footage: 200, status: "installed", items: [], neededItems: [] },
  ],
  installs: [{ projectId: "p3", date: "2026-11-05", lines: [], totalCost: 1234.5, footage: 210, costPerFoot: 5.88 }, { projectId: "p0", date: "2026-10-20", lines: [], totalCost: 500, footage: 80, costPerFoot: 6.25 }],
  ledger: [{ id: "l1", at: "2026-12-01T10:00:00Z", g: "track", v: "4", n: "Track", u: "ft", b: 100, a: 120, d: 20, k: "receive", who: "Someone", refName: "A Customer" }],
};

test("a division is summarised as counts, quantities and dates, never names, addresses or costs", () => {
  const s = summarizeDivision(division);
  assert.equal(s.items, 2); assert.equal(s.variants, 3); assert.equal(s.onHand, 132); assert.equal(s.reserved, 102); assert.equal(s.available, 30);
  assert.deepEqual(s.lowStock, [{ item: "Power supply", variant: "Standard", available: 0, reorderAt: 2 }, { item: "Track (Black)", variant: "4 ft", available: 20, reorderAt: 40 }], "low stock is available at or under the reorder point, muted items left out, out of stock first");
  assert.deepEqual(s.projects, { open: 2, ready: 1, planned: 1, readyShare: 0.5, shortLines: 2 }, "installed projects are closed; a reserved project with every line covered is ready");
  assert.deepEqual(s.upcoming, [{ date: "2027-01-14", status: "reserved", footage: 150, short: 0 }, { date: "2027-01-20", status: "planned", footage: 90, short: 2 }]);
  assert.deepEqual(s.installs, { count: 2, feet: 290, lastDate: "2026-11-05" });
  assert.deepEqual(s.feetByMonth, { "2026-11": 210, "2026-10": 80 }); assert.deepEqual(s.installsByMonth, { "2026-11": 1, "2026-10": 1 });
  assert.equal(s.ledgerEntries, 1); assert.equal(s.lastChangeAt, "2026-12-01T10:00:00Z");
  const text = JSON.stringify(s);
  for (const secret of ["Customer", "Private Lane", "Someone", "1234.5", "unitCost", "costPerFoot", "totalCost", "3.1", "5.88"]) assert.doesNotMatch(text, new RegExp(secret), secret + " must not reach the summary");
});

test("the whole state: divisions, the legacy flat shape, odd keys, and the document's own stamps", () => {
  const s = summarizeInventory({ divisions: { permanent: division, christmas: {}, "Bad Key": division }, nextId: 400 }, { updatedAt: 1798000000000, savedAt: "2026-12-23T10:00:00.000Z" });
  assert.equal(s.ok, true); assert.equal(s.version, 1); assert.equal(s.updatedAt, 1798000000000); assert.equal(s.savedAt, "2026-12-23T10:00:00.000Z");
  assert.deepEqual(Object.keys(s.divisions), ["permanent", "christmas"]);
  assert.equal(s.divisions.christmas.items, 0); assert.equal(s.divisions.christmas.projects.readyShare, null, "no open projects means no share, never 0");
  assert.deepEqual(Object.keys(summarizeInventory(division).divisions), ["permanent"], "the pre-division flat shape is the permanent division");
  assert.deepEqual(summarizeInventory(null).divisions, {});
});

test("low stock is capped so the summary stays small", () => {
  const many = { inventory: Array.from({ length: LOW_STOCK_MAX + 10 }, (_, i) => ({ id: "i" + i, name: "Item " + i, variants: [{ id: "v", label: "v", qty: 0, reserved: 0, reorderAt: 5 }] })) };
  assert.equal(summarizeDivision(many).lowStock.length, LOW_STOCK_MAX);
});

test("the read token: bearer parsing and constant-time matching", () => {
  const token = "x".repeat(32);
  assert.equal(bearerOf("Bearer " + token), token); assert.equal(bearerOf("Basic abc"), null); assert.equal(bearerOf(null), null);
  assert.equal(tokenMatches(token, token), true); assert.equal(tokenMatches(token + "y", token), false); assert.equal(tokenMatches(token, "short"), false, "a short expected token is refused outright");
  assert.equal(tokenMatches("", token), false); assert.equal(tokenMatches(token, undefined), false);
});
