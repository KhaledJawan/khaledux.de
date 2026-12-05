"""LinkedIn. robots.txt of www.linkedin.com disallows all automated access for every user agent
("User-agent: * / Disallow: /", crawling only with LinkedIn's written permission), and its user agreement
prohibits scraping. JobX therefore does not crawl LinkedIn: with robots compliance on (the default and
the only supported mode) the crawler stops at the robots.txt check and the dashboard shows the platform
as "not permitted". This module only parses the public guest job cards so that it can be used if
LinkedIn ever grants access."""
from __future__ import annotations

from bs4 import BeautifulSoup

from ..extract import parse_date
from .base import Crawler

BASE = "https://www.linkedin.com"


def parse_cards(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "lxml")
    out = []
    for card in soup.select("div.base-search-card[data-entity-urn]"):
        urn = card["data-entity-urn"].rsplit(":", 1)[-1]
        link = card.select_one("a.base-card__full-link")
        t = card.select_one("time")
        out.append({
            "platform_job_id": urn, "url": f"{BASE}/jobs/view/{urn}",
            "title": link.get_text(" ", strip=True) if link else None,
            "company": (card.select_one(".base-search-card__subtitle") or card).get_text(" ", strip=True) or None,
            "location": (card.select_one(".job-search-card__location") or card).get_text(" ", strip=True) or None,
            "published_at": parse_date(t.get("datetime")) if t and t.get("datetime") else None,
        })
    return out


class LinkedInCrawler(Crawler):
    platform = "linkedin"
    verified = False

    def search(self, profile, keyword):
        params = {"keywords": keyword, "location": profile.get("location") or "Deutschland", "start": 0}
        # raises Blocked("robots_disallowed") before any search request is sent
        r = self.http.get(self.platform, f"{BASE}/jobs-guest/jobs/api/seeMoreJobPostings/search", params=params)
        yield from parse_cards(r.text)

    def detail(self, stub):
        raise NotImplementedError("LinkedIn details are not crawled (no permission)")
