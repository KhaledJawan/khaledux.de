"""Kleinanzeigen (kleinanzeigen.de, category Jobs = c102). Verified against the live site (see JOBX_DNA.md).

Only the regular result list (ul#srchrslt-adtable) is used; the "alternative ads" block from other
regions (#srchrslt-adtable-altads) is ignored because it does not match the search location."""
from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from urllib.parse import quote, urljoin

from bs4 import BeautifulSoup

from ..extract import parse_date
from .base import Crawler, slug

BASE = "https://www.kleinanzeigen.de"


def parse_results(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "lxml")
    ul = soup.select_one("ul#srchrslt-adtable")
    if not ul:
        return []
    out = []
    for art in ul.select("article[data-adid][data-href]"):
        if art.find_parent(id="srchrslt-adtable-altads"):
            continue
        out.append({"platform_job_id": art["data-adid"], "url": urljoin(BASE, art["data-href"].split("?")[0])})
    return out


def _text(el) -> str | None:
    return " ".join(el.get_text(" ", strip=True).split()) if el else None


def parse_detail(html: str, stub: dict) -> dict:
    soup = BeautifulSoup(html, "lxml")
    title = _text(soup.select_one("#viewad-title"))
    if not title:
        raise RuntimeError("Kleinanzeigen ad page has an unknown structure (no title)")
    title = re.sub(r"^(?:Reserviert|Gelöscht)\s*•\s*", "", title)
    details = {}
    for li in soup.select("#viewad-details li, #viewad-details .addetailslist--detail"):
        label = li.find(string=True, recursive=False) or ""
        val = li.select_one(".addetailslist--detail--value")
        if val:
            details[label.strip().lower() or _text(li).split(" ")[0].lower()] = _text(val)
    date_text = _text(soup.select_one("#viewad-extra-info span"))
    desc = soup.select_one("#viewad-description-text")
    company_el = soup.select_one("#viewad-bizteaser--title a, #viewad-bizteaser--title")
    company_link = soup.select_one("#viewad-bizteaser--title a[href]")
    locality = _text(soup.select_one("#viewad-locality"))
    return {
        "title": title,
        "company": _text(company_el),
        # the Kleinanzeigen business profile page (the ad does not expose the company's own website)
        "company_url": urljoin(BASE, company_link["href"]) if company_link else None,
        "location": locality,
        "published_at": parse_date(date_text) if date_text and re.fullmatch(r"\d{2}\.\d{2}\.\d{4}", date_text) else None,
        "description_html": desc.decode_contents() if desc else None,
        "employment_hint": " ".join(f"{k} {v}" for k, v in details.items()),
        "url": stub["url"],
    }


class KleinanzeigenCrawler(Crawler):
    platform = "kleinanzeigen"
    verified = True

    def __init__(self, *a, **kw):
        super().__init__(*a, **kw)
        self.loc_cache: dict[str, tuple[str, str] | None] = {}

    def location_id(self, query: str) -> tuple[str, str] | None:
        """City name -> Kleinanzeigen location ID, read from the public city page /stadt/<city>/
        (the JSON suggestion endpoint is disallowed by robots.txt)."""
        if query in self.loc_cache:
            return self.loc_cache[query]
        res = None
        city = slug(query)
        if city and not city.isdigit():
            # the site remembers the last location in a cookie and pre-fills it on /stadt/ pages,
            # so every lookup starts without cookies
            self.http.session.cookies.clear()
            r = self.http.get(self.platform, f"{BASE}/stadt/{city}/")
            m = re.search(r'data-testid="location-id-input"[^>]*value="(\d+)"|value="(\d+)"[^>]*data-testid="location-id-input"', r.text)
            if r.status_code == 200 and m:
                res = (m.group(1) or m.group(2), city)
        self.loc_cache[query] = res
        return res

    def search_url(self, keyword: str, loc: tuple[str, str] | None, page: int) -> str:
        # robots.txt disallows radius suffixes (…r30) and pages above 5, so neither is used
        kw = quote(slug(keyword))
        seite = f"/seite:{page}" if page > 1 else ""
        if loc:
            return f"{BASE}/s-jobs/{loc[1]}{seite}/{kw}/k0c102l{loc[0]}"
        return f"{BASE}/s-jobs{seite}/{kw}/k0c102"

    def search(self, profile, keyword):
        location = profile.get("location")
        loc = self.location_id(location) if location else None
        if location and not loc:
            self.log("warning", f"Kleinanzeigen location “{location}” not found (use a city name, not a postal code); searching all of Germany")
        max_age = profile.get("max_age_days")
        cutoff = datetime.now(timezone.utc) - timedelta(days=max_age) if max_age else None
        seen = set()
        for page in range(1, min(profile.get("max_pages") or 3, 5) + 1):
            r = self.http.get(self.platform, self.search_url(keyword, loc, page))
            results = [s for s in parse_results(r.text) if s["platform_job_id"] not in seen]
            if "srchrslt" not in r.text:
                raise RuntimeError("Kleinanzeigen result page has an unknown structure")
            self.log("info", f"“{keyword}” page {page}: {len(results)} ads")
            if not results:
                break
            for s in results:
                seen.add(s["platform_job_id"])
                s["cutoff"] = cutoff.isoformat() if cutoff else None
                yield s
            if len(results) < 25:
                break

    def detail(self, stub):
        r = self.http.get(self.platform, stub["url"])
        if r.status_code in (404, 410) or "/s-anzeige/" not in r.url:
            raise LookupError("ad no longer online")
        job = parse_detail(r.text, stub)
        if stub.get("cutoff") and job.get("published_at") and job["published_at"] < stub["cutoff"]:
            job["too_old"] = True
        return job


def _ka_online(self, url):
    try:
        r = self.http.get(self.platform, url)
    except Exception:  # noqa: BLE001
        return None
    if r.status_code in (404, 410) or "/s-anzeige/" not in r.url:
        return False
    if r.status_code == 200:
        return "viewad-title" in r.text and "Anzeige ist nicht mehr verfügbar" not in r.text
    return None


KleinanzeigenCrawler.is_online = _ka_online
