// Rule-based extraction (no AI, no guessing) — JavaScript port of jobx/worker/jobx_worker/extract.py.
// Everything not stated explicitly in the ad stays null.

// ---------------------------------------------------------------- HTML helpers
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", euro: "€", ndash: "–", mdash: "—", bull: "•", hellip: "…" };
export function decodeEntities(s) {
  return String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENT[e] ?? m;
  });
}
const escText = (s) => s.replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const ALLOWED = new Set(["p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "u", "h1", "h2", "h3", "h4", "h5", "h6", "a", "span", "div", "table", "thead", "tbody", "tr", "td", "th", "blockquote"]);
const DROP = "script|style|iframe|object|embed|template|svg|math|form|select|textarea|noscript|head|title|button|video|audio";

/** Allow-list sanitiser: structure tags only, no attributes except http(s) hrefs. The browser sanitises again. */
export function sanitizeHtml(html) {
  if (!html) return null;
  let s = String(html).replace(/<!--[\s\S]*?-->/g, "").replace(new RegExp(`<(${DROP})\\b[\\s\\S]*?<\\/\\1\\s*>`, "gi"), "").replace(new RegExp(`<\\/?(?:${DROP})\\b[^>]*>`, "gi"), "");
  let out = "", last = 0;
  const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*?)(\/?)>/g;
  let m;
  while ((m = tag.exec(s))) {
    out += escText(s.slice(last, m.index));
    last = tag.lastIndex;
    const name = m[2].toLowerCase();
    if (!ALLOWED.has(name)) continue;
    if (m[1]) { if (name !== "br") out += `</${name}>`; continue; }
    if (name === "a") {
      const href = (m[3].match(/\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i) || []).slice(1).find(Boolean);
      const h = href && decodeEntities(href).trim();
      out += h && /^https?:\/\//i.test(h) ? `<a href="${h.replace(/"/g, "&quot;").replace(/</g, "&lt;")}" rel="noopener noreferrer nofollow" target="_blank">` : "<a>";
    } else out += name === "br" ? "<br>" : `<${name}>`;
  }
  out += escText(s.slice(last));
  return out.trim() || null;
}

export function htmlToText(html) {
  if (!html) return "";
  let s = String(html).replace(new RegExp(`<(${DROP})\\b[\\s\\S]*?<\\/\\1\\s*>`, "gi"), "");
  s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<li\b[^>]*>/gi, "\n• ").replace(/<\/(p|div|h[1-6]|ul|ol|tr|li)>/gi, "\n").replace(/<[^>]+>/g, "");
  s = decodeEntities(s).replace(/[ \t ]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n");
  return s.trim();
}

/** First schema.org JobPosting in the page's JSON-LD blocks. */
export function jsonLdJob(html) {
  const rx = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = rx.exec(html))) {
    let d;
    try { d = JSON.parse(m[1]); } catch { continue; }
    const stack = Array.isArray(d) ? [...d] : [d];
    while (stack.length) {
      const x = stack.shift();
      if (!x || typeof x !== "object") continue;
      const t = x["@type"];
      if (t === "JobPosting" || (Array.isArray(t) && t.includes("JobPosting"))) return x;
      if (Array.isArray(x["@graph"])) stack.push(...x["@graph"]);
    }
  }
  return null;
}

// ---------------------------------------------------------------- dates
export function parseDate(v) {
  if (!v) return null;
  const s = String(v).trim();
  const m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (m) {
    const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], 12));
    return d.getUTCDate() === +m[1] ? d.toISOString() : null;
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** "Heute, 10:24" / "Gestern" / "vor 3 Tagen" -> approximate ISO date. */
export function relativeDate(text, now = Date.now()) {
  if (!text) return null;
  const t = String(text).toLowerCase();
  const day = (n) => new Date(now - n * 86400000).toISOString();
  if (/\b(heute|today|gerade|just now)\b|vor \d+ (stunden?|minuten?)|\d+ (hours?|minutes?) ago/.test(t)) return day(0);
  if (/\b(gestern|yesterday)\b/.test(t)) return day(1);
  const m = t.match(/(?:vor|seit)\s+(\d+)\s+(tag|tagen|woche|wochen|monat|monaten)|(\d+)\+?\s+(day|days|week|weeks|month|months)\s+ago/);
  if (!m) return null;
  const n = +(m[1] || m[3]), unit = m[2] || m[4];
  return day(n * (/^(woche|week)/.test(unit) ? 7 : /^(monat|month)/.test(unit) ? 30 : 1));
}

