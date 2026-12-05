"""Client for the JobX worker API (https://www.khaledux.de/jobs/api/worker/*). The worker never holds
database credentials: it authenticates with JOBX_WORKER_TOKEN over HTTPS."""
from __future__ import annotations

import time

import requests

from . import __version__
from .config import Config


class ApiError(Exception):
    pass


class Api:
    def __init__(self, cfg: Config):
        if not cfg.token:
            raise ApiError("JOBX_WORKER_TOKEN is not set")
        self.cfg = cfg
        self.s = requests.Session()
        self.s.headers.update({"Authorization": f"Bearer {cfg.token}", "User-Agent": f"jobx-worker/{__version__}"})

    def post(self, path: str, body: dict | None = None, retries: int = 3):
        for attempt in range(retries + 1):
            try:
                r = self.s.post(f"{self.cfg.api_url}/worker/{path}", json=body or {}, timeout=60)
            except requests.RequestException as e:
                if attempt == retries:
                    raise ApiError(f"{path}: {e}") from e
                time.sleep(2 ** attempt)
                continue
            if r.status_code == 401:
                raise ApiError("The worker token was rejected (check JOBX_WORKER_TOKEN).")
            if r.status_code >= 500 and attempt < retries:
                time.sleep(2 ** attempt)
                continue
            if not r.ok:
                raise ApiError(f"{path}: HTTP {r.status_code} {r.text[:300]}")
            return r.json()

    def heartbeat(self, platforms):
        return self.post("heartbeat", {"worker_id": self.cfg.worker_id, "version": __version__, "host": self.cfg.worker_id, "platforms": platforms})

    def claim(self):
        return self.post("claim", {"worker_id": self.cfg.worker_id})

    def progress(self, run_id, **body):
        return self.post(f"runs/{run_id}/progress", body)

    def finish(self, run_id, **body):
        return self.post(f"runs/{run_id}/finish", body)

    def lookup(self, candidates):
        return self.post("lookup", {"candidates": candidates})

    def import_jobs(self, items):
        return self.post("import", {"items": items})["results"]

    def add_sources(self, sources):
        return self.post("add-sources", {"sources": sources})

    def touch(self, sources):
        return self.post("touch", {"sources": sources})

    def verification_queue(self, limit):
        return self.post("verification-queue", {"limit": limit})["jobs"]
