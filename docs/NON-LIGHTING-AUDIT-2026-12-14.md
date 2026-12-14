# Non-lighting audit — rallyexteriorsolutions.com (2026-12-14)

**Question asked:** find every link and page on the live site that ties Rally to services other than lighting — anything that makes Rally look like something other than a professional, full-time lighting company.

**Method:** crawled the live site (109 sitemap URLs + the 10 `/lp/*` ad landing pages + `/mockup` + `/review-card` = 121 live pages, plus two 404s), and scanned every page's title, meta description/keywords, Open Graph tags, H1–H3, body text, links, image alt text and JSON-LD. Each finding is cross-referenced to the source file that produces it. Screenshots: `~/Desktop/Rally staging screenshots/non-lighting-audit/` (01 nav dropdown, 02 footer, 03 services hub, 04 city page, 05 about, 06 gallery cleaning tab, 07 reviews, 08 permanent-lighting related cards, 09 guides hub, 10 contact).

**Nothing was changed.** The current positioning playbook (`docs/LIGHTING-POSITIONING-PLAYBOOK.md` §6 and §8) still says to keep the washing pages, their sitemap entries, the "Other Services" nav and the footer links. Acting on this audit means changing those rules.

---

## 1. Headline numbers

| What | Count |
|---|---|
| Live pages crawled | 121 (109 indexable, 12 noindex) |
| Pages dedicated to a non-lighting service | 33 (27 indexed + 6 noindex ad pages) |
| City pages whose title/H1 is "Exterior Cleaning & Lighting in …" | 51 of 51 |
| Lighting pages that carry cleaning copy in the body | 20 (3 service pages + 14 lighting×city pages + about, contact, gallery) |
| Pages with the "Other Services" cleaning dropdown + footer column | every page (121) |
| Pages showing "Rally Lawn Care Services LLC" | every page (footer ×2 + JSON-LD), plus every form (SMS consent) |
| Pages whose JSON-LD offers 6 cleaning services | every page (LocalBusiness in layout) + 51 city pages (second copy) |
| Published reviews that are about cleaning | 11 of 15 |
| Gallery before/after pairs that are cleaning | 12 of 12 (+3 "featured" pairs reused on every city page) |
| Guides about cleaning | 6 of 8 |
| Sitemap URLs about cleaning | 27 of 109 |

---

## 2. Sitewide elements (on every page)

| # | What a visitor or Google sees | Where it comes from |
|---|---|---|
| S1 | Header nav item **Other Services ▾** → dropdown headed **"EXTERIOR CLEANING & MORE"** with Pressure & Power Washing · House Washing · Roof Washing · Gutter Cleaning & Brightening · Concrete Cleaning · Concrete & Paver Sealing · Commercial Exterior Cleaning · All services. Same group in the mobile menu. | `src/lib/nav.ts` (`mainNav` muted entry built from `cleaningServices`), `src/components/layout/Header.tsx` line 86 |
| S2 | Footer column **"Other Exterior Services"** with the same 7 links | `nav.ts` (`footerNav.otherServices`), `Footer.tsx` lines 113–126 |
| S3 | Footer legal lines: "© 2026 **Rally Lawn Care Services LLC**, doing business as Rally Exterior Solutions" and "Rally Exterior Solutions is a trade name (DBA) of **Rally Lawn Care Services LLC**." | `src/lib/site.ts` `legalName`, `Footer.tsx` lines 161–166 |
| S4 | JSON-LD `LocalBusiness`: `legalName: "Rally Lawn Care Services LLC"`, description ending "**Exterior cleaning services also available.**", and `makesOffer` listing all 9 services (6 cleaning) | `src/lib/schema.ts` `localBusinessSchema()`, injected on every page by `src/app/layout.tsx` line 100 |
| S5 | `<meta name="keywords">` includes house washing, roof washing, soft washing, concrete cleaning, paver sealing, commercial exterior cleaning | `src/app/layout.tsx` lines 39–53 |
| S6 | Site description (meta description, OG/Twitter description, web manifest, schema): "…4.9★ from local homeowners. **Exterior cleaning services also available.**" | `src/lib/site.ts` `description`; used on `/`, `/about`, `/review-card`, `manifest.ts`, OG tags |
| S7 | SMS consent text under every lead form: "…from **Rally Lawn Care Services LLC** (DBA Rally Exterior Solutions)…" (twice). Shows on `/design-consultation`, `/christmas-quote`, `/contact`, `/mockup`, all 3 lighting service pages, all 14 lighting×city pages, all `/lp/*`. | `src/lib/consent.ts` lines 10–16. **Must match the A2P 10DLC carrier registration** — cannot change without re-registering. |
| S8 | CTA banner default headline **"Ready for a brighter, cleaner property?"** | `src/components/sections/CTASection.tsx` line 9 — rendered on 65 pages: all 51 city pages ("…in {city}?"), `/about`, `/gallery`, `/guides`, `/services`, `/locations`, `/mockup`, both lighting guides, all cleaning guides |
| S9 | 404 page: "The page may have moved — but we're still here to brighten and **clean up your property**." | `src/app/not-found.tsx` line 17 |
| S10 | `llms.txt` (what AI answer engines read): lists House Washing, Roof Washing, Concrete Cleaning, Concrete & Paver Sealing, Commercial Exterior Cleaning under Services, and a Facts line "Methods: industry-preferred low-pressure soft washing for siding and roofs". | `public/llms.txt` |
| S11 | Sitemap submits 27 cleaning URLs to Google at the same priority as lighting (0.8 for service pages, 0.7 combos, 0.6 guides) | `src/app/sitemap.ts` |

