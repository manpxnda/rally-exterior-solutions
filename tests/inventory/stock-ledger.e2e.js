// Stock log: every change to an on-hand count is recorded with reason + who. ~45 s.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const RALLY = 'http://localhost:3111';
const OUT = process.env.OUT || path.join(process.env.HOME, 'Desktop', 'Rally staging screenshots', 'stock-ledger');
fs.mkdirSync(OUT, { recursive: true });
const CREDS = { username: 'test', password: 'test' };
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); };
const sq = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const settled = (p) => p.waitForFunction(() => /Synced|Cloud|Offline|failed/.test(document.getElementById('sync-pill').textContent), null, { timeout: 30000 });
const ledger = (p) => p.evaluate(() => state.ledger.map(e => ({ n: e.n, d: e.d, b: e.b, a: e.a, k: e.k, ref: e.ref, refName: e.refName, note: e.note, who: e.who })));
const last = async (p, n = 1) => (await ledger(p)).slice(-n);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ httpCredentials: CREDS, viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
  let promptSeen = 0;
  page.on('dialog', async (d) => { if (d.type() === 'prompt') { promptSeen++; await d.accept('Jason'); } else await d.accept(); });
  await page.goto(RALLY + '/inventory', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await settled(page);
  await page.click('.div-btn:has-text("Christmas Lighting")');
  await page.waitForTimeout(300);

  check('fresh state has an empty ledger and a "Stock log" tab', (await page.evaluate(() => Array.isArray(state.ledger) && state.ledger.length === 0)) && (await page.locator('#nav-ledger').count()) === 1);
  check('topbar asks who you are until a name is set', /Who are you\?/.test(await page.locator('#who-pill').innerText()));

  // 1. Inline count change → reason modal → ledger entry (+ name prompt the first time)
  const bulbs0 = await page.evaluate(() => state.inventory[0].variants[0].qty);
  await page.click('tr.g-row:has-text("C9 Bulbs")');
  const qtyInput = page.locator('tr.v-row', { hasText: 'Warm white' }).locator('.qty-input');
  await qtyInput.fill(String(bulbs0 + 25));
  await qtyInput.press('Tab');
  await page.waitForTimeout(200);
  const modal = sq(await page.locator('.modal').innerText());
  check('changing a count opens a reason modal with the before → after and reason pills', new RegExp(`C9 Bulbs — Warm white: ${bulbs0.toLocaleString()} → ${(bulbs0 + 25).toLocaleString()}`).test(modal) && /\+25 bulbs/.test(modal) && /Physical recount/.test(modal) && /Found more/.test(modal) && /Damaged \/ scrapped/.test(modal), modal.slice(0, 200));
  await page.screenshot({ path: path.join(OUT, '01-count-reason.png') });
  await page.click('#cr-pills button:has-text("Found more")');
  await page.fill('#cr-note', 'Box behind the shelving');
  await page.click('.modal-footer button:has-text("Save count")');
  await page.waitForTimeout(300);
  let e = (await last(page))[0];
  check('entry recorded: +25, before/after, reason + note, who (prompted once)', e && e.k === 'count' && e.d === 25 && e.b === bulbs0 && e.a === bulbs0 + 25 && e.note === 'Found more — Box behind the shelving' && e.who === 'Jason' && promptSeen === 1, JSON.stringify(e));
  check('topbar now shows the name', /👤 Jason/.test(await page.locator('#who-pill').innerText()));
  check('stock actually changed', (await page.evaluate(() => state.inventory[0].variants[0].qty)) === bulbs0 + 25);

  // Cancel reverts
  await qtyInput.fill('5');
  await qtyInput.press('Tab');
  await page.waitForTimeout(200);
  await page.click('.modal-footer button:has-text("Cancel")');
  await page.waitForTimeout(200);
  const afterCancel = await page.evaluate(() => ({ q: state.inventory[0].variants[0].qty, n: state.ledger.length, shown: document.querySelector('tr.v-row .qty-input').value }));
  check('Cancel keeps the old count, restores the input and logs nothing', afterCancel.q === bulbs0 + 25 && afterCancel.n === 1 && afterCancel.shown === String(bulbs0 + 25), JSON.stringify(afterCancel));

  // 2. Receive an order with a note
  await page.click('button:has-text("Receive order")');
  await page.fill('#rcv-note', 'CLC USA order #4821');
  await page.fill('#pni-c1-c1v1', '500');
  await page.fill('#pni-c4-c4v1', '1000');
  await page.click('.modal-footer button:has-text("Add to stock")');
  await page.waitForTimeout(300);
  let two = await last(page, 2);
  check('Receive order logs one entry per item with the order note', two.length === 2 && two.every(x => x.k === 'receive' && x.note === 'CLC USA order #4821') && two.some(x => x.d === 500 && /Warm white/.test(x.n)) && two.some(x => x.d === 1000 && /Socket Wire/.test(x.n)), JSON.stringify(two));

  // 3. Job close-out → install entries with job link; leftovers noted
  await page.click('.nav button:has-text("Projects")');
  await page.click('button:has-text("+ New project")');
  await page.fill('#pn-name', 'Ledger Test');
  await page.fill('#pni-c1-c1v1', '300');
  await page.click('.modal-footer button:has-text("Add project")');
  await page.waitForTimeout(200);
  await page.locator('#proj-list .tbl-wrap', { hasText: 'Ledger Test' }).locator('button:has-text("Reserve")').last().click();
  await page.waitForTimeout(200);
  await page.click('#reserve-form button:has-text("Save reservation")');
  await page.waitForTimeout(300);
  check('reserving does not touch the ledger (stock unchanged)', (await ledger(page)).length === 3);
  await page.click('.nav button:has-text("Confirm install")');
  await page.waitForTimeout(200);
  await page.fill('#conf-c1-c1v1', '280');
  await page.selectOption('#conf-ex-group', { label: 'Timers' });
  await page.fill('#conf-ex-qty', '1');
  await page.click('#confirm-form button:has-text("+ Add")');
  await page.click('button:has-text("Confirm & close job")');
  await page.waitForTimeout(300);
  two = await last(page, 2);
  const bulbLine = two.find(x => /Warm white/.test(x.n)), timerLine = two.find(x => /Timers/.test(x.n));
  check('close-out logs "Used on job" per item, linked to the job, noting unused reserved units', bulbLine && bulbLine.k === 'install' && bulbLine.d === -280 && bulbLine.refName === 'Ledger Test' && /20 reserved but unused units stayed in stock/.test(bulbLine.note) && timerLine && timerLine.d === -1, JSON.stringify(two));
  const pid = await page.evaluate(() => state.installs[0].projectId);

  // 4. Job record edit with stock adjust → jobedit entry
  await page.click('.nav button:has-text("Reports")');
  await page.click('#report-tbody a.inst-link:has-text("Ledger Test")');
  await page.waitForTimeout(200);
  await page.locator('#ie-lines input[type=number]').first().fill('290');
  await page.click('.modal-footer button:has-text("Save changes")');
  await page.waitForTimeout(300);
  e = (await last(page))[0];
  check('editing the job record (adjust stock on) logs the −10 correction against the job', e.k === 'jobedit' && e.d === -10 && e.ref === pid && e.refName === 'Ledger Test', JSON.stringify(e));

  // 5. Reopen → reopen entries
  await page.click('#report-tbody a.inst-link:has-text("Ledger Test")');
  await page.waitForTimeout(200);
  await page.click('.modal-footer button:has-text("Reopen job")');
  await page.waitForTimeout(300);
  two = await last(page, 2);
  check('reopening the job logs the returned quantities (+290 bulbs, +1 timer)', two.every(x => x.k === 'reopen' && x.refName === 'Ledger Test') && two.some(x => x.d === 290) && two.some(x => x.d === 1), JSON.stringify(two));

  // 6. Item form edit, new item with opening stock, delete
  await page.click('.nav button:has-text("Inventory")');
  await page.evaluate(() => openEditGroup(state.inventory.find(g => g.name === 'Timers').id));
  await page.waitForTimeout(200);
  const tq = page.locator('.modal .ve-row').first().locator('input[type=number]').nth(3); // unit cost, bundle qty, bundle cost, STOCK, reorder
  const tBefore = await page.evaluate(() => state.inventory.find(g => g.name === 'Timers').variants[0].qty);
  await tq.fill(String(tBefore + 4));
  await page.click('.modal-footer button:has-text("Save")');
  await page.waitForTimeout(300);
  e = (await last(page))[0];
  check('changing a count in the item form logs "Item edited"', e.k === 'item' && e.d === 4 && /Timers/.test(e.n), JSON.stringify(e));
  await page.evaluate(() => { const before = stockSnap(); state.inventory.push({ id: uid(), name: 'Test Garland', cat: 'decor', unit: 'each', taxPct: null, shippingEst: null, variants: [{ id: uid(), label: null, qty: 12, reserved: 0, reorderAt: 2 }] }); logStockDiff(before, 'new', { note: 'Opening stock' }); save(); render(); });
  e = (await last(page))[0];
  check('a new item with opening stock logs "Item added" (0 → 12)', e.k === 'new' && e.b === 0 && e.a === 12 && e.n === 'Test Garland', JSON.stringify(e));
  await page.locator('tr.i-row', { hasText: 'Test Garland' }).locator('button:has-text("✕")').click();
  await page.waitForTimeout(300);
  e = (await last(page))[0];
  check('deleting an item with stock logs "Item deleted" (12 → 0) and keeps the name', e.k === 'delete' && e.b === 12 && e.a === 0 && e.n === 'Test Garland', JSON.stringify(e));

  // 7. Stock log tab: rows, filters, per-item link, CSV
  const total = (await ledger(page)).length;
  await page.click('#nav-ledger');
  await page.waitForTimeout(200);
  const rows = await page.locator('#ledger-tbody tr').count();
  const first = sq(await page.locator('#ledger-tbody tr').first().innerText());
  check('Stock log tab lists every entry newest first with change, before → after, reason, note and name', rows === total && /Test Garland/.test(first) && /−12/.test(first) && /12 → 0/.test(first) && /Item deleted/.test(first) && /Jason/.test(first), `${rows}/${total}; ${first}`);
  const cards = sq(await page.locator('#ledger-cards').innerText());
  check('cards total units in / out', /Entries \d+/i.test(cards) && /Units in \+/i.test(cards) && /Units out −/i.test(cards), cards);
  await page.screenshot({ path: path.join(OUT, '02-stock-log.png') });
  await page.selectOption('#lg-kind', 'install');
  await page.waitForTimeout(100);
  const instRows = await page.locator('#ledger-tbody tr').count();
  const instTxt = sq(await page.locator('#ledger-tbody').innerText());
  check('reason filter narrows to the job close-out entries, job name is a link', instRows === 2 && /Used on job/.test(instTxt) && (await page.locator('#ledger-tbody a.inst-link').count()) === 0 /* job was reopened → no install record → plain text */, `${instRows}; ${instTxt.slice(0, 120)}`);
  await page.selectOption('#lg-kind', '');
  await page.fill('#lg-q', 'socket');
  await page.waitForTimeout(100);
  check('item search filters', (await page.locator('#ledger-tbody tr').count()) === 1 && /Socket Wire/.test(await page.locator('#ledger-tbody').innerText()));
  await page.fill('#lg-q', '');
  await page.fill('#lg-from', '2030-01-01');
  await page.waitForTimeout(100);
  check('date filter: nothing matches a future date', /Nothing matches/.test(await page.locator('#ledger-tbody').innerText()));
  await page.fill('#lg-from', '');
  await page.click('.nav button:has-text("Inventory")');
  if (!(await page.locator('tr.v-row', { hasText: 'Warm white' }).count())) await page.click('tr.g-row:has-text("C9 Bulbs")');
  await page.locator('tr.v-row', { hasText: 'Warm white' }).locator('button[title="Stock history"]').click();
  await page.waitForTimeout(200);
  const hist = await page.evaluate(() => ({ active: document.querySelector('.section.active').id, q: document.getElementById('lg-q').value, n: document.querySelectorAll('#ledger-tbody tr').length }));
  check('📜 on an inventory row opens the log filtered to that item', hist.active === 'ledger' && hist.q === 'C9 Bulbs — Warm white' && hist.n === 5, JSON.stringify(hist));
  await page.screenshot({ path: path.join(OUT, '03-item-history.png') });
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.click('button:has-text("↓ CSV (what\'s shown)")')]);
  const csvPath = path.join(OUT, dl.suggestedFilename()); await dl.saveAs(csvPath);
  const csv = fs.readFileSync(csvPath, 'utf8');
  check('CSV export of the filtered log', /^rally_stock_log_christmas_/.test(dl.suggestedFilename()) && csv.split('\n').length === 6 && /"When","Item","Unit","Change","Before","After","Reason","Job","Note","By"/.test(csv) && /"Found more — Box behind the shelving"/.test(csv), dl.suggestedFilename());

  // 8. Survives a reload via the cloud; other division untouched
  await page.reload({ waitUntil: 'domcontentloaded' });
  await settled(page);
  const after = await page.evaluate(() => ({ n: state.ledger.length, perm: state.divisions.permanent.ledger.length, who: localStorage.getItem('rally_who') }));
  check('ledger persists (cloud + local), per division, and the name is remembered per device', after.n === total && after.perm === 0 && after.who === 'Jason', JSON.stringify(after));

  // 9. Backup restore logs the differences
  await page.evaluate(() => {
    const d = JSON.parse(JSON.stringify(state));
    d.divisions.christmas.inventory[0].variants[0].qty = 1;
    const file = new File([JSON.stringify(d)], 'rally_backup_test.json', { type: 'application/json' });
    const input = document.querySelector('input[type=file][accept=".json"]');
    const dt = new DataTransfer(); dt.items.add(file); input.files = dt.files; importJSON(input);
  });
  await page.waitForTimeout(500);
  e = (await last(page))[0];
  check('restoring a backup logs each count that differs, naming the file', e.k === 'restore' && e.a === 1 && /Warm white/.test(e.n) && /rally_backup_test\.json/.test(e.note), JSON.stringify(e));

  // 10. Cap
  const capped = await page.evaluate(() => { for (let i = 0; i < 1300; i++) state.ledger.push({ id: 'z' + i, at: new Date().toISOString(), g: 'c1', v: 'c1v1', n: 'x', u: 'bulb', b: 0, a: 1, d: 1, k: 'count', who: '' }); const before = stockSnap(); state.inventory[0].variants[0].qty += 1; logStockDiff(before, 'count', { note: 'cap' }); return { n: state.ledger.length, lastNote: state.ledger[state.ledger.length - 1].note }; });
  check('ledger is capped at 1,200 entries per division, newest kept', capped.n === 1200 && capped.lastNote === 'cap', JSON.stringify(capped));

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('E2E crashed:', e); process.exit(2); });
