from datetime import datetime, timezone

from jobx_worker.extract import (employment_type, first_apply_link, parse_date, parse_experience, parse_languages,
                                 parse_salary, relative_date, salary_from_ld, sanitize_html, workplace)


def test_salary_range_per_year():
    s = parse_salary("Gehalt: 55.000 € - 65.000 € brutto im Jahr")
    assert (s["min"], s["max"]) == (55000, 65000)


def test_salary_variants():
    assert (parse_salary("Gehalt 3.500 - 4.000 EUR/Monat")["min"], parse_salary("Gehalt 3.500 - 4.000 EUR/Monat")["max"]) == (42000, 48000)
    assert parse_salary("Vergütung 60-70k p.a.")["max"] == 70000
    s = parse_salary("bis zu 70.000 EUR")
    assert (s["min"], s["max"]) == (None, 70000)
    assert parse_salary("Gehaltsspanne: 48.000,00 € – 58.000,00 €")["min"] == 48000


def test_no_salary_is_invented():
    for t in ["Firmensitz 54290 Trier, 120 Mitarbeitende", "Wir haben 3 Standorte und 500 Mitarbeiter", "Seit 1998 am Markt", ""]:
        assert parse_salary(t) == {"min": None, "max": None, "text": None}


def test_hourly_wage_keeps_text_only():
    s = parse_salary("Stundenlohn 15 € pro Stunde")
    assert s["min"] is None and s["max"] is None and "15" in s["text"]


def test_structured_salary():
    ld = {"baseSalary": {"currency": "EUR", "value": {"minValue": 4000, "maxValue": 5000, "unitText": "MONTH"}}}
    assert (salary_from_ld(ld)["min"], salary_from_ld(ld)["max"]) == (48000, 60000)
    assert salary_from_ld({"baseSalary": {"currency": "USD", "value": {"value": 1}}})["min"] is None


def test_experience():
    assert parse_experience("Mindestens 3 Jahre Berufserfahrung in Python")["years"] == 3
    assert parse_experience("5+ years of experience")["years"] == 5
    assert parse_experience("Berufserfahrung von mindestens zwei Jahren")["years"] == 2
    e = parse_experience("mehrjährige Berufserfahrung")
    assert e["years"] is None and e["text"] == "mehrjährige Berufserfahrung"
    assert parse_experience("Wir sind seit 25 Jahren am Markt") == {"years": None, "text": None}


def test_languages_with_levels_per_clause():
    langs = parse_languages("Sehr gute Deutschkenntnisse (C1) und gute Englischkenntnisse.")
    assert [(l["lang"], l["level"]) for l in langs] == [("de", "C1"), ("en", None)]
    assert parse_languages("Ein deutsches Unternehmen mit Sitz in Deutschland.") == []
    assert parse_languages("Deutsch in Wort und Schrift")[0]["lang"] == "de"


def test_employment_and_workplace():
    assert employment_type(["FULL_TIME"]) == "full_time"
    assert employment_type(None, "Werkstudent (m/w/d) Softwareentwicklung") == "working_student"
    assert employment_type(None, "nichts dazu") is None
    assert workplace({"jobLocationType": "TELECOMMUTE"}) == "remote"
    assert workplace(None, "2 Tage Homeoffice pro Woche") == "hybrid"
    assert workplace(None, "100% remote") == "remote"
    assert workplace(None, "Ein schönes Büro") is None


def test_dates():
    assert parse_date("04.12.2026").startswith("2026-12-04")
    assert parse_date("2026-11-18T10:03:07.88Z").startswith("2026-11-18T10:03:07")
    assert parse_date("garbage") is None
    now = datetime(2026, 12, 5, tzinfo=timezone.utc)
    assert relative_date("vor 3 Tagen", now).startswith("2026-12-02")
    assert relative_date("irgendwann", now) is None


def test_sanitizer_removes_scripts_and_attributes():
    out = sanitize_html('<p onclick="x()">Hi<script>alert(1)</script><a href="javascript:alert(1)">x</a>'
                        '<a href="https://ok.example/apply" style="c">ok</a><img src=x onerror=y><iframe src="//e"></iframe></p>')
    assert "script" not in out and "onclick" not in out and "javascript" not in out and "img" not in out and "iframe" not in out
    assert 'href="https://ok.example/apply"' in out


def test_apply_link_only_near_application_wording():
    assert first_apply_link("Bewerbungen bitte unter folgendem Link: https://hy.hokify.de/abc.") == "https://hy.hokify.de/abc"
    assert first_apply_link("Mehr über uns: https://example.com") is None