---

## 3. Pages dedicated to a non-lighting service (33 URLs)

### 3a. Service pages (7, indexed, priority 0.8)

| URL | Title |
|---|---|
| `/services/pressure-washing` | Pressure & Power Washing |
| `/services/house-washing` | House Washing |
| `/services/roof-washing` | Roof Washing |
| `/services/gutter-cleaning` | Gutter Cleaning & Brightening |
| `/services/concrete-cleaning` | Concrete Cleaning |
| `/services/concrete-paver-sealing` | Concrete & Paver Sealing |
| `/services/commercial-cleaning` | Commercial Exterior Cleaning |

Source: the 6 `category: "cleaning"` entries in `src/data/services.ts` (lines 213–520). These entries also auto-generate the nav/footer links (S1, S2), the schema offers (S4), the `/lp/*` pages, the hub cards, the city-page grid and the service FAQs (`src/data/serviceFaqs.ts`). Hero/tile photos: `public/images/services/hero-*.jpg`, `tile-*.jpg` (8 cleaning composites).

### 3b. Service × city pages (14, indexed, priority 0.7)

`/services/pressure-washing/` → wheeling-wv, steubenville-oh, st-clairsville-oh, moundsville-wv, martins-ferry-oh
`/services/house-washing/` → wheeling-wv, steubenville-oh, st-clairsville-oh, moundsville-wv
`/services/roof-washing/` → wheeling-wv, steubenville-oh, st-clairsville-oh
`/services/gutter-cleaning/` → wheeling-wv, steubenville-oh

Source: `src/data/serviceAreas.ts` `serviceCityCombos`. Each page cross-links to the other city pages for that service ("Also serving near…") and back to the parent service page.

### 3c. Guides (6, indexed, priority 0.6)

| URL | Title |
|---|---|
| `/guides/house-washing-cost` | How Much Does House Washing Cost? (2026 Ohio Valley Pricing Guide) |
| `/guides/roof-cleaning-cost` | How Much Does Roof Cleaning Cost? (2026 Guide) |
| `/guides/pressure-washing-cost` | How Much Does Pressure Washing Cost? (2026 Guide) |
| `/guides/pressure-washing-vs-soft-washing` | Pressure Washing vs. Soft Washing: Which Does Your Home Need? |
| `/guides/gutter-cleaning-cost` | How Much Does Gutter Cleaning Cost? (2026 Ohio Valley Guide) |
| `/guides/concrete-cleaning-sealing-cost` | Concrete Cleaning & Sealing Cost: What to Expect (2026 Guide) |

