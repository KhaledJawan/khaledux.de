"""Executes one search run: every active profile × keyword × enabled platform, with live progress,
duplicate detection, import and stop handling. One failing platform never stops the others."""
from __future__ import annotations

import time
import traceback
from datetime import datetime, timezone

from .api import Api
from .config import Config
from .crawlers import CRAWLERS
from .crawlers.base import complete
from .dedup import BatchIndex, Decision, decide, source_match
from .http import Blocked, Fetcher, Stopped
from .normalize import canonical_url, description_fingerprint, fold, norm_company, norm_location, norm_title

ORDER = ["stepstone", "kleinanzeigen", "indeed", "linkedin"]
COUNTERS = ["discovered", "processed", "new", "duplicates", "skipped_ignored", "skipped_applied", "reposted", "filtered", "errors"]


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def filter_reason(profile: dict, job: dict) -> str | None:
    """Profile filters applied to the extracted ad. Unknown values never exclude an ad."""
    hay = fold(f"{job.get('title', '')}\n{job.get('description_text', '')}")
    for ex in profile.get("excluded_keywords") or []:
        if ex and fold(ex) in hay:
            return f"contains excluded keyword “{ex}”"
    wp = profile.get("workplace") or []
    if wp and job.get("workplace") and job["workplace"] not in wp:
        return f"workplace {job['workplace']} not wanted"
    emp = profile.get("employment") or []
    if emp and job.get("employment_type") and job["employment_type"] not in emp:
        return f"employment type {job['employment_type']} not wanted"
    ms = profile.get("min_salary")
    top = job.get("salary_max") if job.get("salary_max") is not None else job.get("salary_min")
    if ms and top is not None and float(top) < float(ms):
        return f"salary below {ms}"
    if job.get("too_old"):
        return "older than the profile's maximum age"
    return None


def candidate(platform: str, stub: dict, job: dict | None = None) -> dict:
    j = job or stub
    return {
        "platform": platform, "platform_job_id": stub.get("platform_job_id"), "canonical_url": canonical_url(stub["url"]),
        "title_norm": norm_title(j.get("title")), "company_norm": norm_company(j.get("company")),
        "location_norm": norm_location(j.get("location")),
        "fp": description_fingerprint(job.get("description_text")) if job else None,
        "published_at": j.get("published_at"),
    }


