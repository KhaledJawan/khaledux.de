"""Polite HTTP client: robots.txt compliance, per-host rate limiting, bounded retries and detection of
CAPTCHAs, bot challenges, login walls and rate limits. Detected blocks are reported, never bypassed."""
from __future__ import annotations

import random
import re
import threading
import time
from urllib.parse import urlsplit

import requests

from .config import Config


class Blocked(Exception):
    """The source refused automated access (CAPTCHA, challenge, login wall, rate limit, robots.txt)."""

    def __init__(self, platform: str, kind: str, message: str):
        super().__init__(message)
        self.platform, self.kind, self.message = platform, kind, message


class Stopped(Exception):
    """The user pressed Stop in the dashboard."""


CHALLENGE_MARKERS = [
    (re.compile(r"captcha|g-recaptcha|hcaptcha|px-captcha|perimeterx|datadome|geo\.captcha-delivery", re.I), "captcha"),
    (re.compile(r"cf-chl|challenge-platform|just a moment\.\.\.|checking your browser|cf_chl_opt", re.I), "bot_challenge"),
    (re.compile(r"<title>\s*(?:authenticating|security check|access denied|attention required|verify you are human)", re.I), "bot_challenge"),
    (re.compile(r"/authwall|/checkpoint/|uas/login|m-einloggen\.html\?targetUrl=%2Fs-jobs|please (?:log ?in|sign ?in) to continue", re.I), "login_required"),
]


def detect_block(status: int, url: str, text: str) -> tuple[str, str] | None:
    head = text[:20000]
    if status == 429:
        return "rate_limited", "HTTP 429 Too Many Requests"
    for rx, kind in CHALLENGE_MARKERS:
        if rx.search(url) or (status in (401, 403, 503) or len(text) < 30000) and rx.search(head):
            return kind, f"HTTP {status}: {kind.replace('_', ' ')} detected"
    if status in (401, 403):
        return "access_denied", f"HTTP {status}: access denied"
    return None


# ---------------------------------------------------------------- robots.txt (Google-style matching)
class Robots:
    """Parses the rules for `User-agent: *` (and our own token) with * and $ wildcards and longest-match
    precedence, as described in RFC 9309."""

    def __init__(self, text: str, agent: str = "jobx"):
        self.rules: list[tuple[bool, re.Pattern, int]] = []
        groups, current, in_rules = {}, [], False
        for raw in text.splitlines():
            line = raw.split("#", 1)[0].strip()
            if ":" not in line:
                continue
            key, val = (x.strip() for x in line.split(":", 1))
            key = key.lower()
            if key == "user-agent":
                if in_rules:
                    current, in_rules = [], False
                current.append(val.lower())
                for a in current:
                    groups.setdefault(a, [])
            elif key in ("allow", "disallow"):
                in_rules = True
                for a in current:
                    groups.setdefault(a, []).append((key == "allow", val))
        chosen = next((groups[a] for a in groups if a != "*" and a in agent.lower()), groups.get("*", []))
        for allow, path in chosen:
            if not path:
                continue
            rx = re.escape(path).replace(r"\*", ".*")
            if rx.endswith(r"\$"):
                rx = rx[:-2] + "$"
            self.rules.append((allow, re.compile(rx), len(path)))

    def allowed(self, url: str) -> bool:
        s = urlsplit(url)
        path = (s.path or "/") + (f"?{s.query}" if s.query else "")
        best = None
        for allow, rx, length in self.rules:
            if rx.match(path) and (best is None or length > best[1] or (length == best[1] and allow)):
                best = (allow, length)
        return True if best is None else best[0]


class Fetcher:
    def __init__(self, cfg: Config, stop_check=None):
        self.cfg = cfg
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": cfg.user_agent,
            "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
            "Accept-Language": "de-DE,de;q=0.9,en;q=0.7",
        })
        self.last: dict[str, float] = {}
        self.robots: dict[str, Robots | None] = {}
        self.lock = threading.Lock()
        self.stop_check = stop_check or (lambda: False)
        self.requests = 0

    def _wait(self, host: str):
        delay = self.cfg.min_interval + random.uniform(0, self.cfg.jitter)
        while True:
            if self.stop_check():
                raise Stopped()
            remaining = self.last.get(host, 0) + delay - time.monotonic()
            if remaining <= 0:
                break
            time.sleep(min(remaining, 1.0))
        self.last[host] = time.monotonic()

    def robots_for(self, url: str) -> Robots | None:
        s = urlsplit(url)
        base = f"{s.scheme}://{s.netloc}"
        if base not in self.robots:
            try:
                self._wait(s.netloc)
                r = self.session.get(base + "/robots.txt", timeout=self.cfg.timeout)
                self.robots[base] = Robots(r.text) if r.status_code == 200 else None
            except requests.RequestException:
                self.robots[base] = None
        return self.robots[base]

    def check_robots(self, platform: str, url: str):
        if not self.cfg.respect_robots:
            return
        rb = self.robots_for(url)
        if rb is not None and not rb.allowed(url):
            u = urlsplit(url)
            raise Blocked(platform, "robots_disallowed", f"robots.txt of {u.netloc} does not allow {u.path}{'?' + u.query if u.query else ''}")

    def get(self, platform: str, url: str, *, params=None, expect_json=False) -> requests.Response:
        full = requests.Request("GET", url, params=params).prepare().url
        self.check_robots(platform, full)
        host = urlsplit(full).netloc
        last_exc = None
        for attempt in range(self.cfg.retries + 1):
            self._wait(host)
            try:
                r = self.session.get(full, timeout=self.cfg.timeout, allow_redirects=True)
            except requests.RequestException as e:
                last_exc = e
                time.sleep(2 * (attempt + 1))
                continue
            self.requests += 1
            text = "" if expect_json else r.text
            block = detect_block(r.status_code, r.url, text)
            if block:
                raise Blocked(platform, block[0], f"{block[1]} ({urlsplit(r.url).netloc})")
            if r.status_code >= 500:
                last_exc = requests.HTTPError(f"HTTP {r.status_code}")
                time.sleep(3 * (attempt + 1))
                continue
            return r
        raise last_exc or RuntimeError("request failed")