Source: `src/data/guides.ts` (6 of 8 guides). Each carries Article schema and links to its service page via "How much does it cost?" callouts.

### 3d. Paid-ads landing pages (6, live but `noindex`)

`/lp/pressure-washing`, `/lp/house-washing`, `/lp/roof-washing`, `/lp/gutter-cleaning`, `/lp/concrete-cleaning`, `/lp/concrete-paver-sealing`, `/lp/commercial-cleaning` (7 URLs; commercial included). Generated for every service by `src/app/lp/[slug]/page.tsx`. Not in the sitemap and not indexed, but live for anyone with the link (old ad clicks, `docs/SEARCH-ADS-CLEANING.md` campaign plan).

### 3e. Redirects that keep old cleaning URLs alive (harmless, but they exist)

`/house-washing`, `/house-washing.html`, `/cleaning`, `/cleaning.html`, `/services/soft-washing`, `/industrial-pressure-washing*`, `/commercial-pressure-washing*` → cleaning pages (`next.config.mjs` lines 49–70). Old domain `rallyohv.com` 308s to this site with the path preserved.

---

## 4. Hub pages that present Rally as "cleaning & lighting" (5)

| URL | What says cleaning |
|---|---|
| `/services` | Title **"Services & Pricing — Exterior Cleaning & Lighting in Wheeling, WV"**; meta description leads with "pressure washing, house & roof washing, gutter cleaning, concrete cleaning & sealing…"; intro "Lighting that wows and **cleaning that transforms**"; a full **"Exterior Cleaning — Cleaning that restores and protects"** section with 7 cards. Source `src/app/services/page.tsx`. |
| `/guides` | Title **"Exterior Cleaning & Lighting Guides"**; H1 "Straight answers on exterior cleaning & lighting"; 6 of 8 cards are cleaning guides with pricing blurbs ("Most house washing in the Ohio Valley runs between…"). Source `src/app/guides/page.tsx`. |
| `/locations` | Meta description "…pressure washing, house washing, gutter cleaning, permanent & Christmas lighting"; H1 **"Exterior cleaning & lighting across the Ohio Valley"**; the 5 featured cities list Pressure Washing / House Washing / Roof Washing / Gutter Cleaning links (14 links). Source `src/app/locations/page.tsx`. |
| `/gallery` | Meta description ends "…plus before-and-after results from our **exterior cleaning** work"; subtitle "Exterior cleaning before-and-afters live under their own tab"; **"Exterior Cleaning"** filter tab showing 12 pairs (house soft wash ×3, roof ×2, concrete ×2, gutter ×3, fence ×2). Source `src/app/gallery/page.tsx`, `src/data/gallery.ts` `beforeAfters`, photos in `public/images/gallery/` (26 files). |
| `/reviews` | Section **"Exterior cleaning reviews"** with 11 of the 15 published reviews (power washing, church gutters, driveway, "cleaning my white wood shingle home"…), each labelled House Washing / Commercial Cleaning / Concrete Cleaning and linking to the cleaning service page; the Review schema on the page carries the same 11 quotes. Source `src/app/reviews/page.tsx`, `src/data/testimonials.ts`. |

---

## 5. The 51 city pages (`/locations/[slug]`) — the largest block

Every one of the 51 indexed city pages reads as a cleaning-and-lighting page:

