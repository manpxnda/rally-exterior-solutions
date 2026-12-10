// New project quick plan (permanent lighting): footage + track colour + counts → materials auto-filled. ~30 s.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const RALLY = 'http://localhost:3111';
const OUT = process.env.OUT || path.join(process.env.HOME, 'Desktop', 'Rally staging screenshots', 'quick-plan');
fs.mkdirSync(OUT, { recursive: true });
const CREDS = { username: 'test', password: 'test' };
const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'permanent-inventory-shape.json'), 'utf8'));
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); };
const sq = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const settled = (p) => p.waitForFunction(() => /Synced|Cloud|Offline|failed/.test(document.getElementById('sync-pill').textContent), null, { timeout: 30000 });
const picker = (p) => p.evaluate(() => { const o = {}; document.querySelectorAll('#pn-items input.step-input').forEach(i => { if (+i.value > 0) o[i.id.replace('pni-', '')] = +i.value; }); return o; });

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ httpCredentials: CREDS, viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
  page.on('dialog', async (d) => { await d.accept('Tester'); });
  await page.goto(RALLY + '/inventory', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await settled(page);
  await page.click('.div-btn:has-text("Permanent")');
  await page.waitForTimeout(200);
  // Use the live inventory's shape (same groups / variants / colours as rallyexteriorsolutions.com, stock set to 50 each)
  await page.evaluate((inv) => { state.divisions.permanent.inventory = inv; save(); render(); }, FIXTURE);
  await page.click('.nav button:has-text("Projects")');
  await page.click('button:has-text("+ New project")');
  await page.waitForTimeout(200);

  check('New project (permanent) shows the Quick plan panel', (await page.locator('#qp').count()) === 1);
  const trackOpts = await page.locator('#qp-track option').allInnerTexts();
  const colours = await page.locator('#qp-color option').allInnerTexts();
  check('track defaults to Pebble Track Channel; colours come from its variants', (await page.inputValue('#qp-track')) === 'g2' && /Pebble Track Channel/.test(trackOpts.join(',')) && /Aluminum Track/.test(trackOpts.join(',')) && colours.join(',') === 'White,Black,Sand,Brown,Light Brown,Gray', colours.join(','));
  check('nothing is planned until footage is entered', Object.keys(await picker(page)).length === 0 && /Enter the estimated footage/.test(await page.locator('#qp-sum').innerText()));

  // Jason's example: 272 ft, dark brown track, 2 power supplies, 1 controller
  await page.fill('#pn-name', 'Quick Test');
  await page.selectOption('#qp-color', 'Brown');
  await page.fill('#qp-ps', '2');
  await page.fill('#qp-ctrl', '1');
  await page.fill('#pn-footage', '272');
  await page.waitForTimeout(150);
  const sum = sq(await page.locator('#qp-sum').innerText());
  check('summary: 272 ft + 5% = 286 ft → 96 track, 286 covers, lights totalling 286 ft', /272 ft \+ 5% = 286 ft/.test(sum) && /96 track \(3 ft each\)/.test(sum) && /286 covers/.test(sum) && /lights totalling 286 ft/.test(sum) && !/Not in inventory/.test(sum), sum);
  const plan = await picker(page);
  const want = { 'g2-x303': 96, 'g3-x308': 286, 'g7-g7v1': 10, 'g7-g7v2': 2, 'g7-g7v3': 2, 'g7-g7v4': 2, 'g7-g7v5': 2, 'g10-x315': 1, 'g10-x318': 1, 'g10-x321': 1, 'g10-x324': 1, 'g13-x326': 1, 'g13-x332': 1, 'g15-g15v1': 1, 'g11-g11v1': 2, 'g12-g12v1': 1, 'x422-x421': 1 };
  const diff = Object.keys({ ...want, ...plan }).filter(k => want[k] !== plan[k]).map(k => `${k}: want ${want[k]} got ${plan[k]}`);
  check('picker filled: Brown track 96 + Brown covers 286; pebbles 10×25, 2×10, 2×5, 2×2, 2×1 (=286 ft); black wire 10/5/2/1; black power tee + mini tee; booster; 2 PS; 1 WEC Mini; 1 waterproof box — nothing else', diff.length === 0, diff.join('; '));
  await page.screenshot({ path: path.join(OUT, '01-quick-plan.png') });

  // Hand edit survives → save
  await page.fill('#pni-g7-g7v1', '9');
  await page.fill('#pni-g7-g7v2', '4');
  await page.click('.modal-footer button:has-text("Add project")');
  await page.waitForTimeout(300);
  const saved = await page.evaluate(() => { const p = state.projects.find(p => p.name === 'Quick Test'); const q = id => (p.neededItems.find(i => i.variantId === id) || {}).qty; return { n: p.neededItems.length, ft: p.footage, p25: q('g7v1'), p10: q('g7v2'), track: q('x303'), covers: q('x308'), ps: q('g11v1') }; });
  check('saved project keeps the hand edits (9×25, 4×10) and the rest of the plan', saved.n === 17 && saved.ft === 272 && saved.p25 === 9 && saved.p10 === 4 && saved.track === 96 && saved.covers === 286 && saved.ps === 2, JSON.stringify(saved));
  const card = sq(await page.locator('#proj-list .tbl-wrap', { hasText: 'Quick Test' }).innerText());
  check('project card lists the plan', /Quick Test/.test(card) && /272 ft/.test(card) && /Pebble Track Channel/.test(card));

  // Aluminum track (covers included, 4 ft pieces), light colour → white wire, overage 0
  await page.click('button:has-text("+ New project")');
  await page.fill('#pn-name', 'Alu Test');
  await page.selectOption('#qp-track', 'x360');
  await page.waitForTimeout(100);
  const aluColours = await page.locator('#qp-color option').allInnerTexts();
  await page.selectOption('#qp-color', 'Grey Beige');
  await page.fill('#qp-over', '0');
  await page.fill('#pn-footage', '242');
  await page.waitForTimeout(150);
  const sum2 = sq(await page.locator('#qp-sum').innerText());
  const plan2 = await picker(page);
  check('Aluminum Track & Covers: colours switch, 242 ft + 0% → 61 pieces (4 ft), no separate covers, lights 242 ft', aluColours.join(',') === 'White,Black,Grey Beige' && /242 ft \+ 0% = 242 ft/.test(sum2) && /61 track \(4 ft each\)/.test(sum2) && plan2['x360-x442'] === 61 && !Object.keys(plan2).some(k => k.startsWith('g3-')) && /lights totalling 242 ft/.test(sum2), sum2 + ' ' + JSON.stringify(plan2));
  check('Grey Beige is not treated as dark → white wire and tees', plan2['g10-x314'] === 1 && plan2['g13-g13v1'] === 1 && !plan2['g10-x315'], JSON.stringify(plan2));
  await page.click('.modal-footer button:has-text("Cancel")');

  // Pearls as the light type; a colour with no matching covers is reported, not silently skipped
  await page.click('button:has-text("+ New project")');
  await page.selectOption('#qp-lights', 'g8');
  await page.fill('#pn-footage', '100');
  await page.waitForTimeout(150);
  const plan3 = await picker(page);
  const pearlFt = 25 * (plan3['g8-g8v1'] || 0) + 10 * (plan3['g8-g8v2'] || 0) + 5 * (plan3['g8-g8v3'] || 0) + 2 * (plan3['g8-g8v4'] || 0) + 1 * (plan3['g8-g8v5'] || 0);
  check('switching Lights to Pearls plans pearls instead of pebbles (105 ft exactly)', pearlFt === 105 && !Object.keys(plan3).some(k => k.startsWith('g7-')), JSON.stringify(plan3));
  await page.evaluate(() => { state.inventory.find(g => g.id === 'g3').variants = state.inventory.find(g => g.id === 'g3').variants.filter(v => v.label !== 'Gray'); });
  await page.selectOption('#qp-color', 'Gray');
  await page.waitForTimeout(150);
  check('a colour missing from Track Covers is called out instead of silently dropped', /Not in inventory, add by hand: covers in Gray/.test(await page.locator('#qp-sum').innerText()));
  await page.click('.modal-footer button:has-text("Cancel")');

  // Christmas division: no quick plan
  await page.click('.div-btn:has-text("Christmas")');
  await page.waitForTimeout(200);
  await page.click('.nav button:has-text("Projects")');
  await page.click('button:has-text("+ New project")');
  check('Christmas New project has no quick plan panel', (await page.locator('#qp').count()) === 0);

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('E2E crashed:', e); process.exit(2); });
