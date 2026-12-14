// Quiet mode: cleaning pages stay live, but no lighting/hub/city page links to or mentions them,
// and the generic lead form only lists cleaning services inside a cleaning journey. ~60 s.
// Run against a local `next start -p 3111` (see tests/site/README.md).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3111';
const OUT = process.env.OUT || path.join(process.env.HOME, 'Desktop', 'Rally staging screenshots', 'quiet-cleaning');
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); };
const sq = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const CLEAN = ['pressure-washing', 'house-washing', 'roof-washing', 'gutter-cleaning', 'concrete-cleaning', 'concrete-paver-sealing', 'commercial-cleaning', 'house-washing-cost', 'roof-cleaning-cost', 'pressure-washing-cost', 'pressure-washing-vs-soft-washing', 'gutter-cleaning-cost', 'concrete-cleaning-sealing-cost'];
const TERMS = /pressure[- ]?wash|power[- ]?wash|soft[- ]?wash|house[- ]?wash|roof[- ]?wash|gutter|concrete|paver|algae|mildew|\bcleaning\b/i;
const isCleanHref = (h) => CLEAN.some((c) => (h || '').includes('/' + c));
const cleanLinks = (p, scope = 'body') => p.$$eval(scope + ' a[href]', (as) => as.map((a) => a.getAttribute('href')))
  .then((hs) => hs.filter(isCleanHref));
