from jobx_worker.dedup import BatchIndex, decide

BASE = {"platform": "stepstone", "platform_job_id": "1", "canonical_url": "https://www.stepstone.de/a", "company_norm": "acme",
        "title_norm": "python entwickler", "location_norm": "trier", "fp": None, "published_at": "2026-11-01T00:00:00+00:00"}


def job(**kw):
    j = {"id": 10, "company_norm": "acme", "title_norm": "python entwickler", "location_norm": "trier", "status": 0,
         "ignored": False, "published_at": "2026-11-01T00:00:00+00:00", "description_fp": None}
    j.update(kw)
    return j


def test_new_when_nothing_matches():
    assert decide(BASE, [], []).action == "new"


def test_same_platform_id_is_known():
    src = [{"job_id": 10, "platform": "stepstone", "platform_job_id": "1", "canonical_url": "x", "status": 0, "ignored": False}]
    assert decide(BASE, src, []).action == "known"


def test_same_canonical_url_on_ignored_job_is_skipped():
    src = [{"job_id": 10, "platform": "stepstone", "platform_job_id": "9", "canonical_url": BASE["canonical_url"], "status": 0, "ignored": True}]
    assert decide(BASE, src, []).action == "skip_ignored"


def test_same_company_title_location_within_14_days_is_duplicate():
    d = decide({**BASE, "published_at": "2026-11-10T00:00:00+00:00"}, [], [job()])
    assert (d.action, d.job_id) == ("duplicate", 10)


def test_more_than_14_days_newer_is_repost():
    d = decide({**BASE, "published_at": "2026-11-20T00:00:00+00:00"}, [], [job()])
    assert (d.action, d.job_id) == ("repost", 10)


def test_exactly_14_days_is_still_duplicate():
    assert decide({**BASE, "published_at": "2026-11-15T00:00:00+00:00"}, [], [job()]).action == "duplicate"


def test_repost_compares_with_newest_match():
    jobs = [job(id=10, published_at="2026-09-01T00:00:00+00:00"), job(id=11, published_at="2026-11-10T00:00:00+00:00")]
    assert decide({**BASE, "published_at": "2026-11-20T00:00:00+00:00"}, [], jobs).action == "duplicate"


def test_ignored_match_is_skipped_even_when_reposted():
    d = decide({**BASE, "published_at": "2026-12-30T00:00:00+00:00"}, [], [job(ignored=True)])
    assert d.action == "skip_ignored"


def test_applied_match_is_skipped():
    assert decide(BASE, [], [job(status=2)]).action == "skip_applied"


def test_different_location_is_a_separate_job():
    assert decide({**BASE, "location_norm": "koeln"}, [], [job()]).action == "new"


def test_missing_publication_date_never_uses_import_date():
    d = decide({**BASE, "published_at": None}, [], [job(published_at=None)])
    assert d.action == "duplicate"
    d = decide({**BASE, "published_at": "2027-06-01T00:00:00+00:00"}, [], [job(published_at=None)])
    assert d.action == "duplicate"  # no repost without both publication dates


def test_fingerprint_matches_without_company():
    cand = {**BASE, "company_norm": "", "fp": "abc"}
    assert decide(cand, [], [job(company_norm="other", title_norm="other", description_fp="abc")]).action == "duplicate"


def test_cross_platform_duplicate_points_to_existing_job():
    cand = {**BASE, "platform": "kleinanzeigen", "platform_job_id": "77", "canonical_url": "https://www.kleinanzeigen.de/s-anzeige/x/77"}
    d = decide(cand, [], [job()])
    assert (d.action, d.job_id) == ("duplicate", 10)


def test_batch_index_detects_duplicates_within_a_run():
    b = BatchIndex()
    b.add(BASE, 5)
    assert b.seen({**BASE, "platform_job_id": "other", "canonical_url": "other"}) == 5
    assert b.seen({**BASE, "platform_job_id": "x", "canonical_url": "y", "location_norm": "koeln"}) is None