| Element | Example (Adena, OH) | Source |
|---|---|---|
| Title / OG title | **"Adena, OH Exterior Cleaning & Lighting"** | `src/app/locations/[slug]/page.tsx` line 14 |
| Meta description | "…Free estimates on **house washing, roof washing, pressure washing**, and permanent & holiday lighting in Adena, Ohio." | line 17 |
| Meta keywords | pressure washing Adena OH, house washing Adena, roof cleaning Adena OH, …, exterior cleaning Adena | line 18 |
| H1 | **"Exterior Cleaning & Lighting in Adena, OH"** | line 75 |
| Intro + context copy | 51 of 51 cities mention washing (e.g. Moundsville: "We remove the black roof streaks and green siding algae…, clean driveways and sidewalks, and light up rooflines") | `src/data/locations.ts` (`intro`, `context`) |
| "What We Do — Exterior services in Adena" grid | all 9 services, so 7 cleaning cards with taglines ("Strip away years of grime — safely", "Erase black streaks…") | lines 112–121 (`services.map`) |
| Proof section | the 3 "featured" before/after sliders: **House Soft Washing, Metal Roof Cleaning, Concrete Cleaning** | `ProofSection limit={3}` → `gallery.ts` `feat-*` |
| FAQ | global fallback list includes **"Will pressure washing damage my home?"** | `src/data/faqs.ts` line 21 via `FAQ.tsx` default |
| CTA | "Ready for a **brighter, cleaner property** in Adena?" | line 177 |
| JSON-LD | `locationSchema`: `makesOffer` = all 9 services "in Adena, OH" (6 cleaning) | `schema.ts` lines 111–135 |

---

## 6. Lighting pages that carry cleaning content

| URL(s) | What | Source |
|---|---|---|
| `/services/permanent-lighting`, `/services/holiday-lighting`, `/services/landscape-lighting` | "Other ways Rally can help" grid shows a **Pressure & Power Washing** card (3 slots are filled from the other category after the 2 sibling lighting services) | `src/app/services/[slug]/page.tsx` lines 71–77 |
| 14 lighting×city pages (`/services/permanent-lighting/*` ×6, `/services/holiday-lighting/*` ×8) | Lead paragraph and OG description reuse the city's intro/context, e.g. Wheeling: "…prone to algae streaks, black roof staining, and grimy concrete. **Our low-pressure soft-wash methods clean**…"; Bridgeport: "**We house-wash, roof-wash, and clean concrete** throughout Bridgeport, plus permanent and holiday lighting." | `src/app/services/[slug]/[city]/page.tsx` lines 57, 100, 129 ← `locations.ts` |
| `/about` | Story paragraph: "The same fully insured team also handles **house, roof, and concrete cleaning**…"; the only team photo is a **driveway being surface-cleaned** (alt "Rally Exterior Solutions surface-cleaning a driveway in the Ohio Valley"); CTA "brighter, cleaner property" | `src/app/about/page.tsx` lines 95–110, `public/images/team/rally-driveway.png` |
| `/contact` | Under the two lighting doors: "Landscape lighting, **pressure washing, house or roof washing, concrete, sealing**, or not sure? Use the form below."; the generic form's service dropdown lists all 7 cleaning services (grouped "Other Exterior Services") | `src/app/contact/page.tsx` line 85, `src/components/LeadForm.tsx` lines 312–320 |
| `/lp/permanent-lighting`, `/lp/holiday-lighting`, `/lp/landscape-lighting` (ad pages) | Same generic dropdown with the 7 cleaning options + consent text | `src/app/lp/[slug]/page.tsx` → `LeadForm` default variant |
| `/privacy`, `/terms` | "Rally Lawn Care Services LLC, doing business as Rally Exterior Solutions… provides exterior lighting **and cleaning** services"; `/terms` meta description names the LLC | `src/app/privacy/page.tsx` lines 33–35, 102; `src/app/terms/page.tsx` lines 9, 35–37, 62, 71 |
| `/guides/permanent-lighting-cost`, `/guides/christmas-light-installation-cost`, `/mockup` | Only the shared CTA banner ("brighter, cleaner property") and consent text | S7, S8 |
| `/` (homepage), `/design-consultation`, `/christmas-quote`, `/review-card` | **Body copy is clean.** Only the sitewide items apply (nav, footer, legal lines, schema, keywords, consent). The playbook's "quiet washing line above the footer" is not actually on the homepage. | — |

---

## 7. Assets and data in the repo (not pages, but they feed the pages)

