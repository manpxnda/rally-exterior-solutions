# Site regression tests

Browser + crawl checks for the marketing site (quiet mode, 2026-12-14). They run against a local
production build — no database or secrets needed.

| File | What it checks | Runtime |
|---|---|---|
| `quiet-cleaning.e2e.js` | Nav/footer/hubs/city pages/forms/legal/404/llms.txt/sitemap/redirects — cleaning pages live but unlinked, generic form lighting-only unless inside a cleaning journey | ~60 s |
| `crawl-audit.py` | Crawls the sitemap + every internal link; fails if any non-cleaning page links to or mentions the cleaning services (titles, meta, headings, alt, JSON-LD, body) | ~30 s |

```bash
npm run build
DASHBOARD_USER=test DASHBOARD_PASSWORD=test npx next start -p 3111 &
node tests/site/quiet-cleaning.e2e.js            # screenshots → ~/Desktop/Rally staging screenshots/quiet-cleaning/
BASE=http://localhost:3111 python3 tests/site/crawl-audit.py
pkill -f "next start -p 3111"
```

Playwright comes from the repo's `node_modules` and uses the Mac's installed Chrome (`channel: 'chrome'`).
