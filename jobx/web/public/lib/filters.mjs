// Pure filtering, sorting and pagination for the JobX table (used by the dashboard, tested in Node).

export const VIEWS = ["all", "new", "selected", "not_applied", "applied", "ignored", "reposted", "archived"];

export const DEFAULT_FILTERS = {
  view: "all", q: "", company: "", title: "", location: "", platforms: [], salaryMin: null, salaryMax: null,
  expMax: null, language: "", employment: [], publishedDays: null, addedDays: null, workplace: [],
  sort: { key: "created_at", dir: "desc" }, pageSize: 50,
};

const DAY = 86400000;
const norm = (s) => String(s ?? "").toLocaleLowerCase("de").normalize("NFKD").replace(/[̀-ͯ]/g, "");
const has = (v) => v !== null && v !== undefined && v !== "";
const num = (v) => (has(v) && !Number.isNaN(Number(v)) ? Number(v) : null);

function matchesView(j, view) {
  switch (view) {
    case "ignored": return j.ignored;
    case "archived": return j.archived && !j.ignored;
    case "new": return !j.ignored && !j.archived && !j.seen_at;
    case "selected": return !j.ignored && j.status === 1;
    case "not_applied": return !j.ignored && !j.archived && j.status !== 2;
    case "applied": return j.status === 2;
    case "reposted": return !j.ignored && j.is_repost;
    default: return !j.ignored && !j.archived; // "all" = everything that is neither ignored nor archived
  }
}

export function applyFilters(jobs, f = DEFAULT_FILTERS, now = Date.now()) {
  const q = norm(f.q).trim();
  const terms = q ? q.split(/\s+/) : [];
  const company = norm(f.company).trim(), title = norm(f.title).trim(), location = norm(f.location).trim();
  const sMin = num(f.salaryMin), sMax = num(f.salaryMax), expMax = num(f.expMax);
  const pubDays = num(f.publishedDays), addDays = num(f.addedDays);
  return jobs.filter((j) => {
    if (!matchesView(j, f.view || "all")) return false;
    if (terms.length) {
      const hay = norm([j.title, j.company, j.location, j.platform, (j.platforms || []).join(" "), j.notes].join(" "));
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    if (company && !norm(j.company).includes(company)) return false;
    if (title && !norm(j.title).includes(title)) return false;
    if (location && !norm(j.location).includes(location)) return false;
    if (f.platforms?.length && !(j.platforms || [j.platform]).some((p) => f.platforms.includes(p))) return false;
    if (sMin !== null || sMax !== null) {
      // salary range filter: the advertised range must overlap; ads without a salary are excluded
      const lo = num(j.salary_min) ?? num(j.salary_max), hi = num(j.salary_max) ?? num(j.salary_min);
      if (lo === null) return false;
      if (sMin !== null && hi < sMin) return false;
      if (sMax !== null && lo > sMax) return false;
    }
    // required experience "at most N years": ads that don't state a requirement stay visible
    if (expMax !== null && num(j.experience_years) !== null && Number(j.experience_years) > expMax) return false;
    if (f.language && !(j.languages || []).some((l) => l.lang === f.language)) return false;
    if (f.employment?.length && !f.employment.includes(j.employment_type)) return false;
    if (f.workplace?.length && !f.workplace.includes(j.workplace)) return false;
    if (pubDays !== null) {
      if (!j.published_at) return false;
      if (now - Date.parse(j.published_at) > pubDays * DAY) return false;
    }
    if (addDays !== null && now - Date.parse(j.created_at) > addDays * DAY) return false;
    return true;
  });
}

const SORT_VALUE = {
  status: (j) => j.status,
  title: (j) => norm(j.title),
  company: (j) => (has(j.company) ? norm(j.company) : null),
  location: (j) => (has(j.location) ? norm(j.location) : null),
  published_at: (j) => (j.published_at ? Date.parse(j.published_at) : null),
  salary: (j) => num(j.salary_min) ?? num(j.salary_max),
  net: (j) => num(j.net_month_min) ?? num(j.net_month_max),
  experience: (j) => num(j.experience_years),
  languages: (j) => ((j.languages || []).length ? (j.languages || []).map((l) => l.lang).sort().join(",") : null),
  platform: (j) => j.platform,
  created_at: (j) => Date.parse(j.created_at),
};
export const SORT_KEYS = Object.keys(SORT_VALUE);

/** Stable sort; missing values always go last, whichever direction. */
export function sortJobs(jobs, sort = DEFAULT_FILTERS.sort) {
  const get = SORT_VALUE[sort?.key] || SORT_VALUE.created_at;
  const dir = sort?.dir === "asc" ? 1 : -1;
  return jobs
    .map((j, i) => ({ j, i, v: get(j) }))
    .sort((a, b) => {
      const an = a.v === null || a.v === undefined, bn = b.v === null || b.v === undefined;
      if (an || bn) return an === bn ? a.i - b.i : an ? 1 : -1;
      if (a.v < b.v) return -dir;
      if (a.v > b.v) return dir;
      return a.i - b.i;
    })
    .map((x) => x.j);
}

export function paginate(rows, page = 1, pageSize = 50) {
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const p = Math.min(Math.max(1, page), pages);
  return { page: p, pages, total: rows.length, rows: rows.slice((p - 1) * pageSize, p * pageSize) };
}

/** Number of active filters besides the view and the sort order (for the indicator badge). */
export function activeFilterCount(f) {
  let n = 0;
  for (const k of ["q", "company", "title", "location", "language"]) if (has(f[k]) && String(f[k]).trim()) n++;
  for (const k of ["platforms", "employment", "workplace"]) if (f[k]?.length) n++;
  for (const k of ["expMax", "publishedDays", "addedDays"]) if (num(f[k]) !== null) n++;
  if (num(f.salaryMin) !== null || num(f.salaryMax) !== null) n++;
  return n;
}

export function toggleSort(sort, key) {
  if (sort?.key === key) return { key, dir: sort.dir === "asc" ? "desc" : "asc" };
  const textKeys = ["title", "company", "location", "platform", "languages"];
  return { key, dir: textKeys.includes(key) ? "asc" : "desc" };
}

/** CSV export (RFC 4180, semicolon-free, UTF-8 with BOM so Excel opens umlauts correctly). */
export function toCSV(jobs) {
  const cols = [
    ["id", (j) => j.id], ["status", (j) => ["", "selected", "applied"][j.status]], ["title", (j) => j.title], ["company", (j) => j.company],
    ["company_url", (j) => j.company_url], ["location", (j) => j.location], ["published_at", (j) => j.published_at?.slice(0, 10)],
    ["salary_min", (j) => j.salary_min], ["salary_max", (j) => j.salary_max], ["net_month_min", (j) => j.net_month_min],
    ["net_month_max", (j) => j.net_month_max], ["experience_years", (j) => j.experience_years],
    ["languages", (j) => (j.languages || []).map((l) => l.lang + (l.level ? ` (${l.level})` : "")).join(", ")],
    ["employment_type", (j) => j.employment_type], ["workplace", (j) => j.workplace], ["platform", (j) => j.platform],
    ["url", (j) => j.url], ["apply_url", (j) => j.apply_url], ["created_at", (j) => j.created_at?.slice(0, 10)],
    ["applied_at", (j) => j.applied_at?.slice(0, 10)], ["ignored", (j) => (j.ignored ? "yes" : "")], ["reposted", (j) => (j.is_repost ? "yes" : "")],
    ["notes", (j) => j.notes],
  ];
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [cols.map((c) => c[0]).join(","), ...jobs.map((j) => cols.map((c) => esc(c[1](j))).join(","))].join("\r\n");
}
