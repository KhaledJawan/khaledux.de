// Live search per platform (list pages only) and ad details for "Add". See JOBX_DNA.md §3 for the rules.
import { politeFetch, Blocked } from "./net.mjs";
import { decodeEntities, jsonLdJob, parseDate, relativeDate, salaryFromLd, employmentType, workplace } from "./extract.mjs";

export const slug = (t) => String(t ?? "").toLowerCase().replace(/[äöüß]/g, (c) => ({ "ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss" })[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const text = (h) => decodeEntities(String(h ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------- StepStone
const SS = "https://www.stepstone.de";
const SS_MARK = /__PRELOADED_STATE__\[\s*["']app-unifiedResultlist["']\s*\]\s*=\s*/;

/** Returns the JSON object literal starting at `start` (brace matching that skips strings). */
export function jsonObjectAt(src, start) {
  if (src[start] !== "{") return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return src.slice(start, i + 1);
  }
  return null;
}

export function parseStepStoneResults(html) {
  const m = SS_MARK.exec(html);
  if (!m) return null;
  const json = jsonObjectAt(html, m.index + m[0].length);
  if (!json) return null;
  const items = JSON.parse(json)?.searchResults?.items || [];
  return items.filter((it) => (it.section === "main" || it.section === "regional") && it.id && it.url).map((it) => ({
    platform: "stepstone", platform_job_id: String(it.id), url: new URL(it.url.split("?")[0], SS).href,
    title: it.title || null, company: it.companyName || null, location: it.location || null,
    published_at: parseDate(it.datePosted), snippet: (it.textSnippet || "").slice(0, 300), work_from_home: it.workFromHome || null,
  }));
}

export function parseStepStoneDetail(html, stub) {
  const ld = jsonLdJob(html) || {};
  const org = ld.hiringOrganization || {};
  const locs = Array.isArray(ld.jobLocation) ? ld.jobLocation : ld.jobLocation ? [ld.jobLocation] : [];
  const cities = [...new Set(locs.map((l) => l?.address?.addressLocality).filter(Boolean))];
  const sal = salaryFromLd(ld);
  const wfh = String(stub.work_from_home || "").toLowerCase();
  return {
    title: ld.title || stub.title, company: org.name || stub.company,
    company_url: org.sameAs || (org.url ? new URL(org.url, SS).href : null),
    location: cities.join(", ") || stub.location, published_at: parseDate(ld.datePosted) || stub.published_at,
    valid_through: parseDate(ld.validThrough), description_html: ld.description || null,
    salary_min: sal.min, salary_max: sal.max, salary_text: sal.text, employment_type: employmentType(ld.employmentType),
    workplace: workplace(ld, null, wfh.includes("full") ? "remote" : wfh === "partial" || wfh === "hybrid" ? "hybrid" : null),
    url: stub.url, apply_url: null, // applications happen on the StepStone ad page itself
  };
}

async function searchStepStone(q) {
  // robots.txt allows /jobs/<keyword>/in-<city> without query parameters only (first result page)
  const url = `${SS}/jobs/${slug(q.keyword)}${q.location ? `/in-${slug(q.location)}` : ""}`;
  const r = await politeFetch("stepstone", url);
  if (r.status === 404) return { results: [], note: "StepStone has no result page for this keyword/location." };
  const results = parseStepStoneResults(r.text);
  if (!results) {
    const title = text((r.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]).slice(0, 80);
    throw new Error(`StepStone result page has an unknown structure (HTTP ${r.status}, ${r.text.length} bytes${title ? `, "${title}"` : ""})`);
  }
  const where = q.location ? `StepStone's own area around ${q.location}${q.radius ? " (StepStone's robots.txt allows no distance setting)" : ""}` : "all of Germany";
  return { results, note: `${where}; first result page only (up to 25 ads).` };
}

// ---------------------------------------------------------------- Kleinanzeigen
const KA = "https://www.kleinanzeigen.de";

export function parseKleinanzeigenResults(html) {
  const s = html.indexOf('id="srchrslt-adtable"');
  if (s < 0) return [];
  let e = html.indexOf('id="srchrslt-adtable-altads"', s);
  if (e < 0) e = html.length;
  const block = html.slice(s, e), out = [];
  const parts = block.split(/<article\b/).slice(1);
  for (const p of parts) {
    const id = (p.match(/data-adid="(\d+)"/) || [])[1];
    const href = (p.match(/data-href="([^"]+)"/) || [])[1];
    if (!id || !href) continue;
    const body = p.split("</article>")[0];
    const title = text((body.match(/<h[23][^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/) || [])[1]);
    const spans = [...body.matchAll(/<span[^>]*>([^<]{2,120})<\/span>/g)].map((m) => text(m[1]));
    const location = spans.find((x) => /^\d{5}\s/.test(x) || /[A-Za-zÄÖÜäöü]/.test(x)) || null;
    const dateText = spans.find((x) => /^(heute|gestern)\b|^\d{2}\.\d{2}\.\d{4}$/i.test(x)) || null;
    const company = (body.match(/title="Zum shop ([^"]+)"/) || [])[1] || null;
    const snippet = text((body.match(/<\/h[23]>\s*<p[^>]*>([\s\S]*?)<\/p>/) || [])[1]);
    out.push({
      platform: "kleinanzeigen", platform_job_id: id, url: new URL(href.split("?")[0], KA).href, title: title || null,
      company: company ? decodeEntities(company) : null, location,
      published_at: dateText ? (/^\d/.test(dateText) ? parseDate(dateText) : relativeDate(dateText)) : null,
      published_approx: Boolean(dateText && !/^\d/.test(dateText)), snippet: snippet.slice(0, 300),
    });
  }
  return out;
}

export function parseKleinanzeigenDetail(html, stub) {
  const pick = (rx) => { const m = html.match(rx); return m ? text(m[1]) : null; };
  const title = pick(/id="viewad-title"[^>]*>([\s\S]*?)<\/h1>/);
  if (!title) throw new Error("Kleinanzeigen ad page has an unknown structure");
  const date = pick(/id="viewad-extra-info"[\s\S]*?<span>\s*([\d.]+)\s*<\/span>/);
  const desc = (html.match(/id="viewad-description-text"[^>]*>([\s\S]*?)<\/p>/) || [])[1] || null;
  const biz = html.match(/id="viewad-bizteaser--title"[^>]*>\s*(?:<a[^>]*href="([^"]+)"[^>]*>)?([\s\S]*?)<\/(?:a|h2)>/);
  const details = pick(/id="viewad-details"[^>]*>([\s\S]*?)<\/ul>/);
  return {
    title: title.replace(/^(?:Reserviert|Gelöscht)\s*•\s*/, ""), company: biz ? text(biz[2]) || null : null,
    company_url: biz && biz[1] ? new URL(decodeEntities(biz[1]), KA).href : null,
    location: pick(/id="viewad-locality"[^>]*>([\s\S]*?)<\/span>/) || stub.location,
    published_at: date && /^\d{2}\.\d{2}\.\d{4}$/.test(date) ? parseDate(date) : stub.published_at || null,
    published_approx: !(date && /^\d{2}\.\d{2}\.\d{4}$/.test(date)) && Boolean(stub.published_approx),
    description_html: desc, employment_hint: details || "", url: stub.url,
  };
}

async function kleinanzeigenLocation(city) {
  // the JSON suggestion endpoint is disallowed by robots.txt; the public city page carries the ID
  const r = await politeFetch("kleinanzeigen", `${KA}/stadt/${slug(city)}/`);
  const m = r.text.match(/data-testid="location-id-input"[^>]*value="(\d+)"|value="(\d+)"[^>]*data-testid="location-id-input"/);
  return r.status === 200 && m ? m[1] || m[2] : null;
}

async function searchKleinanzeigen(q) {
  let locId = null, note = q.location ? `City area only${q.radius ? " (Kleinanzeigen's robots.txt allows no distance setting)" : ""}.` : "All of Germany.";
  if (q.location) {
    if (/^\d+$/.test(q.location.trim())) note = "Kleinanzeigen needs a city name, not a postal code; searched all of Germany.";
    else {
      locId = await kleinanzeigenLocation(q.location);
      if (!locId) note = `Kleinanzeigen does not know “${q.location}”; searched all of Germany.`;
    }
  }
  const kw = encodeURIComponent(slug(q.keyword));
  const url = locId ? `${KA}/s-jobs/${slug(q.location)}/${kw}/k0c102l${locId}` : `${KA}/s-jobs/${kw}/k0c102`;
  const r = await politeFetch("kleinanzeigen", url);
  if (!r.text.includes("srchrslt")) throw new Error("Kleinanzeigen result page has an unknown structure");
  return { results: parseKleinanzeigenResults(r.text), note };
}

// ---------------------------------------------------------------- Bundesagentur für Arbeit (Jobsuche)
// Free public job search of the German Federal Employment Agency (the API behind arbeitsagentur.de/jobsuche,
// documented at jobsuche.api.bund.dev). Supports all of Germany and a radius in km.
const BA_API = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service";
const BA_HEADERS = { "X-API-Key": "jobboerse-jobsuche", Accept: "application/json" }; // public client ID, not a secret
export const BA_AD = "https://www.arbeitsagentur.de/jobsuche/jobdetail/";

export function parseArbeitsagenturResults(data) {
  const list = Array.isArray(data?.stellenangebote) ? data.stellenangebote : [];
  return list.filter((x) => x.refnr).map((x) => {
    const o = x.arbeitsort || {};
    return {
      platform: "arbeitsagentur", platform_job_id: x.refnr, url: BA_AD + encodeURIComponent(x.refnr),
      title: x.titel || x.beruf || null, company: x.arbeitgeber || null,
      location: [o.plz, o.ort].filter(Boolean).join(" ") || o.region || null,
      published_at: parseDate(x.aktuelleVeroeffentlichungsdatum || x.modifikationsTimestamp), snippet: x.beruf && x.beruf !== x.titel ? x.beruf : "",
      distance_km: Number.isFinite(o.entfernung) ? o.entfernung : o.entfernung ? Number(o.entfernung) : null,
      external_url: x.externeUrl || null,
    };
  });
}

async function searchArbeitsagentur(q) {
  const p = new URLSearchParams({ was: q.keyword, angebotsart: "1", size: "50", page: "1" });
  if (q.location) { p.set("wo", q.location); p.set("umkreis", String(q.radius || 25)); }
  if (q.maxAgeDays) p.set("veroeffentlichtseit", String(Math.min(100, q.maxAgeDays)));
  const r = await politeFetch("arbeitsagentur", `${BA_API}/pc/v4/jobs?${p}`, { headers: BA_HEADERS });
  let data;
  try { data = JSON.parse(r.text); } catch { throw new Error(`Arbeitsagentur answered HTTP ${r.status} without JSON: ${r.text.slice(0, 160)}`); }
  if (r.status !== 200) throw new Error(`Arbeitsagentur answered HTTP ${r.status}: ${r.text.slice(0, 160)}`);
  const total = Number(data.maxErgebnisse) || 0;
  return { results: parseArbeitsagenturResults(data), note: total > 50 ? `${total} matches in total; showing the 50 newest/most relevant.` : "" };
}

// ---------------------------------------------------------------- Indeed / LinkedIn
const INDEED_PERIOD = { YEARLY: 1, MONTHLY: 12, WEEKLY: 52, DAILY: 220, HOURLY: 1720 };
export function indeedCard(x) {
  const s = x.extractedSalary || {};
  const f = INDEED_PERIOD[String(s.type || "").toUpperCase()];
  const yr = (v) => (f && Number(v) > 0 ? Math.round(Number(v) * f) : null);
  const pub = Number(x.pubDate) > 0 ? new Date(Number(x.pubDate)).toISOString() : relativeDate(x.formattedRelativeTime);
  return {
    platform: "indeed", platform_job_id: String(x.jobkey), url: `https://de.indeed.com/viewjob?jk=${encodeURIComponent(x.jobkey)}`,
    title: text(x.displayTitle || x.title) || null, company: x.company ? text(x.company) : null, location: x.formattedLocation ? text(x.formattedLocation) : null,
    published_at: pub, published_approx: !(Number(x.pubDate) > 0), snippet: text(x.snippet).slice(0, 600),
    salary_min: yr(s.min), salary_max: yr(s.max) !== yr(s.min) ? yr(s.max) : null, salary_text: x.salarySnippet?.text ? text(x.salarySnippet.text) : null,
    work_from_home: x.remoteLocation ? "full" : null, job_types: Array.isArray(x.jobTypes) ? x.jobTypes.map(String).slice(0, 5) : [],
  };
}

async function searchIndeed(q) {
  // robots.txt disallows radius=; this request is answered with a bot challenge from server IPs -> Blocked
  const url = `https://de.indeed.com/jobs?q=${encodeURIComponent(q.keyword)}&l=${encodeURIComponent(q.location || "")}&sort=date`;
  const r = await politeFetch("indeed", url);
  const m = r.text.match(/window\.mosaic\.providerData\["mosaic-provider-jobcards"\]\s*=\s*(\{[\s\S]*?\});\s*\n/);
  if (!m) throw new Error("Indeed result page has an unknown structure");
  const res = JSON.parse(m[1])?.metaData?.mosaicProviderJobCardsModel?.results || [];
  return { results: res.filter((x) => x.jobkey).map(indeedCard), note: "Indeed allows only its search page for robots, so jobs are saved from the search result (open the ad on Indeed for the full text)." };
}

async function searchLinkedIn() {
  throw new Blocked("linkedin", "not permitted", "linkedin.com/robots.txt disallows all crawlers and LinkedIn's terms prohibit scraping");
}

export const SEARCH = { stepstone: searchStepStone, kleinanzeigen: searchKleinanzeigen, arbeitsagentur: searchArbeitsagentur, indeed: searchIndeed, linkedin: searchLinkedIn };

/** Arbeitsagentur ad details through the same public API; falls back to the list data if the details cannot be read. */
async function arbeitsagenturDetail(stub) {
  const base = { title: stub.title, company: stub.company, location: stub.location, published_at: stub.published_at, url: stub.url, apply_url: stub.external_url || null };
  try {
    const id = btoa(unescape(encodeURIComponent(stub.platform_job_id)));
    const r = await politeFetch("arbeitsagentur", `${BA_API}/pc/v4/jobdetails/${encodeURIComponent(id)}`, { headers: BA_HEADERS });
    if (r.status !== 200) return base;
    const d = JSON.parse(r.text);
    const text = d.stellenangebotsBeschreibung || d.stellenbeschreibung || "";
    const o = (Array.isArray(d.arbeitsorte) && d.arbeitsorte[0]) || d.arbeitsort || {};
    return { ...base, title: d.stellenangebotsTitel || d.titel || base.title, company: d.firma || d.arbeitgeber || base.company,
      location: [o.plz, o.ort].filter(Boolean).join(" ") || base.location, description_text: text,
      description_html: text ? `<p>${text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]).replace(/\n{2,}/g, "</p><p>").replace(/\n/g, "<br>")}</p>` : null,
      salary_hint: d.verguetung || "", apply_url: d.externeUrl || d.allianzpartnerUrl || base.apply_url, valid_through: parseDate(d.datumBisZu) };
  } catch (e) {
    if (e instanceof Blocked) throw e;
    return base;
  }
}

const PNAME = { stepstone: "StepStone", kleinanzeigen: "Kleinanzeigen", arbeitsagentur: "Arbeitsagentur", indeed: "Indeed" };
/** Job from the search-result data only. Used for Indeed (robots.txt disallows /viewjob) and when an ad page cannot be loaded. */
export function jobFromResult(stub) {
  const t = stub.snippet || "", p = PNAME[stub.platform] || "the platform";
  const note = `Short text from the ${p} search result – open the ad on ${p} for the full description.`;
  return { title: stub.title, company: stub.company, location: stub.location, published_at: stub.published_at, published_approx: stub.published_approx,
    description_text: `${t ? `${t}\n\n` : ""}(${note})`,
    description_html: `${t ? `<p>${t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</p>` : ""}<p><em>${note}</em></p>`,
    salary_min: stub.salary_min ?? null, salary_max: stub.salary_max ?? null, salary_text: stub.salary_text || null, salary_hint: stub.salary_text || "",
    employment_type: employmentType(null, (stub.job_types || []).join(" ")), workplace: stub.work_from_home === "full" ? "remote" : null, url: stub.url, apply_url: stub.external_url || null, partial: true };
}

export async function fetchDetail(stub) {
  if (stub.platform === "arbeitsagentur") return arbeitsagenturDetail(stub);
  if (stub.platform === "indeed") return jobFromResult(stub);
  const r = await politeFetch(stub.platform, stub.url);
  if (r.status === 404 || r.status === 410) throw new Error("This ad is no longer online.");
  if (stub.platform === "stepstone") return parseStepStoneDetail(r.text, stub);
  if (stub.platform === "kleinanzeigen") {
    if (!r.url.includes("/s-anzeige/")) throw new Error("This ad is no longer online.");
    return parseKleinanzeigenDetail(r.text, stub);
  }
  throw new Error("Unknown platform");
}
