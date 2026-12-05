// node --test jobx/web/test — live search modules (jobx/api/search), synthetic HTML only (no network)
import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalUrl, descriptionFingerprint, normCompany, normLocation, normTitle } from "../../api/search/normalize.mjs";
import { decide, REPOST_DAYS } from "../../api/search/dedup.mjs";
import { complete, parseLanguages, parseSalary, relativeDate, sanitizeHtml } from "../../api/search/extract.mjs";
import { detectBlock, parseRobots } from "../../api/search/net.mjs";
import { indeedCard, jsonObjectAt, parseArbeitsagenturResults, parseKleinanzeigenResults, parseStepStoneResults, slug } from "../../api/search/platforms.mjs";

// ---------------------------------------------------------------- normalisation
test("normalisation removes gender tags, legal forms and postcodes", () => {
  assert.equal(normTitle("Softwareentwickler (m/w/d)"), normTitle("Softwareentwickler (w/m/d)"));
  assert.equal(normTitle("Software-Entwickler:innen"), "software entwickler");
  assert.equal(normCompany("Müller & Söhne GmbH"), normCompany("Mueller & Soehne"));
  assert.equal(normLocation("54290 Trier"), "trier");
  assert.equal(normLocation("Köln, Bonn"), normLocation("Bonn / Köln"));
  assert.equal(canonicalUrl("https://M.Example.de/a/b/?x=1#y"), "https://example.de/a/b");
});

test("description fingerprint ignores formatting, needs enough text", async () => {
  const body = "Wir suchen eine erfahrene Person für die Entwicklung unserer Software. ".repeat(5);
  assert.equal(await descriptionFingerprint("zu kurz"), null);
  assert.equal(await descriptionFingerprint(body), await descriptionFingerprint(body.toUpperCase().replace(/\. /g, ".\n\n")));
});

// ---------------------------------------------------------------- dedup ("already added")
const cand = (o = {}) => ({ platform: "stepstone", platform_job_id: "1", canonical_url: "https://www.stepstone.de/a", title_norm: "dev", company_norm: "acme", location_norm: "trier", fp: null, published_at: "2026-12-01", ...o });

test("same listing is recognised, including ignored and applied jobs", () => {
  const src = { platform: "stepstone", platform_job_id: "1", canonical_url: "x", job_id: 7, status: 1, ignored: false };
  assert.deepEqual(decide(cand(), [src], []), { action: "known", job_id: 7 });
  assert.equal(decide(cand(), [{ ...src, ignored: true }], []).action, "skip_ignored");
  assert.equal(decide(cand(), [{ ...src, status: 2 }], []).action, "skip_applied");
  assert.equal(decide(cand({ platform_job_id: "2", canonical_url: "x" }), [src], []).action, "known"); // same URL
});

test("same job on another platform is a duplicate, an old one a repost", () => {
  const job = { id: 3, title_norm: "dev", company_norm: "acme", location_norm: "trier", status: 1, ignored: false, published_at: "2026-11-28" };
  assert.deepEqual(decide(cand({ platform: "kleinanzeigen" }), [], [job]), { action: "duplicate", job_id: 3 });
  const later = new Date(Date.parse(job.published_at) + (REPOST_DAYS + 1) * 86400000).toISOString();
  assert.deepEqual(decide(cand({ published_at: later }), [], [job]), { action: "repost", job_id: 3 });
  assert.equal(decide(cand({ location_norm: "koeln" }), [], [job]).action, "new");
  assert.equal(decide(cand(), [], [{ ...job, status: 2 }]).action, "skip_applied");
});

// ---------------------------------------------------------------- extraction
test("salary: yearly, monthly, k-values; unrelated numbers ignored", () => {
  assert.deepEqual([parseSalary("Gehalt von 80000 bis 110000 €").min, parseSalary("Gehalt von 80000 bis 110000 €").max], [80000, 110000]);
  assert.equal(parseSalary("3.500 € brutto pro Monat").min, 42000);
  assert.equal(parseSalary("Jahresgehalt 60k - 70k").max, 70000);
  assert.equal(parseSalary("Wir haben 250 Mitarbeitende und 12 Standorte").min, null);
});

test("languages are found only as requirements", () => {
  const l = parseLanguages("Sehr gute Deutschkenntnisse (C1) und gute Englischkenntnisse");
  assert.deepEqual(l.map((x) => [x.lang, x.level]), [["de", "C1"], ["en", null]]);
  assert.deepEqual(parseLanguages("Unser Standort in Deutschland wächst."), []);
});

test("sanitizer removes scripts, handlers and javascript: links", () => {
  const out = sanitizeHtml('<p onclick="x()">Hi<script>alert(1)</script><a href="javascript:alert(1)">a</a><img src=x onerror=y></p>');
  assert.ok(!/script|onclick|onerror|javascript:|<img/i.test(out), out);
  assert.match(out, /<p>Hi/);
});

test("relative dates and complete()", () => {
  const now = Date.parse("2026-12-05T10:00:00Z");
  assert.equal(relativeDate("Gestern", now).slice(0, 10), "2026-12-04");
  const j = complete({ title: "Dev", description_html: "<p>Vollzeit, hybrid (2 Tage Homeoffice). 3 Jahre Berufserfahrung. 55.000 € pro Jahr.</p>" });
  assert.equal(j.employment_type, "full_time");
  assert.equal(j.salary_min, 55000);
  assert.equal(j.experience_years, 3);
});

