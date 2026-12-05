"""Rule-based extraction of structured fields from job advertisements (no AI, no guessing).

Every function returns None / empty when the advertisement does not state the value explicitly.
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timedelta, timezone

from bs4 import BeautifulSoup, Comment

# ---------------------------------------------------------------- HTML sanitising
ALLOWED_TAGS = {"p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "u", "h1", "h2", "h3", "h4", "h5", "h6",
                "a", "span", "div", "table", "thead", "tbody", "tr", "td", "th", "blockquote"}
DROP_WITH_CONTENT = {"script", "style", "iframe", "object", "embed", "template", "svg", "math", "form", "input",
                     "button", "select", "textarea", "img", "video", "audio", "noscript", "link", "meta", "head", "title"}


def sanitize_html(html: str | None) -> str | None:
    """Allow-list sanitiser: keeps structure tags, drops scripts/media/forms and every attribute
    except http(s) hrefs on links. The dashboard sanitises a second time before rendering."""
    if not html:
        return None
    soup = BeautifulSoup(html, "lxml")
    for c in soup.find_all(string=lambda s: isinstance(s, Comment)):
        c.extract()
    for tag in soup.find_all(DROP_WITH_CONTENT):
        tag.decompose()
    for tag in soup.find_all(True):
        if tag.name in ("html", "body"):
            continue
        if tag.name not in ALLOWED_TAGS:
            tag.unwrap()
            continue
        href = tag.get("href") if tag.name == "a" else None
        tag.attrs = {}
        if href and re.match(r"^https?://", href.strip(), re.I):
            tag.attrs = {"href": href.strip(), "rel": "noopener noreferrer nofollow", "target": "_blank"}
    body = soup.body or soup
    out = "".join(str(c) for c in body.contents).strip()
    return out or None


def html_to_text(html: str | None) -> str:
    if not html:
        return ""
    soup = BeautifulSoup(html, "lxml")
    for tag in soup.find_all(DROP_WITH_CONTENT):
        tag.decompose()
    for br in soup.find_all("br"):
        br.replace_with("\n")
    for li in soup.find_all("li"):
        li.insert_before("\n• ")
    for blk in soup.find_all(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "tr"]):
        blk.insert_after("\n")
    text = soup.get_text()
    text = re.sub(r"[ \t\xa0]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


# ---------------------------------------------------------------- JSON-LD
def json_ld_job(soup: BeautifulSoup) -> dict | None:
    """First schema.org JobPosting found in the page's JSON-LD blocks."""
    for tag in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(tag.string or tag.get_text() or "")
        except (json.JSONDecodeError, TypeError):
            continue
        stack = data if isinstance(data, list) else [data]
        while stack:
            d = stack.pop(0)
            if isinstance(d, dict):
                if d.get("@type") == "JobPosting" or (isinstance(d.get("@type"), list) and "JobPosting" in d["@type"]):
                    return d
                if isinstance(d.get("@graph"), list):
                    stack.extend(d["@graph"])
    return None


