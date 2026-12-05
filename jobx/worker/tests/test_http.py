from jobx_worker.http import Robots, detect_block

STEPSTONE = """User-agent: *
Disallow: /*?*
Disallow: /jobs/vollzeit/
Disallow: /jobs/*?*
Allow: /jobs/*?q=*
Disallow: /jobs/*?q*&*
"""


def test_robots_wildcards_and_longest_match():
    r = Robots(STEPSTONE)
    assert r.allowed("https://www.stepstone.de/jobs/python/in-trier")
    assert not r.allowed("https://www.stepstone.de/jobs/python/in-trier?radius=30")
    assert r.allowed("https://www.stepstone.de/jobs/python?q=abc")
    assert not r.allowed("https://www.stepstone.de/jobs/python?q=abc&page=2")
    assert not r.allowed("https://www.stepstone.de/jobs/vollzeit/x")


def test_robots_disallow_all():
    assert not Robots("User-agent: *\nDisallow: /\n").allowed("https://www.linkedin.com/jobs-guest/x")


def test_robots_dollar_anchor():
    r = Robots("User-agent: *\nAllow: /?utm=a$\nDisallow: /*?utm=a\n")
    assert r.allowed("https://x.de/?utm=a")
    assert not r.allowed("https://x.de/page?utm=a")


def test_block_detection():
    assert detect_block(429, "https://x", "")[0] == "rate_limited"
    assert detect_block(401, "https://de.indeed.com/jobs", "<title>Authenticating...</title>")[0] == "bot_challenge"
    assert detect_block(200, "https://www.linkedin.com/authwall?x", "")[0] == "login_required"
    assert detect_block(200, "https://www.stepstone.de/jobs", "<html>" + "x" * 40000 + "captcha</html>") is None
    assert detect_block(403, "https://x", "nope")[0] == "access_denied"
