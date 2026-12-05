"""Entry point.

  python -m jobx_worker run                 # long-running worker (APScheduler: heartbeat + job queue polling)
  python -m jobx_worker once                # process one pending search (if any) and exit
  python -m jobx_worker check stepstone --keyword "Softwareentwickler" --location Trier
                                            # test one crawler against its live source, no database involved
"""
from __future__ import annotations

import argparse
import json
import logging
import sys
import threading

from . import __version__
from .api import Api, ApiError
from .config import Config
from .crawlers import CRAWLERS
from .crawlers.base import complete
from .http import Blocked, Fetcher
from .runner import Run

_busy = threading.Lock()


def process_pending(api: Api, cfg: Config) -> bool:
    if not _busy.acquire(blocking=False):
        return False  # a search is already running in this worker: never two at once
    try:
        claim = api.claim()
        if not claim.get("run"):
            return False
        run = claim["run"]
        print(f"claimed search #{run['id']} ({run['trigger']})", flush=True)
        Run(api, cfg, run, claim.get("profiles") or []).execute()
        return True
    finally:
        _busy.release()


def cmd_run(cfg: Config):
    from apscheduler.schedulers.blocking import BlockingScheduler

    api = Api(cfg)
    platforms = list(CRAWLERS)

    def heartbeat():
        try:
            hb = api.heartbeat(platforms)
            if hb.get("pending"):
                threading.Thread(target=lambda: process_pending(api, cfg), daemon=True).start()
        except ApiError as e:
            print(f"heartbeat failed: {e}", flush=True)

    def poll():
        try:
            process_pending(api, cfg)
        except ApiError as e:
            print(f"poll failed: {e}", flush=True)

    heartbeat()
    sched = BlockingScheduler(timezone="UTC")
    sched.add_job(heartbeat, "interval", seconds=cfg.heartbeat_seconds, max_instances=1, coalesce=True)
    sched.add_job(poll, "interval", seconds=cfg.poll_seconds, max_instances=1, coalesce=True)
    print(f"JobX worker {__version__} ({cfg.worker_id}) polling {cfg.api_url}", flush=True)
    try:
        sched.start()
    except (KeyboardInterrupt, SystemExit):
        pass


def cmd_once(cfg: Config):
    api = Api(cfg)
    api.heartbeat(list(CRAWLERS))
    if not process_pending(api, cfg):
        print("no pending search")


def cmd_check(cfg: Config, platform: str, keyword: str, location: str | None, details: int, radius: int | None):
    """Independent live test of one crawler. Prints what was parsed; exits 2 when the source blocks."""
    def log(level, msg):
        print(f"[{level}] {msg}")

    crawler = CRAWLERS[platform](Fetcher(cfg), log=log)
    profile = {"location": location, "radius_km": radius, "max_pages": 1, "keywords": [keyword]}
    try:
        stubs = list(crawler.search(profile, keyword))
        print(f"{platform}: {len(stubs)} results for “{keyword}” in {location or 'Germany'}")
        for s in stubs[:5]:
            print("  -", s.get("platform_job_id"), s.get("title") or "", "|", s.get("url"))
        for s in stubs[:details]:
            job = complete(crawler.detail(s))
            out = {k: job.get(k) for k in ("title", "company", "company_url", "location", "published_at", "valid_through", "salary_min",
                                           "salary_max", "salary_text", "experience_years", "experience_text", "languages",
                                           "employment_type", "workplace", "url", "apply_url")}
            out["description_chars"] = len(job.get("description_text") or "")
            print(json.dumps(out, ensure_ascii=False, indent=2))
        if not stubs:
            print("no results (nothing to verify)")
        return 0
    except Blocked as b:
        print(f"BLOCKED ({b.kind}): {b.message}")
        return 2


def main(argv=None):
    logging.basicConfig(level=logging.WARNING)
    p = argparse.ArgumentParser(prog="jobx_worker")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("run")
    sub.add_parser("once")
    c = sub.add_parser("check")
    c.add_argument("platform", choices=list(CRAWLERS))
    c.add_argument("--keyword", required=True)
    c.add_argument("--location")
    c.add_argument("--radius", type=int)
    c.add_argument("--details", type=int, default=2)
    a = p.parse_args(argv)
    cfg = Config()
    if a.cmd == "run":
        cmd_run(cfg)
    elif a.cmd == "once":
        cmd_once(cfg)
    else:
        sys.exit(cmd_check(cfg, a.platform, a.keyword, a.location, a.details, a.radius))


if __name__ == "__main__":
    main()
