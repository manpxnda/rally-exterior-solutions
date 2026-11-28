// Reports → export one job or a ticked group as CSV / printable report. ~30 s.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const RALLY = 'http://localhost:3111';
const OUT = process.env.OUT || path.join(process.env.HOME, 'Desktop', 'Rally staging screenshots', 'report-export');
fs.mkdirSync(OUT, { recursive: true });
const CREDS = { username: 'test', password: 'test' };
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); };
const sq = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const settled = (p) => p.waitForFunction(() => /Synced|Cloud|Offline|failed/.test(document.getElementById('sync-pill').textContent), null, { timeout: 30000 });
const grab = async (page, trigger) => {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), trigger()]);
  const file = path.join(OUT, dl.suggestedFilename());
  await dl.saveAs(file);
  return { name: dl.suggestedFilename(), text: fs.readFileSync(file, 'utf8') };
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ httpCredentials: CREDS, viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
  page.on('dialog', async (d) => { await d.accept(); });
  await page.goto(RALLY + '/inventory', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await settled(page);
  await page.click('.div-btn:has-text("Christmas Lighting")');
  await page.waitForTimeout(300);

  // Seed three closed jobs: two with recorded lines, one legacy (no lines)
  await page.evaluate(() => {
    const mk = (id, name, addr, date, items) => ({ id, name, address: addr, date, footage: 0, notes: '', status: 'installed', items, neededItems: [] });
    state.projects.push(
      mk('r1', 'Flanigan, Melissa', '9 Oak St', '2026-10-13', [{ groupId: 'c1', variantId: 'c1v1', qty: 500 }, { groupId: 'c4', variantId: 'c4v1', qty: 300 }]),
      mk('r2', 'Doyle', '14 Ridge Rd', '2026-10-20', [{ groupId: 'c1', variantId: 'c1v1', qty: 200 }]),
      mk('r3', 'Legacy Job', '1 Old Rd', '2026-10-01', [{ groupId: 'c1', variantId: 'c1v1', qty: 120 }]),
    );
    state.installs.push(
      { projectId: 'r1', date: '2026-10-13', notes: 'Two crews', footage: 498, totalCost: 378, costPerFoot: 378 / 498, lines: [{ groupId: 'c1', variantId: 'c1v1', qty: 480, cost: 0.6, reserved: 500 }, { groupId: 'c4', variantId: 'c4v1', qty: 300, cost: 0.3, reserved: 300 }, { groupId: 'c7', variantId: 'c7v1', qty: 2, cost: 0, extra: true }] },
      { projectId: 'r2', date: '2026-10-20', notes: '', footage: 100, totalCost: 120, costPerFoot: 1.2, lines: [{ groupId: 'c1', variantId: 'c1v1', qty: 200, cost: 0.6, reserved: 200 }] },
      { projectId: 'r3', date: '2026-10-01', notes: '', footage: 100, totalCost: 60, costPerFoot: 0.6 },
    );
    save(); render();
  });
  await page.click('.nav button:has-text("Reports")');
  await page.waitForTimeout(200);

  // Table affordances
  const chk = await page.locator('#report-tbody .rep-chk').count();
  check('every completed job has a tick box', chk === 3, String(chk));
  const rowBtns = await page.locator('#report-tbody tr', { hasText: 'Doyle' }).locator('.rep-actions button').allInnerTexts();
  check('each row has its own ↓ (CSV) and 🖨 (print) buttons', rowBtns.join(',') === '↓,🖨', rowBtns.join(','));
  check('group buttons are disabled until something is ticked', (await page.isDisabled('#rep-csv-btn')) && (await page.isDisabled('#rep-print-btn')));
  await page.screenshot({ path: path.join(OUT, '01-reports-table.png') });

  // Single-job CSV from the row
  const one = await grab(page, () => page.locator('#report-tbody tr', { hasText: 'Flanigan' }).locator('.rep-actions button').first().click());
  check('row ↓ downloads a CSV named after the job', /^rally_job_Flanigan_Melissa_\d{4}-\d{2}-\d{2}\.csv$/.test(one.name), one.name);
  check('single-job CSV has the job header, each product line and a lines total', /"JOB","Flanigan, Melissa"/.test(one.text) && /"Address","9 Oak St"/.test(one.text) && /"Footage \(ft\)","498"/.test(one.text) && /"Material cost","378.00"/.test(one.text) && /"C9 Bulbs","C9 Bulbs","Warm white","bulb","480","500","0.6000","288.00",""/.test(one.text) && /"Socket Wire",.*"300","300","0.3000","90.00",""/.test(one.text) && /"Surge Protectors","","each","2","","0.0000","0.00","yes"/.test(one.text) && /"Lines total","378.00"/.test(one.text), one.text.slice(0, 400));
  check('single-job CSV has no summary block', !/SUMMARY/.test(one.text));

  // Tick two → group export
  await page.locator('#report-tbody .rep-chk[data-pid="r1"]').check();
  await page.locator('#report-tbody .rep-chk[data-pid="r2"]').check();
  const bar = sq(await page.locator('#rep-sel-count').innerText());
  check('bar counts the ticked jobs and enables the group buttons', bar === '2 of 3 jobs selected' && !(await page.isDisabled('#rep-csv-btn')) && !(await page.isDisabled('#rep-print-btn')), bar);
  const grp = await grab(page, () => page.click('#rep-csv-btn'));
  check('group CSV is named by count', /^rally_jobs_2_\d{4}-\d{2}-\d{2}\.csv$/.test(grp.name), grp.name);
  const summaryOk = /"SUMMARY","Project","Address","Install date","Footage \(ft\)","Material cost","Cost \/ ft","Notes"/.test(grp.text) && /"","Flanigan, Melissa","9 Oak St","2026-10-13","498","378.00","0.76","Two crews"/.test(grp.text) && /"","Doyle","14 Ridge Rd","2026-10-20","100","120.00","1.20",""/.test(grp.text) && /"","TOTAL","","","598","498.00","0.83",""/.test(grp.text);
  check('group CSV opens with a summary table + TOTAL row (598 ft, $498.00, $0.83/ft)', summaryOk, grp.text.split('\n').slice(0, 8).join(' | '));
  check('group CSV then has one JOB section per ticked job, in table order, and none for the unticked one', (grp.text.match(/"JOB",/g) || []).length === 2 && grp.text.indexOf('"JOB","Flanigan') < grp.text.indexOf('"JOB","Doyle"') && !/Legacy Job/.test(grp.text));

  // Print selected → preview with summary page + one page per job
  await page.click('#rep-print-btn');
  await page.waitForTimeout(200);
  const pages = await page.locator('.modal .js-preview .js-page').count();
  const prev = sq(await page.locator('.modal').innerText());
  check('Print selected previews a summary page then one report page per job', pages === 3 && /Job reports — 2 jobs/.test(prev) && /2 jobs/.test(prev) && /Total material \$498\.00/i.test(prev) && /Flanigan, Melissa/.test(prev) && /Doyle/.test(prev) && /added at close-out/.test(prev) && /Material total \$378\.00/i.test(prev) && /Tax and shipping are not included/.test(prev), `${pages} pages; ${prev.slice(0, 200)}`);
  await page.screenshot({ path: path.join(OUT, '02-print-preview.png') });
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.body.classList.add('printing-sheet'));
  const printVis = await page.evaluate(() => ({ app: getComputedStyle(document.querySelector('.container')).display, sheet: getComputedStyle(document.getElementById('job-sheet')).display, pages: document.querySelectorAll('#job-sheet .js-page').length }));
  check('print media shows only the report pages', printVis.app === 'none' && printVis.sheet === 'block' && printVis.pages === 3, JSON.stringify(printVis));
  await page.evaluate(() => document.body.classList.remove('printing-sheet'));
  await page.emulateMedia({ media: 'screen' });
  const fromPreview = await grab(page, () => page.click('.modal-footer button:has-text("↓ CSV")'));
  check('preview footer ↓ CSV exports the same group', /^rally_jobs_2_/.test(fromPreview.name) && (fromPreview.text.match(/"JOB",/g) || []).length === 2, fromPreview.name);
  await page.click('.modal-footer button:has-text("Close")');

  // Row 🖨 → single page, no summary
  await page.locator('#report-tbody tr', { hasText: 'Legacy Job' }).locator('.rep-actions button').nth(1).click();
  await page.waitForTimeout(200);
  const single = sq(await page.locator('.modal').innerText());
  const singlePages = await page.locator('.modal .js-preview .js-page').count();
  check('row 🖨 previews just that job; legacy job is flagged and shows reserved quantities', singlePages === 1 && /Job report — Legacy Job/.test(single) && /Closed before per-item usage was recorded/.test(single) && /120 bulbs/.test(single), `${singlePages}; ${single.slice(0, 160)}`);
  await page.screenshot({ path: path.join(OUT, '03-single-report.png') });
  await page.click('.modal-footer button:has-text("Close")');
  const legacyCsv = await grab(page, () => page.locator('#report-tbody tr', { hasText: 'Legacy Job' }).locator('.rep-actions button').first().click());
  check('legacy CSV carries the "closed before usage was recorded" note', /"Note","Closed before per-item usage was recorded/.test(legacyCsv.text) && /"120","120"/.test(legacyCsv.text));

  // Detail modal gets the same two buttons
  await page.click('#report-tbody a.inst-link:has-text("Doyle")');
  await page.waitForTimeout(200);
  const detailBtns = await page.locator('.modal .modal-footer button').allInnerTexts();
  check('job detail modal has ↓ CSV and 🖨 Print buttons', detailBtns.includes('↓ CSV') && detailBtns.includes('🖨 Print'), detailBtns.join(','));
  const fromDetail = await grab(page, () => page.click('.modal-footer button:has-text("↓ CSV")'));
  check('detail ↓ CSV exports that one job', /^rally_job_Doyle_/.test(fromDetail.name) && /"JOB","Doyle"/.test(fromDetail.text), fromDetail.name);
  await page.click('.modal-footer button:has-text("Cancel")');

  // Select all / clear, survives re-render, cleared on division switch
  await page.check('#rep-chk-all');
  const allN = await page.evaluate(() => reportSel.size);
  await page.evaluate(() => render());
  const stillChecked = await page.locator('#report-tbody .rep-chk:checked').count();
  check('header tick selects every job and the selection survives a re-render', allN === 3 && stillChecked === 3, `${allN}/${stillChecked}`);
  await page.click('button:has-text("Clear")');
  check('Clear empties the selection and disables the group buttons', (await page.locator('#report-tbody .rep-chk:checked').count()) === 0 && (await page.isDisabled('#rep-csv-btn')));
  await page.locator('#report-tbody .rep-chk[data-pid="r1"]').check();
  await page.click('.div-btn:has-text("Permanent")');
  await page.waitForTimeout(300);
  const afterSwitch = await page.evaluate(() => reportSel.size);
  check('switching division clears the selection', afterSwitch === 0, String(afterSwitch));

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('E2E crashed:', e); process.exit(2); });
