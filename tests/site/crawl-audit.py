#!/usr/bin/env python3
"""Quiet-mode crawl audit: crawl the sitemap + every internal link and fail if any page that is not an
exterior-cleaning page links to, or mentions, the cleaning services (titles, meta, headings, alt text,
JSON-LD, links). The cleaning pages themselves must still answer 200. Usage:
    BASE=http://localhost:3111 python3 tests/site/crawl-audit.py [out.json]
"""
import os, re, sys, json, urllib.request, urllib.parse, urllib.error
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor

BASE = os.environ.get("BASE", "http://localhost:3111").rstrip("/")
HOST = urllib.parse.urlparse(BASE).netloc.lower()
# The sitemap always lists the production host (site.url); treat it as this server.
HOSTS = {HOST, "rallyexteriorsolutions.com", "www.rallyexteriorsolutions.com"}
OUT = sys.argv[1] if len(sys.argv) > 1 else None
CLEAN = ["pressure-washing", "house-washing", "roof-washing", "gutter-cleaning", "concrete-cleaning", "concrete-paver-sealing", "commercial-cleaning"]
CLEAN_GUIDES = ["house-washing-cost", "roof-cleaning-cost", "pressure-washing-cost", "pressure-washing-vs-soft-washing", "gutter-cleaning-cost", "concrete-cleaning-sealing-cost"]
SKIP = ("/inventory", "/dashboard", "/_next/", "/api/")
ASSET = re.compile(r"\.(png|jpe?g|webp|gif|svg|ico|pdf|css|js|json|xml|txt|mp4|webm|woff2?)$", re.I)
TERMS = re.compile(r"pressure[- ]?wash|power[- ]?wash|soft[- ]?wash|house[- ]?wash|roof[- ]?wash|gutter|concrete|paver|algae|mildew|\bcleaning\b", re.I)

def is_clean(path):
    return any(path == f"/services/{c}" or path.startswith(f"/services/{c}/") or path == f"/lp/{c}" for c in CLEAN) or any(path == f"/guides/{g}" for g in CLEAN_GUIDES)

class P(HTMLParser):
    LM = ("header", "nav", "footer", "main", "aside")
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.imgs, self.jsonld, self.h, self.text = [], [], [], [], []
        self.title, self.metas = "", {}
        self._st, self._t, self._sc, self._style, self._h, self._ht, self._a = [], False, None, False, None, "", None
    def region(self): return self._st[-1] if self._st else "body"
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in self.LM: self._st.append(tag)
        elif tag == "title": self._t = True
        elif tag == "script": self._sc = a.get("type", "") or ""
        elif tag == "style": self._style = True
        elif tag == "meta":
            k = a.get("name") or a.get("property")
            if k: self.metas[k] = a.get("content", "")
        elif tag == "a" and a.get("href"): self._a = {"href": a["href"], "text": "", "region": self.region()}
        elif tag == "img": self.imgs.append({"src": a.get("src", ""), "alt": a.get("alt", ""), "region": self.region()})
        elif tag in ("h1", "h2", "h3"): self._h, self._ht = tag, ""
    def handle_endtag(self, tag):
        if tag in self.LM and self._st and self._st[-1] == tag: self._st.pop()
        elif tag == "title": self._t = False
        elif tag == "script": self._sc = None
        elif tag == "style": self._style = False
        elif tag == "a" and self._a: self._a["text"] = re.sub(r"\s+", " ", self._a["text"]).strip(); self.links.append(self._a); self._a = None
        elif tag in ("h1", "h2", "h3") and self._h: self.h.append([tag, re.sub(r"\s+", " ", self._ht).strip()]); self._h = None
    def handle_data(self, d):
        if self._t: self.title += d
        elif self._sc is not None:
            if "ld+json" in self._sc: self.jsonld.append(d)
        elif self._style: pass
        else:
            self.text.append(d)
            if self._a: self._a["text"] += d
            if self._h: self._ht += d

def norm(href, base):
    u, _ = urllib.parse.urldefrag(urllib.parse.urljoin(base, href.strip()))
    p = urllib.parse.urlparse(u)
    if p.scheme not in ("http", "https") or p.netloc.lower() not in HOSTS: return None
    path = p.path or "/"
    return path[:-1] if len(path) > 1 and path.endswith("/") else path

