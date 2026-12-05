"""Runner flow with an in-memory API and crawler: import, within-run duplicates, known listings, filters."""
from jobx_worker.config import Config
from jobx_worker.runner import Run

DESC = "Wir suchen eine erfahrene Person für die Entwicklung unserer Software. " * 6


class FakeApi:
    def __init__(self):
        self.jobs, self.sources, self.progress_calls = [], [], 0

    def lookup(self, cands):
        srcs, jobs = [], []
        for c in cands:
            for s in self.sources:
                if (s["platform"] == c["platform"] and s["platform_job_id"] == c["platform_job_id"]) or s["canonical_url"] == c["canonical_url"]:
                    j = next(j for j in self.jobs if j["id"] == s["job_id"])
                    srcs.append({"i": c["i"], **s, "status": j["status"], "ignored": j["ignored"]})
            for j in self.jobs:
                if (c["company_norm"] and j["company_norm"] == c["company_norm"] and j["title_norm"] == c["title_norm"]) or (c.get("fp") and j["description_fp"] == c["fp"]):
                    jobs.append({"i": c["i"], **j})
        return {"sources": srcs, "jobs": jobs}

    def import_jobs(self, items):
        out = []
        for it in items:
            jid = len(self.jobs) + 1
            self.jobs.append({"id": jid, "status": 0, "ignored": False, **it["job"]})
            for s in it["sources"]:
                self.sources.append({**s, "job_id": jid})
            out.append({"i": it["i"], "id": jid})
        return out

    def add_sources(self, sources):
        self.sources.extend(sources)

    def touch(self, sources):
        pass

    def progress(self, run_id, **kw):
        self.progress_calls += 1
        return {"stop": False}


class FakeCrawler:
    platform = "kleinanzeigen"

    def __init__(self, ads):
        self.ads = ads

    def detail(self, stub):
        return dict(self.ads[stub["platform_job_id"]], url=stub["url"])


def stub(i):
    return {"platform_job_id": str(i), "url": f"https://www.kleinanzeigen.de/s-anzeige/x/{i}"}


def make_run():
    api = FakeApi()
    run = Run(api, Config(token="t"), {"id": 1}, [])
    run.platform_results["kleinanzeigen"] = {k: 0 for k in run.counters}
    return api, run


def ad(title, company="ACME GmbH", location="50667 Köln", **kw):
    return {"title": title, "company": company, "location": location, "description_text": DESC + title, "published_at": "2026-12-01T12:00:00+00:00", **kw}


def test_same_job_twice_in_one_chunk_is_stored_once_with_both_listings():
    api, run = make_run()
    crawler = FakeCrawler({"1": ad("Senior Entwickler (w/m/d)"), "2": ad("Senior Entwickler (m/w/d)"), "3": ad("Junior Entwickler")})
    run.process_chunk("kleinanzeigen", crawler, {}, [stub(1), stub(2), stub(3)], {"details": 10})
    assert len(api.jobs) == 2
    assert len([s for s in api.sources if s["job_id"] == 1]) == 2
    assert run.counters["new"] == 2 and run.counters["duplicates"] == 1


def test_second_run_finds_known_listings_without_detail_requests():
    api, run = make_run()
    ads = {"1": ad("Entwickler")}
    run.process_chunk("kleinanzeigen", FakeCrawler(ads), {}, [stub(1)], {"details": 10})
    _, run2 = make_run()
    run2.api = api
    budget = {"details": 10}
    run2.process_chunk("kleinanzeigen", FakeCrawler(ads), {}, [stub(1)], budget)
    assert budget["details"] == 10 and run2.counters["duplicates"] == 1 and len(api.jobs) == 1


def test_ignored_job_is_not_imported_again_from_another_listing():
    api, run = make_run()
    run.process_chunk("kleinanzeigen", FakeCrawler({"1": ad("Entwickler")}), {}, [stub(1)], {"details": 10})
    api.jobs[0]["ignored"] = True
    _, run2 = make_run()
    run2.api = api
    run2.process_chunk("kleinanzeigen", FakeCrawler({"9": ad("Entwickler (m/w/d)")}), {}, [stub(9)], {"details": 10})
    assert len(api.jobs) == 1 and run2.counters["skipped_ignored"] == 1


def test_profile_filters_count_as_filtered():
    api, run = make_run()
    run.process_chunk("kleinanzeigen", FakeCrawler({"1": ad("Praktikum Entwickler")}), {"excluded_keywords": ["praktikum"]}, [stub(1)], {"details": 10})
    assert api.jobs == [] and run.counters["filtered"] == 1


def test_repost_after_more_than_14_days():
    api, run = make_run()
    run.process_chunk("kleinanzeigen", FakeCrawler({"1": ad("Entwickler")}), {}, [stub(1)], {"details": 10})
    _, run2 = make_run()
    run2.api = api
    later = ad("Entwickler", published_at="2027-01-10T12:00:00+00:00", description_text=DESC + " neu ausgeschrieben")
    run2.process_chunk("kleinanzeigen", FakeCrawler({"5": later}), {}, [stub(5)], {"details": 10})
    assert len(api.jobs) == 2 and api.jobs[1]["is_repost"] and api.jobs[1]["repost_of"] == 1