const jsonld = (p) => p.$$eval('script[type="application/ld+json"]', (ss) => ss.map((s) => JSON.parse(s.textContent)));
const offers = (nodes) => { const out = []; const walk = (n) => { if (Array.isArray(n)) return n.forEach(walk); if (n && typeof n === 'object') { if (n.makesOffer) n.makesOffer.forEach((o) => out.push(o.itemOffered?.name)); Object.values(n).forEach(walk); } }; walk(nodes); return out; };
const options = (p, sel = 'select[name="service"]') => p.$$eval(sel + ' option', (os) => os.map((o) => o.value).filter(Boolean));
const selected = (p, sel = 'select[name="service"]') => p.$eval(sel, (s) => s.value);
const meta = (p, name) => p.$eval(`meta[name="${name}"], meta[property="${name}"]`, (m) => m.getAttribute('content')).catch(() => '');
const mainText = (p) => p.locator('main').innerText().then(sq);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
  const go = async (p) => { const r = await page.goto(BASE + p, { waitUntil: 'networkidle' }); return r.status(); };

  // ---- sitewide chrome (homepage) ----
  await go('/');
  const navLabels = await page.$$eval('header nav a', (as) => as.map((a) => a.textContent.trim()));
  check('header nav is lighting-only (no "Other Services" dropdown)', navLabels.join('|') === 'Permanent Lighting|Christmas Lighting|Landscape Lighting|Gallery|Why Rally' && !/Other Services/i.test(await page.locator('header').innerText()), navLabels.join('|'));
  const headerClean = await cleanLinks(page, 'header'); const footerClean = await cleanLinks(page, 'footer');
  check('no cleaning links in header or footer', headerClean.length === 0 && footerClean.length === 0, [...headerClean, ...footerClean].join(','));
  const footerText = sq(await page.locator('footer').innerText());
  check('footer has no "Other Exterior Services" column; legal DBA line kept', !/Other Exterior Services/.test(footerText) && /Rally Lawn Care Services LLC/.test(footerText));
  const ld = await jsonld(page);
  const off = offers(ld);
  check('LocalBusiness schema offers only the 3 lighting services', off.length === 3 && off.every((n) => /Lighting/.test(n)), off.join(','));
  check('schema + meta description no longer say "cleaning services also available"', !/cleaning/i.test(JSON.stringify(ld)) && !/cleaning/i.test(await meta(page, 'description')) && !/cleaning/i.test(await meta(page, 'og:description')));
  check('meta keywords are lighting-only', !TERMS.test(await meta(page, 'keywords')), await meta(page, 'keywords'));
  check('homepage body has no cleaning links', (await cleanLinks(page)).length === 0);
  await page.hover('header nav a:has-text("Gallery")');
  await page.screenshot({ path: path.join(OUT, '01-home-nav.png') });
  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.locator('footer').screenshot({ path: path.join(OUT, '02-footer.png') });

  // mobile menu
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mp = await mctx.newPage();
  await mp.goto(BASE + '/', { waitUntil: 'networkidle' });
  await mp.locator('header button[aria-expanded], header button[aria-label*="enu"]').first().click();
  await mp.waitForTimeout(400);
  const mobileClean = await cleanLinks(mp, 'header');
  const mobileText = sq(await mp.locator('header').innerText());
  check('mobile menu has no cleaning links or "Other Services" group', mobileClean.length === 0 && !/Other Services|Washing/i.test(mobileText) && /Christmas Lighting/.test(mobileText), mobileText.slice(0, 160));
  await mp.screenshot({ path: path.join(OUT, '03-mobile-menu.png') });
  await mctx.close();

  // ---- hubs ----
  await go('/services');
  const svcCards = await page.$$eval('main a[href^="/services/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  check('/services lists only the 3 lighting services', svcCards.length === 3 && svcCards.every((h) => /lighting/.test(h)) && !/cleaning/i.test(await page.title()) && !/cleaning/i.test(await mainText(page)), svcCards.join(','));
  await page.screenshot({ path: path.join(OUT, '04-services-hub.png'), fullPage: true });
  await go('/guides');
  const guideCards = await page.$$eval('main a[href^="/guides/"]', (as) => as.map((a) => a.getAttribute('href')));
  check('/guides lists only the 2 lighting guides', guideCards.length === 2 && guideCards.every((h) => !isCleanHref(h)) && /Exterior Lighting Guides/.test(await page.title()), guideCards.join(',') + ' | ' + (await page.title()));
  await go('/locations');
  const locClean = await cleanLinks(page);
  const pills = await page.$$eval('main a[href^="/services/"]', (as) => [...new Set(as.map((a) => a.textContent.trim()))]);
  check('/locations: lighting H1, popular-services pills are lighting-only, no cleaning links', locClean.length === 0 && pills.join('|') === 'Christmas Lights|Permanent Lighting' && /Exterior lighting across/.test(await page.locator('h1').innerText()) && !/wash/i.test(await meta(page, 'description')), pills.join('|'));
  await go('/gallery');
  const tabs = await page.$$eval('[role="tab"]', (ts) => ts.map((t) => t.textContent.trim()));
  check('/gallery tabs have no "Exterior Cleaning"', tabs.join('|') === 'All Lighting|Permanent|Christmas|Landscape' && !/cleaning/i.test(await meta(page, 'description')), tabs.join('|'));
  await go('/reviews');
  const revLd = await jsonld(page);
  const nReviews = JSON.stringify(revLd).match(/"@type":"Review"/g)?.length || 0;
  check('/reviews: no cleaning section, no cleaning links, Review schema = 4 lighting reviews', !/Exterior cleaning reviews/i.test(await mainText(page)) && (await cleanLinks(page)).length === 0 && nReviews === 4 && !/power washing/i.test(JSON.stringify(revLd)), String(nReviews));
  await page.screenshot({ path: path.join(OUT, '05-reviews.png'), fullPage: true });

  // ---- city page ----
  await go('/locations/wheeling-wv');
  const cityTitle = await page.title(); const cityH1 = sq(await page.locator('h1').innerText()); const cityMain = await mainText(page);
  const cityLd = await jsonld(page); const cityOffers = offers(cityLd);
  check('city page title/H1 are lighting-only', /Wheeling, WV Exterior Lighting — Permanent & Christmas Lights/.test(cityTitle) && cityH1 === 'Exterior Lighting in Wheeling, WV', cityTitle);
  check('city page body has no cleaning terms or links', !TERMS.test(cityMain.replace(/No pressure/gi, '')) && (await cleanLinks(page)).length === 0, (cityMain.match(TERMS) || [''])[0]);
  const cityCards = await page.$$eval('main a[href^="/services/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  check('city page service grid = 3 lighting cards; lighting showcase replaces the cleaning sliders', cityCards.length === 3 && (await page.locator('#showcase figure').count()) === 3 && (await page.locator('main img[src*="featured-house"], main img[src*="roof-washing"]').count()) === 0, cityCards.join(','));
  check('city page FAQ is the lighting set; CTA is lighting', !/pressure washing damage/i.test(cityMain) && /Ready to see your Wheeling home after dark\?/.test(cityMain) && /Can you see permanent lights during the day/i.test(cityMain));
  check('city schema offers 3 lighting services; meta keywords/description lighting-only', cityOffers.length === 6 && cityOffers.every((n) => /Lighting/.test(n)) && !TERMS.test(await meta(page, 'keywords')) && !TERMS.test(await meta(page, 'description')), cityOffers.join(','));
  await page.screenshot({ path: path.join(OUT, '06-city-wheeling.png'), fullPage: true });

  // ---- lighting service page + lighting city combo ----
  await go('/services/permanent-lighting');
  const related = await page.$$eval('main h2:has-text("Other ways Rally can help") ~ div a[href^="/services/"], main section:has(h2:has-text("Other ways Rally can help")) a[href^="/services/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  check('permanent-lighting "Other ways Rally can help" = Christmas + Landscape only', related.join('|') === '/services/holiday-lighting|/services/landscape-lighting' && (await cleanLinks(page)).length === 0, related.join('|'));
  check('permanent-lighting compact form lists lighting services only', (await options(page)).join('|') === 'permanent-lighting|holiday-lighting|landscape-lighting|multiple|not-sure', (await options(page)).join('|'));
  await page.locator('main h2:has-text("Other ways Rally can help")').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, '07-permanent-lighting-related.png') });
  await go('/services/permanent-lighting/wheeling-wv');
  const comboMain = await mainText(page);
  check('lighting×city page uses the lighting city copy (no soft-wash language)', !TERMS.test(comboMain.replace(/No pressure/gi, '')) && /after dark|Christmas/.test(comboMain) && !/wash/i.test(await meta(page, 'og:description')), (comboMain.match(TERMS) || [''])[0]);

  // ---- cleaning pages still live, still sell cleaning ----
  const st = await go('/services/pressure-washing/wheeling-wv');
  const cleanCombo = await mainText(page);
  check('cleaning×city page still live with its original cleaning copy', st === 200 && /soft-wash|pressure/i.test(cleanCombo) && /humidity is hard on them/.test(cleanCombo), String(st));
  check('cleaning×city form keeps cleaning options and preselects the service', (await options(page)).includes('house-washing') && (await selected(page)) === 'pressure-washing');
  const st2 = await go('/services/house-washing');
  const hwRelated = await page.$$eval('main section:has(h2:has-text("Other ways Rally can help")) a[href^="/services/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  check('house-washing page live; related cards are cleaning; its form includes all services; CTA is cleaning', st2 === 200 && hwRelated.length === 3 && hwRelated.every(isCleanHref) && (await options(page)).length === 12 && (await options(page)).includes('permanent-lighting') && /Ready for house washing done right\?/.test(await mainText(page)), hwRelated.join(',') + ' | ' + (await options(page)).length + ' options');
  await page.screenshot({ path: path.join(OUT, '08-house-washing-still-live.png'), fullPage: true });
  await go('/guides/house-washing-cost');
  check('cleaning guide live, keeps the cleaning CTA headline', /Ready for a brighter, cleaner property\?/.test(await mainText(page)));
  await go('/guides/permanent-lighting-cost');
  check('lighting guide gets the lighting CTA headline', /Ready to see your home after dark\?/.test(await mainText(page)) && !/cleaner property/.test(await mainText(page)));

  // ---- forms ----
  await go('/contact');
  check('/contact generic form: lighting services only, no washing line', (await options(page)).join('|') === 'permanent-lighting|holiday-lighting|landscape-lighting|multiple|not-sure' && !/pressure washing/i.test(await mainText(page)), (await options(page)).join('|'));
  await page.screenshot({ path: path.join(OUT, '09-contact.png'), fullPage: true });
  await go('/contact?service=house-washing');
  check('/contact?service=house-washing: cleaning options appear and House Washing is preselected', (await options(page)).includes('house-washing') && (await selected(page)) === 'house-washing');
  await go('/contact?service=permanent-lighting');
  check('/contact?service=permanent-lighting: lighting-only, preselected', !(await options(page)).includes('house-washing') && (await selected(page)) === 'permanent-lighting');
  await go('/lp/permanent-lighting');
  check('/lp/permanent-lighting form: lighting only', !(await options(page)).includes('house-washing') && (await selected(page)) === 'permanent-lighting');
  await go('/lp/house-washing');
  check('/lp/house-washing form: cleaning options kept, preselected', (await options(page)).includes('house-washing') && (await selected(page)) === 'house-washing');

  // ---- about / legal / 404 / llms / sitemap / redirects ----
  await go('/about');
  const aboutMain = await mainText(page);
  const aboutImg = await page.locator('main img[src*="permanent-warm-white"]').count();
  check('/about: no cleaning mention; lighting photo; lighting CTA', !/cleaning|driveway/i.test(aboutMain) && aboutImg >= 1 && /Ready to see your home after dark\?/.test(aboutMain) && !/an exterior company they can/.test(aboutMain), JSON.stringify({ img: aboutImg, cleaning: (aboutMain.match(/cleaning|driveway/i) || [''])[0], cta: /after dark\?/.test(aboutMain) }));
  await page.screenshot({ path: path.join(OUT, '10-about.png'), fullPage: true });
  await go('/privacy'); const priv = await mainText(page);
  await go('/terms'); const terms = await mainText(page);
  check('/privacy + /terms: no "cleaning", legal name kept', !/cleaning/i.test(priv) && !/cleaning/i.test(terms) && /Rally Lawn Care Services LLC/.test(priv) && /Rally Lawn Care Services LLC/.test(terms));
  const st404 = await go('/this-page-does-not-exist');
  check('404 page copy is lighting and it links only to lighting pages', st404 === 404 && /light up your home after dark/.test(await mainText(page)) && !/clean up/.test(await mainText(page)) && (await cleanLinks(page)).length === 0 && !/Washing|Cleaning/.test(await mainText(page)), (await cleanLinks(page)).join(','));
  const llms = await (await page.request.get(BASE + '/llms.txt')).text();
  check('llms.txt is lighting-only', !/wash|cleaning|gutter|concrete/i.test(llms) && /Permanent Exterior Lighting/.test(llms));
  const sm = await (await page.request.get(BASE + '/sitemap.xml')).text();
  const smClean = CLEAN.filter((c) => sm.includes('/' + c)).length;
  check('sitemap still lists every cleaning URL (pages stay indexable)', (sm.match(/<loc>/g) || []).length >= 109 && smClean === CLEAN.length, `${smClean}/${CLEAN.length}`);
  const red = await page.request.get(BASE + '/house-washing', { maxRedirects: 0 }).catch((e) => null);
  check('old /house-washing redirect still points at the cleaning page', !!red && [301, 308].includes(red.status()) && /\/services\/house-washing$/.test(red.headers()['location'] || ''), red ? `${red.status()} ${red.headers()['location']}` : 'no response');

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('E2E crashed:', e); process.exit(2); });
