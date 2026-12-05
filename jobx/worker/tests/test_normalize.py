from jobx_worker.normalize import canonical_url, description_fingerprint, norm_company, norm_location, norm_title


def test_title_removes_gender_tags_and_reference_numbers():
    assert norm_title("Software-Entwickler (m/w/d)") == norm_title("Software Entwickler (w/m/d)") == "software entwickler"
    assert norm_title("Senior Python Entwickler* (29020289)") == "senior python entwickler"
    assert norm_title("Entwickler (all genders)") == "entwickler"


def test_company_removes_legal_forms():
    assert norm_company("SoftExpress GmbH") == norm_company("Softexpress") == "softexpress"
    assert norm_company("KÜS-Bundesgeschäftsstelle") == "kues bundesgeschaeftsstelle"
    assert norm_company("Müller GmbH & Co. KG") == "mueller"


def test_location_keeps_city_only():
    assert norm_location("53111 Bonn - Bonn-Zentrum") == "bonn"
    assert norm_location("Köln, Berlin") == "berlin|koeln"
    assert norm_location("Trier") == norm_location("54290 Trier") == "trier"
    assert norm_location(None) == ""


def test_canonical_url_drops_query_and_fragment():
    assert canonical_url("https://www.StepStone.de/stellenangebote--x--1-inline.html?rltr=1#top") == "https://www.stepstone.de/stellenangebote--x--1-inline.html"


def test_fingerprint_needs_enough_text():
    assert description_fingerprint("kurz") is None
    a = description_fingerprint("Wir suchen " * 40)
    assert a == description_fingerprint("wir  SUCHEN, " * 40)
