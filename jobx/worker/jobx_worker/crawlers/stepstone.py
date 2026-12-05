"""StepStone (stepstone.de). Verified against the live site from a datacenter IP (see JOBX_DNA.md).

robots.txt allows /jobs/<keyword>/in-<city> without query parameters and /jobs/*?q=… with a single q
parameter; radius, paging and age parameters are disallowed. So each keyword+location search reads the
first result page (25 ads, StepStone's default radius) and age / workplace filters are applied locally."""
from __future__ import annotations

import json
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from ..extract import employment_type, json_ld_job, parse_date, salary_from_ld, workplace
from .base import Crawler, slug

BASE = "https://www.stepstone.de"
STATE = re.compile(r'window\.__PRELOADED_STATE__\["app-unifiedResultlist"\]\s*=\s*(\{.*?\});\s*\n', re.S)


def parse_results(html: str, include_semantic: bool = False) -> list[dict]:
    m = STATE.search(html)
    if not m:
        return []
    data = json.loads(m.group(1))
    items = data.get("searchResults", {}).get("items", [])
    sections = {"main", "regional"} | ({"semantic"} if include_semantic else set())
    out = []
    for it in items:
        if it.get("section") not in sections or not it.get("id") or not it.get("url"):
            continue
        url = urljoin(BASE, it["url"].split("?")[0])
        sal = it.get("unifiedSalary") or {}
        out.append({
            "platform_job_id": str(it["id"]), "url": url, "title": it.get("title"), "company": it.get("companyName"),
            "location": it.get("location"), "published_at": parse_date(it.get("datePosted")),
            "salary_list": {"min": sal.get("min"), "max": sal.get("max"), "period": sal.get("period")},
            "work_from_home": it.get("workFromHome"), "section": it.get("section"),
        })
    return out


def parse_detail(html: str, stub: dict) -> dict:
    soup = BeautifulSoup(html, "lxml")
    ld = json_ld_job(soup) or {}
    org = ld.get("hiringOrganization") or {}
    loc = ld.get("jobLocation")
    locs = loc if isinstance(loc, list) else [loc] if loc else []
    cities = []
    for l in locs:
        addr = (l or {}).get("address") or {}
        city = addr.get("addressLocality")
        if city and city not in cities:
            cities.append(city)
    company_url = org.get("sameAs") or (urljoin(BASE, org["url"]) if org.get("url") else None)
    sal = salary_from_ld(ld)
    if sal["min"] is None and sal["max"] is None:
        sl = stub.get("salary_list") or {}
        factor = {"YEAR": 1, "MONTH": 12}.get(str(sl.get("period") or "").upper())
        if factor and (sl.get("min") or sl.get("max")):
            sal = {"min": sl.get("min") and float(sl["min"]) * factor, "max": sl.get("max") and float(sl["max"]) * factor,
                   "text": "salary range shown by StepStone"}
    wfh = str(stub.get("work_from_home") or "").lower()
    return {
        "title": ld.get("title") or stub.get("title"),
        "company": org.get("name") or stub.get("company"),
        "company_url": company_url,
        "location": ", ".join(cities) or stub.get("location"),
        "published_at": parse_date(ld.get("datePosted")) or stub.get("published_at"),
        "valid_through": parse_date(ld.get("validThrough")),
        "description_html": ld.get("description"),
        "salary_min": sal["min"], "salary_max": sal["max"], "salary_text": sal["text"],
        "employment_type": employment_type(ld.get("employmentType")),
        "workplace": workplace(ld, None, "remote" if "full" in wfh else "hybrid" if wfh in ("partial", "hybrid") else None),
        "url": stub["url"],
        # StepStone handles applications on its own page (no external application URL in the page data)
        "apply_url": None,
    }


class StepStoneCrawler(Crawler):
    platform = "stepstone"
    verified = True

    def search_url(self, keyword: str, location: str | None) -> str:
        path = f"/jobs/{slug(keyword)}"
        if location:
            path += f"/in-{slug(location)}"
        return BASE + path

    def search(self, profile, keyword):
        url = self.search_url(keyword, profile.get("location"))
        r = self.http.get(self.platform, url)
        if r.status_code == 404:
            self.log("warning", f"StepStone has no result page for “{keyword}” in {profile.get('location') or 'Germany'}")
            return
        results = parse_results(r.text, self.include_semantic)
        if "__PRELOADED_STATE__" not in r.text:
            raise RuntimeError("StepStone result page has an unknown structure (no result data found)")
        self.log("info", f"“{keyword}”: {len(results)} matching ads on the result page")
        max_age = profile.get("max_age_days")
        cutoff = datetime.now(timezone.utc) - timedelta(days=max_age) if max_age else None
        for s in results:
            if cutoff and s.get("published_at") and datetime.fromisoformat(s["published_at"]) < cutoff:
                s["too_old"] = True
            yield s

    def detail(self, stub):
        r = self.http.get(self.platform, stub["url"])
        if r.status_code in (404, 410):
            raise LookupError("ad no longer online")
        return parse_detail(r.text, stub)
