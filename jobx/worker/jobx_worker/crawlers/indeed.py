"""Indeed (de.indeed.com). NOT VERIFIED: from every environment tested so far Indeed answers automated
requests with an "Authenticating…" bot challenge (HTTP 401/403). JobX detects this and reports the
platform as blocked; it does not try to get around the challenge.

If a request is answered normally (for example from a residential connection), the result cards are read
from the page's embedded job data (mosaic provider "jobcards") and details from the JobPosting JSON-LD."""
from __future__ import annotations

import json
import re
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from ..extract import employment_type, json_ld_job, parse_date, relative_date, salary_from_ld
from .base import Crawler

BASE = "https://de.indeed.com"
CARDS = re.compile(r'window\.mosaic\.providerData\["mosaic-provider-jobcards"\]\s*=\s*(\{.*?\});\s*\n', re.S)


def parse_results(html: str) -> list[dict]:
    m = CARDS.search(html)
    if not m:
        return []
    data = json.loads(m.group(1))
    results = (data.get("metaData", {}).get("mosaicProviderJobCardsModel", {}) or {}).get("results", [])
    out = []
    for it in results:
        jk = it.get("jobkey")
        if not jk:
            continue
        out.append({"platform_job_id": jk, "url": f"{BASE}/viewjob?jk={jk}", "title": it.get("displayTitle") or it.get("title"),
                    "company": it.get("company"), "location": it.get("formattedLocation"),
                    "published_at": relative_date(it.get("formattedRelativeTime")), "published_approx": True})
    return out


class IndeedCrawler(Crawler):
    platform = "indeed"
    verified = False

    def search(self, profile, keyword):
        params = {"q": keyword, "l": profile.get("location") or "", "sort": "date"}
        # robots.txt disallows "radius=", so Indeed's default radius is used
        if profile.get("max_age_days"):
            params["fromage"] = profile["max_age_days"]
        for page in range(profile.get("max_pages") or 3):
            if page:
                params["start"] = page * 10
            r = self.http.get(self.platform, f"{BASE}/jobs", params=params)
            results = parse_results(r.text)
            self.log("info", f"“{keyword}” page {page + 1}: {len(results)} ads")
            if not results:
                break
            yield from results

    def detail(self, stub):
        r = self.http.get(self.platform, stub["url"])
        soup = BeautifulSoup(r.text, "lxml")
        ld = json_ld_job(soup) or {}
        org = ld.get("hiringOrganization") or {}
        sal = salary_from_ld(ld)
        desc = soup.select_one("#jobDescriptionText")
        apply = soup.select_one("#applyButtonLinkContainer a[href], a[href*='applystart']")
        return {
            "title": ld.get("title") or stub.get("title"), "company": org.get("name") or stub.get("company"),
            "company_url": org.get("sameAs"), "location": stub.get("location"),
            "published_at": parse_date(ld.get("datePosted")) or stub.get("published_at"),
            "published_approx": not ld.get("datePosted") and bool(stub.get("published_at")),
            "valid_through": parse_date(ld.get("validThrough")),
            "description_html": ld.get("description") or (desc.decode_contents() if desc else None),
            "salary_min": sal["min"], "salary_max": sal["max"], "salary_text": sal["text"],
            "employment_type": employment_type(ld.get("employmentType")), "url": stub["url"],
            "apply_url": urljoin(BASE, apply["href"]) if apply else None,
        }
