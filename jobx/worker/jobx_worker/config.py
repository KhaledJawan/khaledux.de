"""Configuration from environment variables (see .env.example)."""
from __future__ import annotations

import os
import socket
from dataclasses import dataclass, field


def _float(name: str, default: float) -> float:
    try:
        return float(os.environ.get(name, default))
    except ValueError:
        return default


@dataclass
class Config:
    api_url: str = field(default_factory=lambda: os.environ.get("JOBX_API_URL", "https://www.khaledux.de/jobs/api").rstrip("/"))
    token: str = field(default_factory=lambda: os.environ.get("JOBX_WORKER_TOKEN", ""))
    worker_id: str = field(default_factory=lambda: os.environ.get("JOBX_WORKER_ID") or f"worker@{socket.gethostname()}")
    # politeness: minimum seconds between two requests to the same host (plus random jitter)
    min_interval: float = field(default_factory=lambda: _float("JOBX_MIN_INTERVAL", 3.0))
    jitter: float = field(default_factory=lambda: _float("JOBX_JITTER", 2.0))
    timeout: float = field(default_factory=lambda: _float("JOBX_TIMEOUT", 25.0))
    retries: int = field(default_factory=lambda: int(_float("JOBX_RETRIES", 2)))
    poll_seconds: float = field(default_factory=lambda: _float("JOBX_POLL_SECONDS", 20.0))
    heartbeat_seconds: float = field(default_factory=lambda: _float("JOBX_HEARTBEAT_SECONDS", 60.0))
    max_details_per_platform: int = field(default_factory=lambda: int(_float("JOBX_MAX_DETAILS", 150)))
    verify_per_run: int = field(default_factory=lambda: int(_float("JOBX_VERIFY_PER_RUN", 15)))
    user_agent: str = field(default_factory=lambda: os.environ.get(
        "JOBX_USER_AGENT", "Mozilla/5.0 (compatible; JobX/1.0; private job search; +https://www.khaledux.de)"))
    respect_robots: bool = field(default_factory=lambda: os.environ.get("JOBX_RESPECT_ROBOTS", "1") != "0")
    include_semantic: bool = field(default_factory=lambda: os.environ.get("JOBX_STEPSTONE_SEMANTIC", "0") == "1")