// ---------------------------------------------------------------- robots.txt and block detection
test("robots.txt: longest match wins, wildcards and $ are supported", () => {
  const r = parseRobots("User-agent: *\nDisallow: /jobs/*?\nDisallow: /*r5$\nAllow: /jobs/\nDisallow: /\n");
  assert.ok(r.allowed("https://x.de/jobs/dev/in-trier"));
  assert.ok(!r.allowed("https://x.de/jobs/dev/in-trier?radius=30"));
  assert.ok(!r.allowed("https://x.de/s-jobs/trier/r5"));
  assert.ok(!r.allowed("https://x.de/profile"));
  assert.ok(!parseRobots("User-agent: *\nDisallow: /\n").allowed("https://x.de/anything"));
});

test("captcha, bot challenge, login wall and rate limits are reported", () => {
  assert.equal(detectBlock(403, "https://x/", "<div class=g-recaptcha>")[0], "captcha");
  assert.equal(detectBlock(503, "https://x/", "<title>Just a moment...</title>")[0], "bot challenge");
  assert.equal(detectBlock(200, "https://x/authwall?x", "")[0], "login required");
  assert.equal(detectBlock(429, "https://x/", "")[0], "rate limited");
  assert.equal(detectBlock(403, "https://x/", "nope")[0], "access denied");
  assert.equal(detectBlock(200, "https://x/", "<html>" + "a".repeat(40000) + "captcha</html>"), null);
});

// ---------------------------------------------------------------- result page parsers
test("StepStone result page: embedded state, main/regional sections only", () => {
  const state = { searchResults: { items: [
    { id: 1, url: "/stellenangebote--Dev-Trier-Acme--1-inline.html?x=1", title: "Dev {m/w/d}", companyName: "Acme", location: "Trier", datePosted: "2026-12-01T08:00:00Z", textSnippet: 'say "hi"', section: "main" },
    { id: 2, url: "/b", title: "Ad", section: "sponsored" },
    { id: 3, url: "/c", title: "Near", section: "regional" },
  ] } };
  const html = `<script>window.__PRELOADED_STATE__["app-unifiedResultlist"] = ${JSON.stringify(state)};window.x={}</script>`;
  const r = parseStepStoneResults(html);
  assert.deepEqual(r.map((x) => x.platform_job_id), ["1", "3"]);
  assert.equal(r[0].url, "https://www.stepstone.de/stellenangebote--Dev-Trier-Acme--1-inline.html");
  assert.equal(r[0].snippet, 'say "hi"');
  assert.equal(parseStepStoneResults("<html>other page</html>"), null);
  assert.equal(jsonObjectAt('{"a":"}{","b":{"c":1}} tail', 0), '{"a":"}{","b":{"c":1}}');
  assert.equal(slug("Köln Süd/Entwickler"), "koeln-sued-entwickler");
});

test("Kleinanzeigen result page: ads only, no alternative ads", () => {
  const ad = (id, title, extra = "") => `<article class="aditem" data-adid="${id}" data-href="/s-anzeige/x/${id}-102-1"><div>
    <span>50667 Köln</span><span>Gestern, 10:00</span>${extra}</div><h2><a href="/s-anzeige/x/${id}">${title}</a></h2><p>Kurzer Text &amp; mehr</p></article>`;
  const html = `<ul id="srchrslt-adtable">${ad(11, "Entwickler (m/w/d)", '<a title="Zum shop Acme GmbH">x</a>')}${ad(12, "Admin")}</ul>
    <ul id="srchrslt-adtable-altads">${ad(13, "Elsewhere")}</ul>`;
  const r = parseKleinanzeigenResults(html);
  assert.deepEqual(r.map((x) => x.platform_job_id), ["11", "12"]);
  assert.equal(r[0].url, "https://www.kleinanzeigen.de/s-anzeige/x/11-102-1");
  assert.equal(r[0].company, "Acme GmbH");
  assert.equal(r[0].location, "50667 Köln");
  assert.equal(r[0].snippet, "Kurzer Text & mehr");
  assert.equal(r[0].published_approx, true);
  assert.deepEqual(parseKleinanzeigenResults("<html></html>"), []);
});

test("Arbeitsagentur results: reference number, place, distance", () => {
  const r = parseArbeitsagenturResults({ stellenangebote: [
    { refnr: "10001-1234-S", titel: "Softwareentwickler (m/w/d)", beruf: "Softwareentwickler/in", arbeitgeber: "Acme GmbH",
      arbeitsort: { plz: "54290", ort: "Trier", entfernung: "12" }, aktuelleVeroeffentlichungsdatum: "2026-12-01", externeUrl: "https://acme.example/jobs/1" },
    { titel: "no reference number" },
  ] });
  assert.equal(r.length, 1);
  assert.equal(r[0].url, "https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1234-S");
  assert.equal(r[0].location, "54290 Trier");
  assert.equal(r[0].distance_km, 12);
  assert.equal(r[0].published_at.slice(0, 10), "2026-12-01");
  assert.deepEqual(parseArbeitsagenturResults({}), []);
});

test("Indeed card: saved from the search result (ad pages are disallowed by robots.txt)", () => {
  const r = indeedCard({ jobkey: "ab12", displayTitle: "Android Developer", company: "Acme &amp; Co", formattedLocation: "80333 München",
    pubDate: Date.parse("2026-12-04T08:00:00Z"), snippet: "<ul><li>Kotlin</li><li>Jetpack Compose</li></ul>",
    extractedSalary: { min: 4000, max: 5000, type: "MONTHLY" }, remoteLocation: false, jobTypes: ["Vollzeit"] });
  assert.equal(r.url, "https://de.indeed.com/viewjob?jk=ab12");
  assert.equal(r.company, "Acme & Co");
  assert.equal(r.snippet, "Kotlin Jetpack Compose");
  assert.deepEqual([r.salary_min, r.salary_max], [48000, 60000]);
  assert.equal(r.published_approx, false);
});
