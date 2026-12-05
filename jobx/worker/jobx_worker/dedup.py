"""Duplicate and repost detection. Pure functions: decide() never talks to the network.

Rules (JOBX_DNA.md, "Duplicate detection"):
1. Same platform job ID or same canonical URL as a stored source -> known listing (nothing new is stored;
   the listing is only marked as still online). Ignored / applied jobs count as skipped.
2. Same normalised company + title in the same normalised location, or the same description fingerprint
   in the same location -> the same job:
   - ignored match            -> skipped (stays hidden, a new source link is attached)
   - applied match            -> skipped (status is never overwritten, the source link is attached)
   - publication dates of both known and the new one is more than 14 days newer than the newest match
                              -> repost: stored as a new job with is_repost=True, repost_of=<match>
   - otherwise (dates within 14 days, or a date missing) -> duplicate: the new platform link is
     attached to the existing job (cross-platform duplicates keep all source links).
3. Different locations are different jobs.
4. The import date never stands in for a missing publication date.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

REPOST_DAYS = 14


@dataclass
class Decision:
    action: str  # "new" | "repost" | "duplicate" | "known" | "skip_ignored" | "skip_applied"
    job_id: int | None = None  # the existing job concerned (match / repost_of)
    reason: str = ""


def _ts(v) -> float | None:
    if not v:
        return None
    try:
        return datetime.fromisoformat(str(v).replace("Z", "+00:00")).timestamp()
    except ValueError:
        return None


def source_match(cand: dict, sources: list[dict], jobs_by_id: dict[int, dict] | None = None) -> Decision | None:
    """Rule 1: exact listing match by platform ID or canonical URL."""
    for s in sources:
        same_id = cand.get("platform_job_id") and s.get("platform") == cand.get("platform") and str(s.get("platform_job_id")) == str(cand["platform_job_id"])
        same_url = s.get("canonical_url") and s.get("canonical_url") == cand.get("canonical_url")
        if same_id or same_url:
            job = {**s, **(jobs_by_id or {}).get(s.get("job_id"), {})}
            if job.get("ignored"):
                return Decision("skip_ignored", s.get("job_id"), "listing already stored (ignored job)")
            if job.get("status") == 2:
                return Decision("skip_applied", s.get("job_id"), "listing already stored (applied job)")
            return Decision("known", s.get("job_id"), "listing already stored")
    return None


def same_job(cand: dict, job: dict) -> bool:
    """Rule 2/3: company+title or description fingerprint, always within the same location."""
    if (cand.get("location_norm") or "") != (job.get("location_norm") or ""):
        return False
    if cand.get("company_norm") and cand.get("company_norm") == job.get("company_norm") and cand.get("title_norm") == job.get("title_norm"):
        return True
    return bool(cand.get("fp") and cand.get("fp") == job.get("description_fp"))


def decide(cand: dict, sources: list[dict], jobs: list[dict]) -> Decision:
    """cand: normalised candidate (platform, platform_job_id, canonical_url, company_norm, title_norm,
    location_norm, fp, published_at). sources/jobs: rows returned by lookup_candidates for this candidate."""
    by_id = {j["id"]: j for j in jobs}
    d = source_match(cand, sources, by_id)
    if d:
        return d
    matches = [j for j in jobs if same_job(cand, j)]
    if not matches:
        return Decision("new")
    for j in matches:
        if j.get("ignored"):
            return Decision("skip_ignored", j["id"], "same company, title and location as an ignored job")
    for j in matches:
        if j.get("status") == 2:
            return Decision("skip_applied", j["id"], "same company, title and location as an applied job")
    new_ts = _ts(cand.get("published_at"))
    dated = [(t, j) for j in matches if (t := _ts(j.get("published_at"))) is not None]
    if new_ts is not None and dated and len(dated) == len(matches):
        newest_ts, newest = max(dated, key=lambda x: x[0])
        if new_ts - newest_ts > REPOST_DAYS * 86400:
            return Decision("repost", newest["id"], f"published {round((new_ts - newest_ts) / 86400)} days after the earlier ad")
        return Decision("duplicate", newest["id"], "same job, publication dates within 14 days")
    # a publication date is missing: decide on IDs/URLs/fingerprints only -> same job
    target = max(matches, key=lambda j: j["id"])
    return Decision("duplicate", target["id"], "same job (publication date missing)")


class BatchIndex:
    """Duplicates inside one search run (the same ad found by several keywords or platforms) before they
    reach the database."""

    def __init__(self):
        self.keys: dict[str, int] = {}

    @staticmethod
    def _keys(c: dict) -> list[str]:
        out = []
        if c.get("platform_job_id"):
            out.append(f"id:{c['platform']}:{c['platform_job_id']}")
        if c.get("canonical_url"):
            out.append(f"url:{c['canonical_url']}")
        if c.get("company_norm") and c.get("title_norm"):
            out.append(f"ctl:{c['company_norm']}|{c['title_norm']}|{c.get('location_norm', '')}")
        if c.get("fp"):
            out.append(f"fp:{c['fp']}|{c.get('location_norm', '')}")
        return out

    def seen(self, c: dict) -> int | None:
        for k in self._keys(c):
            if k in self.keys:
                return self.keys[k]
        return None

    def add(self, c: dict, job_id: int) -> None:
        for k in self._keys(c):
            self.keys.setdefault(k, job_id)
