"""Parser tests on minimal pages with the structure observed on the live sites (December 2026)."""
import json

from jobx_worker.crawlers.kleinanzeigen import parse_detail as ka_detail, parse_results as ka_results
from jobx_worker.crawlers.stepstone import parse_detail as ss_detail, parse_results as ss_results
from jobx_worker.runner import filter_reason


def test_stepstone_results_skip_semantic_suggestions():
    state = {"searchResults": {"items": [
        {"id": 1, "section": "main", "url": "/stellenangebote--a--1-inline.html?rltr=1", "title": "A", "companyName": "C", "location": "Trier", "datePosted": "2026-11-18T10:03:07.88Z"},
        {"id": 2, "section": "regional", "url": "https://www.stepstone.de/stellenangebote--b--2-inline.html", "title": "B"},
        {"id": 3, "section": "semantic", "url": "/stellenangebote--c--3-inline.html", "title": "C"},
    ]}}
    html = f'<script>window.__PRELOADED_STATE__["app-unifiedResultlist"] = {json.dumps(state)};\n</script>'
    res = ss_results(html)
    assert [r["platform_job_id"] for r in res] == ["1", "2"]
    assert res[0]["url"] == "https://www.stepstone.de/stellenangebote--a--1-inline.html"
    assert len(ss_results(html, include_semantic=True)) == 3


def test_stepstone_detail_from_json_ld():
    ld = {"@type": "JobPosting", "title": "Dev (m/w/d)", "datePosted": "2026-11-18T10:03:07Z", "validThrough": "2026-12-18T00:00:00Z",
          "employmentType": "FULL_TIME", "hiringOrganization": {"name": "ACME GmbH", "url": "/cmp/de/acme-1/jobs.html"},
          "jobLocation": [{"address": {"addressLocality": "Trier"}}, {"address": {"addressLocality": "Köln"}}],
          "description": "<p>Mindestens 3 Jahre Berufserfahrung</p>",
          "baseSalary": {"currency": "EUR", "value": {"minValue": 50000, "maxValue": 60000, "unitText": "YEAR"}}}
    html = f'<script type="application/ld+json">{json.dumps(ld)}</script>'
    j = ss_detail(html, {"url": "https://www.stepstone.de/x"})
    assert j["company"] == "ACME GmbH" and j["location"] == "Trier, Köln" and j["employment_type"] == "full_time"
    assert j["company_url"] == "https://www.stepstone.de/cmp/de/acme-1/jobs.html"
    assert (j["salary_min"], j["salary_max"]) == (50000, 60000)
    assert j["apply_url"] is None


def test_kleinanzeigen_results_ignore_alternative_ads():
    html = """<ul id="srchrslt-adtable"><li><article data-adid="11" data-href="/s-anzeige/a/11-114-1?x=1"></article></li></ul>
    <ul id="srchrslt-adtable-altads"><li><article data-adid="22" data-href="/s-anzeige/b/22-114-1"></article></li></ul>"""
    assert [r["platform_job_id"] for r in ka_results(html)] == ["11"]
    assert ka_results(html)[0]["url"] == "https://www.kleinanzeigen.de/s-anzeige/a/11-114-1"


def test_kleinanzeigen_detail():
    html = """<h1 id="viewad-title">Senior Python Entwickler* (29020289)</h1><span id="viewad-locality">53111 Bonn - Bonn-Zentrum</span>
    <div id="viewad-extra-info"><div><span>04.12.2026</span></div></div>
    <h2 id="viewad-bizteaser--title"><a href="/pro/acme">ACME GmbH</a></h2>
    <p id="viewad-description-text">Bewerbungen bitte unter folgendem Link https://apply.example/x</p>"""
    j = ka_detail(html, {"url": "https://www.kleinanzeigen.de/s-anzeige/x/1"})
    assert j["company"] == "ACME GmbH" and j["published_at"].startswith("2026-12-04") and j["location"].startswith("53111 Bonn")


def test_profile_filters_never_exclude_on_unknown_values():
    p = {"excluded_keywords": ["Praktikum"], "workplace": ["remote"], "employment": ["full_time"], "min_salary": 60000}
    assert filter_reason(p, {"title": "Dev", "description_text": "", "workplace": None, "employment_type": None}) is None
    assert filter_reason(p, {"title": "Praktikum Dev", "description_text": ""})
    assert filter_reason(p, {"title": "Dev", "description_text": "", "workplace": "onsite"})
    assert filter_reason(p, {"title": "Dev", "description_text": "", "salary_min": 40000, "salary_max": 50000})
    assert filter_reason(p, {"title": "Dev", "description_text": "", "salary_min": 55000, "salary_max": 65000}) is None