- `src/data/services.ts` — 6 cleaning services (the root of S1, S2, S4, 3a, 3d, hub cards, city grid).
- `src/data/locations.ts` — 51/51 intros and contexts mention washing; the city-page template hard-codes "Exterior Cleaning & Lighting".
- `src/data/serviceAreas.ts` — 14 cleaning combos.
- `src/data/guides.ts` — 6 cleaning guides; `src/data/serviceFaqs.ts` — cleaning FAQ sets; `src/data/faqs.ts` — "Will pressure washing damage my home?" in the global fallback.
- `src/data/testimonials.ts` — 11 of 15 reviews are cleaning; `src/data/gallery.ts` — 12 pairs + 3 featured, all cleaning.
- `src/data/content.ts` line 60 — `whyRally`: "Lighting, washing, concrete, sealing — no juggling five different contractors." (currently rendered on 0 live pages).
- `src/lib/site.ts` — `legalName: "Rally Lawn Care Services LLC"`; `tagline: "Brighter Homes. Cleaner Properties. Zero Hassle."` (currently unused on the site); `description` ends with "Exterior cleaning services also available."
- Dead code that would resurface if re-used: `src/components/sections/Hero.tsx` ("Brightest & Cleanest", "House & Roof Softwashing" link, driveway photo) and `src/components/sections/ServicesGrid.tsx` ("Lighting and deep-clean washing under one roof").
- Photos: `public/images/gallery/` (26 cleaning before/after files), `public/images/services/` (8 cleaning composites), `public/images/team/rally-driveway.png`.
- Docs that describe Rally as lighting + cleaning in the **public** GitHub repo: `README.md`, `CLAUDE.md`, `docs/SEARCH-ADS-CLEANING.md`, `docs/LOCAL-SEO.md`.

---

## 8. Outside the website (not crawlable from here)

- **Google Business Profile** category and services list, and the wording of the 34 Google reviews (several say "power washing") — these drive the map-pack impression more than the site does.
- **Facebook / Instagram** pages are not linked from the site (`site.social` fields are blank), so whatever they are named does not affect the site.
- **Google's index** of the site could not be checked from this session (search tooling ignores the `site:` filter). The Rankings panel on `/dashboard` (Search Console) shows which cleaning queries still bring impressions and clicks, which is the number to look at before removing anything.

---

## 9. If the goal is "lighting only" — what it would take (not done)

Three realistic positions; the first is the only one that fully answers the question asked.

**A. Lighting-only site.** Remove the 6 cleaning entries from `services.ts` (nav, footer, schema offers, `/lp/*`, hub cards and the city grid all follow automatically); drop the 14 cleaning combos and 6 cleaning guides; 301 all 33 URLs to the nearest lighting page (or the homepage) so existing rankings and bookmarks don't 404; rewrite the city template ("Permanent & Christmas Lighting in {city}") and the 51 intros; swap the 3 featured sliders and the About photo for lighting photos; unpublish the 11 cleaning reviews and 12 cleaning gallery pairs; rewrite `/services`, `/guides`, `/locations`, `/gallery`, `/reviews`, `/about`, `/contact` copy; change the CTA default, the 404 line, `site.description`, the meta keywords and `llms.txt`. The LLC name stays wherever it is legally required (privacy, terms, SMS consent) but can leave the footer line.
**Trade-off:** cleaning pages currently hold their own rankings and bring their own leads; those stop. Summer cleaning ads (`docs/SEARCH-ADS-CLEANING.md`) would have nowhere to land.

**B. Quiet-but-alive.** Keep the 33 pages live and indexed for returning customers, but remove every cross-reference: nav dropdown, footer column, city-page grid and copy, hub sections, About/contact mentions, schema offers, keywords, description, CTA default, 404 line, `llms.txt`. Cleaning becomes reachable only by direct URL or Google.
**Trade-off:** Google still sees Rally as a cleaning company on those 33 pages; internal link equity to them drops, so their rankings slide over time.

**C. Keep as-is** (the September playbook).

Whichever is chosen, S7 (SMS consent wording) is fixed by the A2P 10DLC registration and the legal name itself can only change by filing a new LLC name or DBA.