def fetch(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "RallyQuietAudit/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r: return path, r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e: return path, e.code, e.read().decode("utf-8", "replace")
    except Exception as e: return path, -1, ""

def parse(path, status, html):
    p = P(); p.feed(html)
    return {"path": path, "status": status, "title": p.title.strip(), "metas": p.metas, "headings": p.h, "links": p.links, "imgs": p.imgs, "jsonld": p.jsonld, "text": re.sub(r"\s+", " ", " ".join(p.text))}

sm = urllib.request.urlopen(BASE + "/sitemap.xml", timeout=30).read().decode()
sitemap = [n for n in (norm(l, BASE) for l in re.findall(r"<loc>(.*?)</loc>", sm)) if n]
seen, pages, frontier = set(), {}, list(dict.fromkeys(["/"] + sitemap + [f"/lp/{s}" for s in CLEAN] + ["/lp/permanent-lighting", "/lp/holiday-lighting", "/lp/landscape-lighting", "/quiet-audit-404-probe"]))
with ThreadPoolExecutor(max_workers=6) as ex:
    while frontier and len(pages) < 500:
        batch = [f for f in frontier if f not in seen]; frontier = []; seen.update(batch)
        for path, status, html in ex.map(fetch, batch):
            rec = parse(path, status, html); pages[path] = rec
            for l in rec["links"]:
                n = norm(l["href"], BASE + path)
                if n and n not in seen and not n.startswith(SKIP) and not ASSET.search(n): frontier.append(n)

viol, ok_clean = [], 0
for path, r in sorted(pages.items()):
    if r["status"] != 200 and path != "/quiet-audit-404-probe":
        if is_clean(path) or path in sitemap: viol.append((path, "status", str(r["status"])))
        continue
    if is_clean(path): ok_clean += 1; continue
    for l in r["links"]:
        n = norm(l["href"], BASE + path)
        if n and is_clean(n): viol.append((path, f"link[{l['region']}]", f"{l['text'][:50]!r} → {n}"))
        if re.search(r"service=(pressure-washing|house-washing|roof-washing|gutter-cleaning|concrete-cleaning|concrete-paver-sealing|commercial-cleaning)", l["href"]): viol.append((path, f"link[{l['region']}]", l["href"]))
    if TERMS.search(r["title"]): viol.append((path, "title", r["title"]))
    for k in ("description", "keywords", "og:description", "og:title", "twitter:description"):
        if TERMS.search(r["metas"].get(k, "")): viol.append((path, f"meta {k}", r["metas"][k][:120]))
    for tag, h in r["headings"]:
        if TERMS.search(h): viol.append((path, tag, h[:120]))
    for im in r["imgs"]:
        if TERMS.search(im["alt"]) or re.search(r"washing|gutter|concrete|featured-(house|roof)|rally-driveway", im["src"]): viol.append((path, f"img[{im['region']}]", (im["alt"] or im["src"])[:120]))
    for j in r["jsonld"]:
        if TERMS.search(j): viol.append((path, "json-ld", (TERMS.search(j).group(0))))
    body = r["text"]
    for m in TERMS.finditer(body):
        viol.append((path, "body", body[max(0, m.start() - 60): m.end() + 60])); break
expected_clean = len(CLEAN) + len(CLEAN_GUIDES) + len(CLEAN) + sum(1 for p in sitemap if is_clean(p) and p.count("/") == 3)
if ok_clean < expected_clean: viol.append(("(sitemap)", "cleaning pages live", f"{ok_clean}/{expected_clean} answered 200"))
if sum(1 for p in sitemap if is_clean(p)) < 27: viol.append(("(sitemap)", "cleaning entries", f"{sum(1 for p in sitemap if is_clean(p))}/27 still listed"))
print(f"crawled {len(pages)} pages; cleaning pages answering 200: {ok_clean}; sitemap entries: {len(sitemap)} ({sum(1 for p in sitemap if is_clean(p))} cleaning)")
if OUT: json.dump({"base": BASE, "sitemap": sitemap, "pages": pages, "violations": viol}, open(OUT, "w"))
if viol:
    print(f"\n{len(viol)} VIOLATION(S):")
    for v in viol[:80]: print("  ", v[0], "|", v[1], "|", v[2])
    sys.exit(1)
print("OK — no cross-references from non-cleaning pages")
