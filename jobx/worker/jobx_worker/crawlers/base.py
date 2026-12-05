"""Common crawler interface. A crawler lists result stubs for a profile keyword and loads ad details."""
from __future__ import annotations

import re
from typing import Iterator

from ..extract import (employment_type, first_apply_link, html_to_text, parse_experience, parse_languages,
                       parse_salary, sanitize_html, workplace)
from ..http import Fetcher


def slug(text: str) -> str:
    t = text.lower().translate(str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss"}))
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


class Crawler:
    platform = "base"
    #: shown in the dashboard: "ok" when verified against the live site, otherwise why not
    verified = False

    def __init__(self, fetcher: Fetcher, log=None, include_semantic: bool = False):
        self.http = fetcher
        self.log = log or (lambda level, msg: None)
        self.include_semantic = include_semantic

    def search(self, profile: dict, keyword: str) -> Iterator[dict]:
        raise NotImplementedError

    def detail(self, stub: dict) -> dict:
        raise NotImplementedError

    def is_online(self, url: str) -> bool | None:
        """True / False when the listing is (not) available any more; None when unknown."""
        try:
            r = self.http.get(self.platform, url)
        except Exception:  # noqa: BLE001 - unknown on any error, never archive by mistake
            return None
        if r.status_code in (404, 410):
            return False
        return True if r.status_code == 200 else None


def complete(job: dict) -> dict:
    """Fills fields that were not given as structured data from the description text (rule-based)."""
    html = job.get("description_html")
    job["description_html"] = sanitize_html(html) if html else None
    text = job.get("description_text") or html_to_text(html)
    job["description_text"] = text or ""
    full = f"{job.get('title', '')}\n{job.get('salary_hint', '')}\n{text}"
    if job.get("salary_min") is None and job.get("salary_max") is None:
        sal = parse_salary(full)
        job["salary_min"], job["salary_max"] = sal["min"], sal["max"]
        job["salary_text"] = job.get("salary_text") or sal["text"]
    if job.get("experience_years") is None and not job.get("experience_text"):
        exp = parse_experience(text)
        job["experience_years"], job["experience_text"] = exp["years"], exp["text"]
    if not job.get("languages"):
        job["languages"] = parse_languages(text)
    if not job.get("employment_type"):
        job["employment_type"] = employment_type(None, f"{job.get('title', '')}\n{job.get('employment_hint', '')}\n{text[:3000]}")
    if not job.get("workplace"):
        job["workplace"] = workplace(None, f"{job.get('title', '')}\n{job.get('location', '')}\n{text}")
    if not job.get("apply_url"):
        job["apply_url"] = first_apply_link(text)
    job.pop("salary_hint", None)
    job.pop("employment_hint", None)
    return job