def parse_date(value) -> str | None:
    """ISO date/datetime or dd.mm.yyyy -> ISO 8601 UTC string."""
    if not value:
        return None
    s = str(value).strip()
    m = re.fullmatch(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", s)
    if m:
        d, mo, y = map(int, m.groups())
        try:
            return datetime(y, mo, d, 12, 0, tzinfo=timezone.utc).isoformat()
        except ValueError:
            return None
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat()


def relative_date(text: str | None, now: datetime | None = None) -> str | None:
    """'vor 3 Tagen', 'Heute', 'Gestern', '2 days ago' -> approximate ISO date (published_approx=True)."""
    if not text:
        return None
    now = now or datetime.now(timezone.utc)
    t = text.lower()
    if re.search(r"\b(heute|today|gerade|just now|vor \d+ (?:stunden?|minuten?)|\d+ (?:hours?|minutes?) ago)\b", t):
        return now.replace(microsecond=0).isoformat()
    if re.search(r"\b(gestern|yesterday)\b", t):
        return (now - timedelta(days=1)).replace(microsecond=0).isoformat()
    m = re.search(r"(?:vor|seit)\s+(\d+)\s+(tag|tagen|woche|wochen|monat|monaten)|(\d+)\+?\s+(day|days|week|weeks|month|months)\s+ago", t)
    if not m:
        return None
    n = int(m.group(1) or m.group(3))
    unit = m.group(2) or m.group(4)
    days = n * (7 if unit.startswith(("woche", "week")) else 30 if unit.startswith(("monat", "month")) else 1)
    return (now - timedelta(days=days)).replace(microsecond=0).isoformat()


# ---------------------------------------------------------------- salary
_NUMBER = r"\d{1,3}(?:[.\u202f\s]\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?"
_CUR = r"(?:€|eur(?:o)?\b)"
_KILO = r"(?:k\b|tsd\.?|tausend)"
_RANGE = re.compile(
    rf"(?P<c1>{_CUR}\s*)?(?P<a>{_NUMBER})\s*(?P<ak>{_KILO})?\s*(?P<c2>{_CUR})?\s*(?:-|–|—|bis|to)\s*"
    rf"(?P<c3>{_CUR}\s*)?(?P<b>{_NUMBER})\s*(?P<bk>{_KILO})?\s*(?P<c4>{_CUR})?", re.I)
_SINGLE = re.compile(
    rf"(?P<pre>\bab\b|\bfrom\b|\bbis zu\b|\bup to\b|\bmindestens\b|\bmin\.)?\s*(?P<c1>{_CUR}\s*)?(?P<a>{_NUMBER})\s*(?P<ak>{_KILO})?\s*(?P<c2>{_CUR})?", re.I)
_SALARY_WORDS = re.compile(r"gehalt|salary|vergütung|verguetung|lohn|brutto|gross|einkommen|bezahlung|jahresziel|ote\b", re.I)


def _to_number(raw: str, kilo: str | None) -> float | None:
    s = raw.strip()
    if re.fullmatch(r"\d{1,3}(?:[.\u202f\s]\d{3})+(?:,\d{1,2})?", s):
        s = re.sub(r"[.\u202f\s]", "", s).replace(",", ".")
    else:
        s = s.replace(",", ".")
    try:
        v = float(s)
    except ValueError:
        return None
    return v * 1000 if kilo else v


def _period(context: str) -> str | None:
    c = context.lower()
    if re.search(r"(pro|per|/|je)\s*(stunde|std\.?|h\b|hour)|stundenlohn|stundensatz|hourly|€/h|€ ?/ ?std", c):
        return "hour"
    if re.search(r"(pro|per|/|im|je)\s*(monat|mon\.?|month)|monatlich|monthly|\bmtl\.?|monatsgehalt|brutto ?/ ?monat", c):
        return "month"
    if re.search(r"(pro|per|/|im|je)\s*(jahr|year|annum)|jährlich|jaehrlich|annual|yearly|p\.\s?a\.|jahresgehalt|jahresbrutto|bruttojahres", c):
        return "year"
    return None


def parse_salary(text: str | None) -> dict:
    """Finds an explicit salary statement and returns the annual gross in EUR: {min, max, text}.
    Hourly wages keep only the wording (converting them would need assumed working hours).
    Numbers count only with a currency sign or a 'k' suffix next to salary words."""
    empty = {"min": None, "max": None, "text": None}
    if not text:
        return empty
    t = text.replace("\xa0", " ")
    candidates = []
    for m in _RANGE.finditer(t):
        has_cur = any(m.group(g) for g in ("c1", "c2", "c3", "c4"))
        ctx = t[max(0, m.start() - 70): m.end() + 50]
        if not has_cur and not ((m.group("ak") or m.group("bk")) and _SALARY_WORDS.search(ctx)):
            continue
        kilo = m.group("bk") or m.group("ak")
        a, b = _to_number(m.group("a"), m.group("ak") or kilo), _to_number(m.group("b"), kilo)
        candidates.append((m.start(), a, b, None, m.group(0), ctx))
    for m in _SINGLE.finditer(t):
        has_cur = m.group("c1") or m.group("c2")
        ctx = t[max(0, m.start() - 70): m.end() + 50]
        if not has_cur and not (m.group("ak") and _SALARY_WORDS.search(ctx)):
            continue
        if any(c[0] <= m.start("a") < c[0] + len(c[4]) for c in candidates):
            continue  # part of a range already found
        a = _to_number(m.group("a"), m.group("ak"))
        candidates.append((m.start(), a, None, (m.group("pre") or "").strip().lower(), m.group(0), ctx))
    for _, a, b, pre, matched, ctx in sorted(candidates, key=lambda c: c[0]):
        if a is None:
            continue
        lo, hi = a, b
        if b is None and pre in ("bis zu", "up to"):
            lo, hi = None, a
        values = [v for v in (lo, hi) if v is not None]
        period = _period(ctx)
        if period is None:
            if all(15000 <= v <= 400000 for v in values):
                period = "year"
            elif all(900 <= v <= 15000 for v in values) and _SALARY_WORDS.search(ctx):
                period = "month"
            else:
                continue
        if period == "hour":
            if _SALARY_WORDS.search(ctx) or re.search(r"stunde|std|hour", ctx, re.I):
                return {"min": None, "max": None, "text": " ".join(ctx.split())[:200]}
            continue
        factor = 12 if period == "month" else 1
        lo = lo * factor if lo is not None else None
        hi = hi * factor if hi is not None else None
        if any(v < 6000 or v > 600000 for v in (lo, hi) if v is not None):
            continue
        if lo is not None and hi is not None and hi < lo:
            lo, hi = hi, lo
        if lo is not None and hi is not None and lo == hi:
            hi = None
        return {"min": round(lo, 2) if lo is not None else None, "max": round(hi, 2) if hi is not None else None,
                "text": " ".join(matched.split())[:200]}
    return empty


def salary_from_ld(ld: dict | None) -> dict:
    empty = {"min": None, "max": None, "text": None}
    if not ld:
        return empty
    bs = ld.get("baseSalary") or ld.get("estimatedSalary")
    if isinstance(bs, list):
        bs = bs[0] if bs else None
    if not isinstance(bs, dict):
        return empty
    cur = bs.get("currency") or "EUR"
    if cur and cur.upper() != "EUR":
        return empty
    val = bs.get("value", bs)
    if not isinstance(val, dict):
        try:
            val = {"value": float(val)}
        except (TypeError, ValueError):
            return empty
    unit = str(val.get("unitText") or bs.get("unitText") or "YEAR").upper()
    factor = {"YEAR": 1, "MONTH": 12}.get(unit)
    if factor is None:
        return empty

    def num(x):
        try:
            return float(x) * factor
        except (TypeError, ValueError):
            return None

    lo, hi = num(val.get("minValue")), num(val.get("maxValue"))
    if lo is None and hi is None:
        lo = num(val.get("value"))
    if lo is None and hi is None:
        return empty
    return {"min": lo, "max": hi if hi != lo else None, "text": f"{lo or ''}–{hi or ''} EUR/{unit.lower()} (structured data)"}


# ---------------------------------------------------------------- experience
_WORDNUM = {"ein": 1, "einem": 1, "einjährige": 1, "zwei": 2, "drei": 3, "vier": 4, "fünf": 5, "fuenf": 5, "sechs": 6,
            "sieben": 7, "acht": 8, "neun": 9, "zehn": 10, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
            "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10}
_N = r"(\d{1,2}|" + "|".join(_WORDNUM) + r")"


def parse_experience(text: str | None) -> dict:
    """Required years of experience. 'mehrjährige Berufserfahrung' keeps only the wording (years unknown)."""
    if not text:
        return {"years": None, "text": None}
    t = text.replace("\xa0", " ")
    patterns = [
        rf"(?:mindestens|min\.|mind\.|at least|minimum(?: of)?)?\s*{_N}\s*(?:\+|-\s*{_N}|bis\s*{_N})?\s*(?:\+\s*)?(?:jahre?n?|years?)\b[^.\n]{{0,40}}?(?:berufserfahrung|erfahrung|berufspraxis|praxiserfahrung|experience)",
        rf"(?:berufserfahrung|erfahrung|experience)[^.\n]{{0,25}}?(?:von|of)\s*(?:mindestens|at least)?\s*{_N}\s*(?:\+|-\s*{_N})?\s*(?:jahre?n?|years?)",
    ]
    for p in patterns:
        m = re.search(p, t, re.I)
        if m:
            raw = next(g for g in m.groups() if g)
            years = int(raw) if raw.isdigit() else _WORDNUM.get(raw.lower())
            if years is not None and 0 < years <= 25:
                return {"years": years, "text": " ".join(m.group(0).split())[:160]}
    m = re.search(r"(mehrjährige|langjährige|einschlägige|erste|several years of|extensive)\s+(?:\w+\s+){0,2}?(berufserfahrung|erfahrung|berufspraxis|experience)", t, re.I)
    if m:
        return {"years": None, "text": " ".join(m.group(0).split())[:160]}
    return {"years": None, "text": None}


# ---------------------------------------------------------------- languages
LANGS = {
    "de": r"deutsch(?:kenntnisse|e sprache|e sprachkenntnisse)?|german",
    "en": r"englisch(?:kenntnisse)?|english",
    "fr": r"französisch(?:kenntnisse)?|franzoesisch|french",
    "es": r"spanisch(?:kenntnisse)?|spanish",
    "it": r"italienisch(?:kenntnisse)?|italian",
    "nl": r"niederländisch(?:kenntnisse)?|holländisch|dutch",
    "pl": r"polnisch(?:kenntnisse)?|polish",
    "tr": r"türkisch(?:kenntnisse)?|turkish",
    "ar": r"arabisch(?:kenntnisse)?|arabic",
    "fa": r"persisch|farsi|dari|persian",
    "ru": r"russisch(?:kenntnisse)?|russian",
}
_QUAL = (r"kenntnisse|sprachkenntnisse|in wort und schrift|fließend|fliessend|verhandlungssicher|sehr gut|gut|"
         r"muttersprach|grundkenntnisse|skills|fluent|fluency|proficien|business|level|niveau|[abc][12]\b|native")
_CEFR = re.compile(r"\b([ABC][12])\b")
_LEVEL_WORDS = re.compile(r"(verhandlungssicher\w*|fließend\w*|fliessend\w*|sehr gute\w*|gute\w*|grundkenntnisse|muttersprach\w*|"
                          r"fluent|business fluent|native|good|very good|basic)", re.I)


def _clause(text: str, start: int, end: int) -> str:
    """The clause around a match: bounded by sentence marks, bullets, commas and 'und/and/sowie'."""
    seps = re.compile(r"[.;:\n•·,()]|\bund\b|\band\b|\bsowie\b|\boder\b", re.I)
    left = 0
    for m in seps.finditer(text, max(0, start - 80), start):
        left = m.end()
    right_m = seps.search(text, end, end + 80)
    right = right_m.start() if right_m else min(len(text), end + 80)
    # a CEFR level in brackets right after the language belongs to it: "Deutschkenntnisse (C1)"
    tail = re.match(r"\s*\(\s*(?:niveau\s*|level\s*)?([ABC][12])", text[end:end + 25], re.I)
    return text[max(left, start - 80):right] + (f" {tail.group(1).upper()}" if tail else "")


def parse_languages(text: str | None) -> list[dict]:
    if not text:
        return []
    out = []
    for code, pat in LANGS.items():
        for m in re.finditer(rf"\b(?:{pat})\b", text, re.I):
            if code == "de" and re.fullmatch(r"deutsch", m.group(0), re.I) and re.match(r"(?:land|e\b|en\b|er\b|es\b)", text[m.end(): m.end() + 4], re.I):
                continue
            clause = _clause(text, m.start(), m.end())
            after = text[m.end(): m.end() + 30]
            if re.match(r"\s+(?:in wort und schrift|fließend|fliessend|verhandlungssicher)", after, re.I):
                clause += " " + after
            if not re.search(_QUAL, clause, re.I) and not re.search(r"kenntnisse|skills", m.group(0), re.I):
                continue
            cefr = _CEFR.search(clause)
            word = _LEVEL_WORDS.search(clause)
            label = f"{word.group(0)} {m.group(0)}" if word and word.start() < clause.lower().find(m.group(0).lower()) else m.group(0)
            out.append({"lang": code, "level": cefr.group(1) if cefr else None, "text": " ".join(label.split())[:80]})
            break
    return out


# ---------------------------------------------------------------- employment type, workplace
LD_EMPLOYMENT = {"FULL_TIME": "full_time", "PART_TIME": "part_time", "CONTRACTOR": "contract", "TEMPORARY": "temporary",
                 "INTERN": "internship", "PER_DIEM": "temporary", "VOLUNTEER": None, "OTHER": None}


def employment_type(ld_value=None, text: str | None = None) -> str | None:
    vals = ld_value if isinstance(ld_value, list) else [ld_value] if ld_value else []
    mapped = [LD_EMPLOYMENT.get(str(v).upper()) for v in vals]
    mapped = [m for m in mapped if m]
    if mapped:
        return mapped[0]
    t = (text or "").lower()
    rules = [("working_student", r"werkstudent|working student"), ("apprenticeship", r"\bausbildung\b|azubi|auszubildende"),
             ("internship", r"praktikum|praktikant|internship|\bintern\b"), ("mini_job", r"minijob|mini-job|450|520|538|556 ?€-?(?:basis|job)"),
             ("freelance", r"freiberuf|freelance|freie mitarbeit"), ("part_time", r"\bteilzeit\b|part[- ]time"),
             ("full_time", r"\bvollzeit\b|full[- ]time")]
    for key, pat in rules:
        if re.search(pat, t):
            return key
    return None


def workplace(ld: dict | None = None, text: str | None = None, flag: str | None = None) -> str | None:
    if ld and str(ld.get("jobLocationType", "")).upper() == "TELECOMMUTE":
        return "remote"
    f = (flag or "").lower()
    if f in ("remote", "full_remote", "fully_remote"):
        return "remote"
    if f in ("hybrid", "partial", "partly"):
        return "hybrid"
    t = (text or "").lower()
    if re.search(r"(100\s*%|vollständig|komplett|fully|full|ausschließlich)[ -]*(remote|home ?office|mobil)|remote[- ]first|\bremote only\b", t):
        return "remote"
    if re.search(r"hybrid|teilweise (?:remote|home ?office|mobil)|home ?office (?:möglich|tage|anteil)|mobiles arbeiten|\d+ tage? (?:home ?office|remote|mobil)", t):
        return "hybrid"
    if re.search(r"\b(?:kein home ?office|vor ort|präsenz|on[- ]site|onsite)\b", t):
        return "onsite"
    return None


def first_apply_link(text: str | None) -> str | None:
    """An explicit application link in the description (e.g. 'Bewerbungen bitte unter folgendem Link ... https://...')."""
    if not text:
        return None
    for m in re.finditer(r"https?://[^\s<>\"')\]]+", text):
        ctx = text[max(0, m.start() - 160): m.start()].lower()
        if re.search(r"bewerb|apply|application", ctx):
            return m.group(0).rstrip(".,;")
    return None