class Run:
    def __init__(self, api: Api, cfg: Config, run: dict, profiles: list[dict]):
        self.api, self.cfg, self.run, self.profiles = api, cfg, run, profiles
        self.counters = {k: 0 for k in COUNTERS}
        self.platform_results: dict[str, dict] = {}
        self.platform_status: dict[str, dict] = {}
        self.logs: list[dict] = []
        self.current = None
        self.stop = False
        self.last_flush = 0.0
        self.batch = BatchIndex()
        self.fetcher = Fetcher(cfg, stop_check=lambda: self.stop)

    # ------------------------------------------------------------ progress
    def log(self, level: str, message: str, platform: str | None = None):
        platform = platform or self.current
        print(f"[{level}] {platform or '-'}: {message}", flush=True)
        self.logs.append({"level": level, "platform": platform, "message": message})
        if level in ("warning", "error"):
            self.flush()

    def flush(self, force: bool = False):
        if not force and time.monotonic() - self.last_flush < 3:
            return
        self.last_flush = time.monotonic()
        logs, self.logs = self.logs, []
        try:
            res = self.api.progress(self.run["id"], counters=self.counters, platform_results=self.platform_results,
                                    current_platform=self.current, logs=logs)
            if res.get("stop"):
                self.stop = True
        except Exception as e:  # noqa: BLE001 - progress is best effort
            self.logs = logs + self.logs
            print(f"progress update failed: {e}", flush=True)

    def check_stop(self):
        self.flush()
        if self.stop:
            raise Stopped()

    def bump(self, key: str, platform: str, n: int = 1):
        self.counters[key] += n
        pr = self.platform_results[platform]
        pr[key] = pr.get(key, 0) + n

    # ------------------------------------------------------------ execution
    def execute(self) -> str:
        platforms = [p for p in ORDER if any(p in (pr.get("platforms") or []) for pr in self.profiles)]
        self.log("info", f"Search started: {len(self.profiles)} profile(s), platforms: {', '.join(platforms) or 'none'}", platform=None)
        status, error = "completed", None
        try:
            for p in platforms:
                self.crawl_platform(p)
                if self.stop:
                    break
            if not self.stop:
                self.verify()
        except Stopped:
            pass
        except Exception as e:  # noqa: BLE001
            status, error = "failed", str(e)
            self.log("error", f"Search failed: {e}", platform=None)
            traceback.print_exc()
        if self.stop:
            status = "stopped"
            self.log("warning", "Stopped by user", platform=None)
        self.current = None
        self.log("info", "Finished: " + ", ".join(f"{k} {v}" for k, v in self.counters.items()), platform=None)
        self.flush(force=True)
        self.api.finish(self.run["id"], status=status, error=error, counters=self.counters,
                        platform_results=self.platform_results, platform_status=self.platform_status,
                        archive_ids=getattr(self, "archive_ids", []))
        return status

    def crawl_platform(self, platform: str):
        self.current = platform
        self.platform_results[platform] = {"state": "running", **{k: 0 for k in COUNTERS}}
        status = {"last_attempt": now_iso()}
        crawler = CRAWLERS[platform](self.fetcher, log=lambda lvl, msg: self.log(lvl, msg, platform), include_semantic=self.cfg.include_semantic)
        budget = {"details": self.cfg.max_details_per_platform}
        failures = 0
        try:
            for profile in self.profiles:
                if platform not in (profile.get("platforms") or []):
                    continue
                for kw in profile.get("keywords") or []:
                    self.check_stop()
                    try:
                        stubs = list(crawler.search(profile, kw))
                    except (Blocked, Stopped):
                        raise
                    except Exception as e:  # noqa: BLE001
                        failures += 1
                        self.bump("errors", platform)
                        self.log("error", f"search “{kw}” failed: {e}")
                        continue
                    self.bump("discovered", platform, len(stubs))
                    for i in range(0, len(stubs), 10):
                        self.process_chunk(platform, crawler, profile, stubs[i:i + 10], budget)
            pr = self.platform_results[platform]
            pr["state"] = "partial" if failures or pr["errors"] else "ok"
            status.update(state=pr["state"], last_success=now_iso(), message=f"{pr['new']} new, {pr['discovered']} found")
            if budget["details"] <= 0:
                self.log("warning", f"detail limit ({self.cfg.max_details_per_platform} ads) reached; remaining ads are fetched next run")
        except Blocked as b:
            kind = "not permitted (robots.txt)" if b.kind == "robots_disallowed" else b.kind.replace("_", " ")
            self.platform_results[platform].update(state="blocked", message=b.message)
            status.update(state="blocked", message=f"{kind}: {b.message}")
            self.log("warning", f"Platform blocked – {kind}: {b.message}. Not bypassed; other platforms continue.")
        except Stopped:
            self.platform_results[platform]["state"] = "stopped"
            status.update(state="stopped", message="stopped by user")
            self.platform_status[platform] = status
            raise
        except Exception as e:  # noqa: BLE001
            self.platform_results[platform].update(state="error", message=str(e))
            status.update(state="error", message=str(e)[:300])
            self.bump("errors", platform)
            self.log("error", f"Platform failed: {e}")
            traceback.print_exc()
        self.platform_status[platform] = status
        self.flush(force=True)

    def process_chunk(self, platform, crawler, profile, stubs, budget):
        self.check_stop()
        # stage 1: listings already stored (by platform ID / canonical URL) need no detail request
        cands = [{"i": i, **candidate(platform, s)} for i, s in enumerate(stubs)]
        known = self.api.lookup(cands)
        touch, todo = [], []
        for c, s in zip(cands, stubs):
            srcs = [x for x in known["sources"] if x["i"] == c["i"]]
            d = source_match(c, srcs)
            if d:
                self.bump("processed", platform)
                self.count_decision(d, platform)
                touch.append({"job_id": d.job_id, "platform": platform, "platform_job_id": c["platform_job_id"], "canonical_url": c["canonical_url"]})
                continue
            if self.batch.seen(c):
                self.bump("processed", platform)
                self.bump("duplicates", platform)
                continue
            if s.get("too_old"):
                self.bump("processed", platform)
                self.bump("filtered", platform)
                continue
            todo.append(s)
        if touch:
            self.api.touch(touch)
        # stage 2: load details, extract, filter
        detailed = []
        for s in todo:
            self.check_stop()
            if budget["details"] <= 0:
                break
            budget["details"] -= 1
            try:
                job = complete(crawler.detail(s))
            except (Blocked, Stopped):
                raise
            except LookupError:
                self.bump("processed", platform)
                continue
            except Exception as e:  # noqa: BLE001
                self.bump("processed", platform)
                self.bump("errors", platform)
                self.log("error", f"ad {s.get('url')}: {e}")
                continue
            self.bump("processed", platform)
            if not job.get("title"):
                self.bump("errors", platform)
                continue
            reason = filter_reason(profile, job)
            if reason:
                self.bump("filtered", platform)
                continue
            detailed.append((s, job))
        if not detailed:
            return
        # stage 3: duplicate / repost decision against stored jobs (company+title+location, fingerprint)
        cands = [{"i": i, **candidate(platform, s, job)} for i, (s, job) in enumerate(detailed)]
        found = self.api.lookup(cands)
        imports, add_src = [], []
        pending = BatchIndex()  # duplicates inside this chunk that are not in the database yet
        for c, (s, job) in zip(cands, detailed):
            within = self.batch.seen(c)
            same_chunk = pending.seen(c)
            src = {"platform": platform, "platform_job_id": s.get("platform_job_id"), "url": s["url"], "canonical_url": c["canonical_url"],
                   "apply_url": job.get("apply_url"), "published_at": job.get("published_at")}
            if within:
                self.bump("duplicates", platform)
                add_src.append({"job_id": within, **src})
                continue
            if same_chunk is not None:
                self.bump("duplicates", platform)
                imports[same_chunk]["sources"].append(src)  # stored as an extra listing of the same job
                continue
            d = decide(c, [x for x in found["sources"] if x["i"] == c["i"]], [x for x in found["jobs"] if x["i"] == c["i"]])
            self.count_decision(d, platform)
            if d.action in ("duplicate", "skip_ignored", "skip_applied", "known"):
                if d.job_id:
                    add_src.append({"job_id": d.job_id, **src})
                    self.batch.add(c, d.job_id)
                continue
            row = self.job_row(platform, job, c, d)
            pending.add(c, len(imports))
            imports.append({"i": c["i"], "job": row, "sources": [src]})
        if add_src:
            self.api.add_sources(add_src)
        if imports:
            results = self.api.import_jobs(imports)
            by_i = {c["i"]: c for c in cands}
            for r in results:
                if r.get("id"):
                    self.batch.add(by_i[r["i"]], r["id"])
                else:  # concurrent insert of the same listing: counted as duplicate, nothing overwritten
                    self.counters["new"] -= 1
                    self.platform_results[platform]["new"] -= 1
                    self.bump("duplicates", platform)
            self.log("info", f"{sum(1 for r in results if r.get('id'))} new jobs stored")

    def count_decision(self, d: Decision, platform: str):
        key = {"new": "new", "repost": "reposted", "duplicate": "duplicates", "known": "duplicates",
               "skip_ignored": "skipped_ignored", "skip_applied": "skipped_applied"}[d.action]
        self.bump(key, platform)
        if d.action == "repost":
            self.bump("new", platform)

    def job_row(self, platform: str, job: dict, c: dict, d: Decision) -> dict:
        return {
            "title": job["title"][:500], "company": job.get("company"), "company_url": job.get("company_url"),
            "location": job.get("location"), "published_at": job.get("published_at"), "published_approx": bool(job.get("published_approx")),
            "salary_min": job.get("salary_min"), "salary_max": job.get("salary_max"), "salary_text": job.get("salary_text"),
            "experience_years": job.get("experience_years"), "experience_text": job.get("experience_text"),
            "languages": job.get("languages") or [], "employment_type": job.get("employment_type"), "workplace": job.get("workplace"),
            "description_text": job.get("description_text") or "", "description_html": job.get("description_html"),
            "description_fp": c.get("fp"), "url": job["url"], "apply_url": job.get("apply_url"), "platform": platform,
            "title_norm": c["title_norm"], "company_norm": c["company_norm"], "location_norm": c["location_norm"],
            "is_repost": d.action == "repost", "repost_of": d.job_id if d.action == "repost" else None,
            "valid_through": job.get("valid_through"), "created_run_id": self.run["id"],
        }

    def verify(self):
        """Re-checks a few stored listings that were not seen for a while; offline ads get archived."""
        ok_platforms = {p for p, r in self.platform_results.items() if r.get("state") in ("ok", "partial")}
        if not ok_platforms or self.cfg.verify_per_run <= 0:
            return
        queue = [j for j in self.api.verification_queue(self.cfg.verify_per_run) if j["platform"] in ok_platforms]
        if not queue:
            return
        self.current = None
        archive, touch = [], []
        for j in queue:
            self.check_stop()
            crawler = CRAWLERS[j["platform"]](self.fetcher)
            try:
                online = crawler.is_online(j["url"])
            except (Blocked, Stopped):
                break
            if online is False:
                archive.append(j["id"])
            elif online:
                touch.append({"job_id": j["id"], "platform": j["platform"], "platform_job_id": None, "canonical_url": canonical_url(j["url"])})
        if touch:
            self.api.touch(touch)
        self.archive_ids = archive
        self.log("info", f"Verified {len(queue)} older ads: {len(archive)} offline", platform=None)
