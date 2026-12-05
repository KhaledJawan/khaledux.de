"""Normalisation used for duplicate detection (titles, companies, locations, URLs, descriptions)."""
from __future__ import annotations

import hashlib
import re
import unicodedata
from urllib.parse import urlsplit, urlunsplit

_FOLD = str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss"})


def fold(s: str | None) -> str:
    s = (s or "").lower().translate(_FOLD)
    s = unicodedata.normalize("NFKD", s)
    return "".join(c for c in s if not unicodedata.combining(c))


_GENDER = re.compile(
    r"\(\s*(?:[mwfdxhi]\s*[/|,]\s*)+[mwfdxhi]\s*\)|\b(?:[mwfdx]\s*/\s*){1,3}[mwfdx]\b|\(\s*(?:all genders?|alle geschlechter|gn\*?|w\*?m\*?d\*?)\s*\)"
    r"|\b(?:all genders?|alle geschlechter)\b|\*(?:innen|in)\b|:innen\b|_innen\b",
    re.I,
)
_TITLE_NOISE = re.compile(r"\b(?:job|stellenangebot|stelle|ref\.?\s*nr\.?\s*\S+|kennziffer\s*\S+)\b", re.I)


def norm_title(title: str | None) -> str:
    t = _GENDER.sub(" ", title or "")
    t = re.sub(r"\(\s*\d{5,}\s*\)", " ", t)  # job reference numbers like (29020289)
    t = _TITLE_NOISE.sub(" ", fold(t))
    t = re.sub(r"[^a-z0-9+#]+", " ", t)
    return " ".join(t.split())


_LEGAL = re.compile(
    r"\b(?:gmbh|mbh|ag|se|kg|kgaa|ohg|gbr|ug|e\s?v|ev|eg|inc|llc|ltd|limited|plc|corp|co|sarl|sa|bv|nv|ab|oy|as|"
    r"haftungsbeschraenkt|holding|gruppe|group|deutschland|germany|und|and)\b"
)


def norm_company(company: str | None) -> str:
    c = fold(company)
    c = re.sub(r"[^a-z0-9]+", " ", c)
    c = _LEGAL.sub(" ", c)
    return " ".join(c.split())


def norm_location(location: str | None) -> str:
    """'53111 Bonn - Bonn-Zentrum' -> 'bonn'; 'Köln, Berlin' -> 'berlin|koeln' (sorted, unique cities)."""
    if not location:
        return ""
    parts = re.split(r"[,;/|]| oder | und | or ", location)
    out = set()
    for p in parts:
        p = p.split(" - ")[0]
        p = re.sub(r"\b\d{4,5}\b", " ", p)
        p = re.sub(r"\(.*?\)", " ", p)
        p = fold(p)
        p = re.sub(r"\b(?:bundesweit|deutschlandweit|germany|deutschland|homeoffice|home office|remote)\b", " ", p)
        p = " ".join(re.sub(r"[^a-z0-9 -]+", " ", p).split())
        if p:
            out.add(p)
    return "|".join(sorted(out))


def canonical_url(url: str) -> str:
    """Strip query string, fragment and trailing slash; lower-case scheme and host."""
    s = urlsplit(url.strip())
    path = re.sub(r"/+$", "", s.path) or "/"
    return urlunsplit(("https", s.netloc.lower().removeprefix("m."), path, "", ""))


def description_fingerprint(text: str | None) -> str | None:
    t = " ".join(re.sub(r"[^a-z0-9]+", " ", fold(text)).split())
    if len(t) < 200:  # too short to identify an ad reliably
        return None
    return hashlib.sha1(t.encode()).hexdigest()