// ---------------------------------------------------------------- salary
const NUMBER = String.raw`\d{1,3}(?:[. \s]\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
const CUR = String.raw`(?:€|eur(?:o)?\b)`;
const KILO = String.raw`(?:k\b|tsd\.?|tausend)`;
const RANGE = new RegExp(String.raw`(${CUR}\s*)?(${NUMBER})\s*(${KILO})?\s*(${CUR})?\s*(?:-|–|—|bis|to)\s*(${CUR}\s*)?(${NUMBER})\s*(${KILO})?\s*(${CUR})?`, "gi");
const SINGLE = new RegExp(String.raw`(\bab\b|\bfrom\b|\bbis zu\b|\bup to\b|\bmindestens\b|\bmin\.)?\s*(${CUR}\s*)?(${NUMBER})\s*(${KILO})?\s*(${CUR})?`, "gi");
const SALARY_WORDS = /gehalt|salary|vergütung|verguetung|lohn|brutto|gross|einkommen|bezahlung|jahresziel|ote\b/i;

function toNumber(raw, kilo) {
  let s = raw.trim();
  if (/^\d{1,3}(?:[. \s]\d{3})+(?:,\d{1,2})?$/.test(s)) s = s.replace(/[. \s]/g, "").replace(",", ".");
  else s = s.replace(",", ".");
  const v = Number(s);
  return Number.isFinite(v) ? (kilo ? v * 1000 : v) : null;
}

function period(ctx) {
  const c = ctx.toLowerCase();
  if (/(pro|per|\/|je)\s*(stunde|std\.?|h\b|hour)|stundenlohn|stundensatz|hourly|€\/h|€ ?\/ ?std/.test(c)) return "hour";
  if (/(pro|per|\/|im|je)\s*(monat|mon\.?|month)|monatlich|monthly|\bmtl\.?|monatsgehalt|brutto ?\/ ?monat/.test(c)) return "month";
  if (/(pro|per|\/|im|je)\s*(jahr|year|annum)|jährlich|jaehrlich|annual|yearly|p\.\s?a\.|jahresgehalt|jahresbrutto|bruttojahres/.test(c)) return "year";
  return null;
}

/** Annual gross EUR {min, max, text}. Numbers count only with a currency sign or a "k" next to salary words. */
export function parseSalary(text) {
  const empty = { min: null, max: null, text: null };
  if (!text) return empty;
  const t = String(text).replace(/ /g, " ");
  const cands = [];
  for (const m of t.matchAll(RANGE)) {
    const ctx = t.slice(Math.max(0, m.index - 70), m.index + m[0].length + 50);
    const hasCur = m[1] || m[4] || m[5] || m[8];
    if (!hasCur && !((m[3] || m[7]) && SALARY_WORDS.test(ctx))) continue;
    const kilo = m[7] || m[3];
    cands.push({ at: m.index, len: m[0].length, a: toNumber(m[2], m[3] || kilo), b: toNumber(m[6], kilo), pre: null, raw: m[0], ctx });
  }
  for (const m of t.matchAll(SINGLE)) {
    const ctx = t.slice(Math.max(0, m.index - 70), m.index + m[0].length + 50);
    if (!(m[2] || m[5]) && !(m[4] && SALARY_WORDS.test(ctx))) continue;
    const aAt = m.index + m[0].indexOf(m[3]);
    if (cands.some((c) => c.b !== null && c.at <= aAt && aAt < c.at + c.len)) continue;
    cands.push({ at: m.index, len: m[0].length, a: toNumber(m[3], m[4]), b: null, pre: (m[1] || "").trim().toLowerCase(), raw: m[0], ctx });
  }
  cands.sort((x, y) => x.at - y.at);
  for (const c of cands) {
    if (c.a === null) continue;
    let lo = c.a, hi = c.b;
    if (hi === null && (c.pre === "bis zu" || c.pre === "up to")) { lo = null; hi = c.a; }
    const vals = [lo, hi].filter((v) => v !== null);
    let p = period(c.ctx);
    if (!p) {
      if (vals.every((v) => v >= 15000 && v <= 400000)) p = "year";
      else if (vals.every((v) => v >= 900 && v <= 15000) && SALARY_WORDS.test(c.ctx)) p = "month";
      else continue;
    }
    if (p === "hour") {
      if (SALARY_WORDS.test(c.ctx) || /stunde|std|hour/i.test(c.ctx)) return { min: null, max: null, text: c.ctx.split(/\s+/).join(" ").trim().slice(0, 200) };
      continue;
    }
    const f = p === "month" ? 12 : 1;
    lo = lo !== null ? lo * f : null;
    hi = hi !== null ? hi * f : null;
    if ([lo, hi].some((v) => v !== null && (v < 6000 || v > 600000))) continue;
    if (lo !== null && hi !== null && hi < lo) [lo, hi] = [hi, lo];
    if (lo !== null && hi !== null && lo === hi) hi = null;
    return { min: lo, max: hi, text: c.raw.split(/\s+/).join(" ").trim().slice(0, 200) };
  }
  return empty;
}

export function salaryFromLd(ld) {
  const empty = { min: null, max: null, text: null };
  let bs = ld?.baseSalary || ld?.estimatedSalary;
  if (Array.isArray(bs)) bs = bs[0];
  if (!bs || typeof bs !== "object") return empty;
  if (bs.currency && String(bs.currency).toUpperCase() !== "EUR") return empty;
  let v = bs.value ?? bs;
  if (typeof v !== "object") v = { value: v };
  const unit = String(v.unitText || bs.unitText || "YEAR").toUpperCase();
  const f = { YEAR: 1, MONTH: 12 }[unit];
  if (!f) return empty;
  const n = (x) => (x === undefined || x === null || x === "" || !Number.isFinite(Number(x)) ? null : Number(x) * f);
  let lo = n(v.minValue), hi = n(v.maxValue);
  if (lo === null && hi === null) lo = n(v.value);
  if (lo === null && hi === null) return empty;
  return { min: lo, max: hi !== lo ? hi : null, text: `${lo ?? ""}–${hi ?? ""} EUR/${unit.toLowerCase()} (structured data)` };
}

// ---------------------------------------------------------------- experience
const WORDNUM = { ein: 1, einem: 1, zwei: 2, drei: 3, vier: 4, "fünf": 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const N = `(\\d{1,2}|${Object.keys(WORDNUM).join("|")})`;
const EXP = [
  new RegExp(`(?:mindestens|min\\.|mind\\.|at least|minimum(?: of)?)?\\s*${N}\\s*(?:\\+|-\\s*${N}|bis\\s*${N})?\\s*(?:\\+\\s*)?(?:jahre?n?|years?)\\b[^.\\n]{0,40}?(?:berufserfahrung|erfahrung|berufspraxis|praxiserfahrung|experience)`, "i"),
  new RegExp(`(?:berufserfahrung|erfahrung|experience)[^.\\n]{0,25}?(?:von|of)\\s*(?:mindestens|at least)?\\s*${N}\\s*(?:\\+|-\\s*${N})?\\s*(?:jahre?n?|years?)`, "i"),
];
export function parseExperience(text) {
  if (!text) return { years: null, text: null };
  for (const rx of EXP) {
    const m = String(text).match(rx);
    if (m) {
      const raw = m.slice(1).find(Boolean);
      const y = /^\d+$/.test(raw) ? +raw : WORDNUM[raw.toLowerCase()];
      if (y > 0 && y <= 25) return { years: y, text: m[0].split(/\s+/).join(" ").trim().slice(0, 160) };
    }
  }
  const m = String(text).match(/(mehrjährige|langjährige|einschlägige|erste|several years of|extensive)\s+(?:\S+\s+){0,2}?(berufserfahrung|erfahrung|berufspraxis|experience)/i);
  return m ? { years: null, text: m[0].split(/\s+/).join(" ").slice(0, 160) } : { years: null, text: null };
}

// ---------------------------------------------------------------- languages
const LANGS = {
  de: "deutsch(?:kenntnisse|e sprache|e sprachkenntnisse)?|german", en: "englisch(?:kenntnisse)?|english",
  fr: "französisch(?:kenntnisse)?|franzoesisch|french", es: "spanisch(?:kenntnisse)?|spanish", it: "italienisch(?:kenntnisse)?|italian",
  nl: "niederländisch(?:kenntnisse)?|holländisch|dutch", pl: "polnisch(?:kenntnisse)?|polish", tr: "türkisch(?:kenntnisse)?|turkish",
  ar: "arabisch(?:kenntnisse)?|arabic", fa: "persisch|farsi|dari|persian", ru: "russisch(?:kenntnisse)?|russian",
};
const QUAL = /kenntnisse|sprachkenntnisse|in wort und schrift|fließend|fliessend|verhandlungssicher|sehr gut|gut|muttersprach|grundkenntnisse|skills|fluent|fluency|proficien|business|level|niveau|[abc][12]\b|native/i;
const CEFR = /\b([ABC][12])\b/;
const LEVEL_WORDS = /(verhandlungssicher\S*|fließend\S*|fliessend\S*|sehr gute\S*|gute\S*|grundkenntnisse|muttersprach\S*|business fluent|fluent|native|very good|good|basic)/i;
const SEP = /[.;:\n•·,()]|\bund\b|\band\b|\bsowie\b|\boder\b/gi;
// JS \b is ASCII-only: use explicit letter boundaries for words with umlauts
const L = "(?<![\\p{L}])", R = "(?![\\p{L}])";

function clause(text, start, end) {
  let left = 0;
  SEP.lastIndex = 0;
  const before = text.slice(Math.max(0, start - 80), start);
  for (const m of before.matchAll(SEP)) left = Math.max(0, start - 80) + m.index + m[0].length;
  const after = text.slice(end, end + 80);
  const r = after.search(/[.;:\n•·,()]|\bund\b|\band\b|\bsowie\b|\boder\b/i);
  const right = r >= 0 ? end + r : Math.min(text.length, end + 80);
  const tail = text.slice(end, end + 25).match(/^\s*\(\s*(?:niveau\s*|level\s*)?([ABC][12])/i);
  return text.slice(Math.max(left, start - 80), right) + (tail ? ` ${tail[1].toUpperCase()}` : "");
}

export function parseLanguages(text) {
  if (!text) return [];
  const t = String(text), out = [];
  for (const [code, pat] of Object.entries(LANGS)) {
    for (const m of t.matchAll(new RegExp(`${L}(?:${pat})${R}`, "giu"))) {
      const end = m.index + m[0].length;
      if (code === "de" && /^deutsch$/i.test(m[0]) && /^(land|e\b|en\b|er\b|es\b)/i.test(t.slice(end, end + 4))) continue;
      let cl = clause(t, m.index, end);
      const after = t.slice(end, end + 30);
      if (/^\s+(in wort und schrift|fließend|fliessend|verhandlungssicher)/i.test(after)) cl += " " + after;
      if (!QUAL.test(cl) && !/kenntnisse|skills/i.test(m[0])) continue;
      const cefr = cl.match(CEFR), word = cl.match(LEVEL_WORDS);
      const label = word && word.index < cl.toLowerCase().indexOf(m[0].toLowerCase()) ? `${word[0]} ${m[0]}` : m[0];
      out.push({ lang: code, level: cefr ? cefr[1] : null, text: label.split(/\s+/).join(" ").slice(0, 80) });
      break;
    }
  }
  return out;
}

// ---------------------------------------------------------------- employment, workplace, apply link
const LD_EMP = { FULL_TIME: "full_time", PART_TIME: "part_time", CONTRACTOR: "contract", TEMPORARY: "temporary", INTERN: "internship", PER_DIEM: "temporary" };
export function employmentType(ldValue, text) {
  const vals = Array.isArray(ldValue) ? ldValue : ldValue ? [ldValue] : [];
  const mapped = vals.map((v) => LD_EMP[String(v).toUpperCase()]).filter(Boolean);
  if (mapped.length) return mapped[0];
  const t = String(text ?? "").toLowerCase();
  const rules = [["working_student", /werkstudent|working student/], ["apprenticeship", /\bausbildung\b|azubi|auszubildende/], ["internship", /praktikum|praktikant|internship|\bintern\b/],
    ["mini_job", /minijob|mini-job/], ["freelance", /freiberuf|freelance|freie mitarbeit/], ["part_time", /\bteilzeit\b|part[- ]time/], ["full_time", /\bvollzeit\b|full[- ]time/]];
  for (const [k, rx] of rules) if (rx.test(t)) return k;
  return null;
}

export function workplace(ld, text, flag) {
  if (ld && String(ld.jobLocationType || "").toUpperCase() === "TELECOMMUTE") return "remote";
  const f = String(flag ?? "").toLowerCase();
  if (["remote", "full_remote", "fully_remote"].includes(f)) return "remote";
  if (["hybrid", "partial", "partly"].includes(f)) return "hybrid";
  const t = String(text ?? "").toLowerCase();
  if (/(100\s*%|vollständig|komplett|fully|full|ausschließlich)[ -]*(remote|home ?office|mobil)|remote[- ]first|\bremote only\b/.test(t)) return "remote";
  if (/hybrid|teilweise (?:remote|home ?office|mobil)|home ?office (?:möglich|tage|anteil)|mobiles arbeiten|\d+ tage? (?:home ?office|remote|mobil)/.test(t)) return "hybrid";
  if (/\b(?:kein home ?office|vor ort|präsenz|on[- ]site|onsite)\b/.test(t)) return "onsite";
  return null;
}

export function firstApplyLink(text) {
  if (!text) return null;
  for (const m of String(text).matchAll(/https?:\/\/[^\s<>"')\]]+/g)) {
    const ctx = String(text).slice(Math.max(0, m.index - 160), m.index).toLowerCase();
    if (/bewerb|apply|application/.test(ctx)) return m[0].replace(/[.,;]+$/, "");
  }
  return null;
}

/** Fills everything not given as structured data from the description (rule-based). */
export function complete(job) {
  const html = job.description_html;
  job.description_html = html ? sanitizeHtml(html) : null;
  const text = job.description_text || htmlToText(html);
  job.description_text = text || "";
  const full = `${job.title || ""}\n${job.salary_hint || ""}\n${text}`;
  if (job.salary_min == null && job.salary_max == null) {
    const s = parseSalary(full);
    job.salary_min = s.min; job.salary_max = s.max; job.salary_text = job.salary_text || s.text;
  }
  if (job.experience_years == null && !job.experience_text) {
    const e = parseExperience(text);
    job.experience_years = e.years; job.experience_text = e.text;
  }
  if (!job.languages?.length) job.languages = parseLanguages(text);
  if (!job.employment_type) job.employment_type = employmentType(null, `${job.title || ""}\n${job.employment_hint || ""}\n${text.slice(0, 3000)}`);
  if (!job.workplace) job.workplace = workplace(null, `${job.title || ""}\n${job.location || ""}\n${text}`);
  if (!job.apply_url) job.apply_url = firstApplyLink(text);
  delete job.salary_hint; delete job.employment_hint;
  return job;
}
