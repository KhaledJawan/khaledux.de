// JobX dashboard (vanilla JS, no dependencies). Data comes from /jobs/api/* (session cookie).
import { VIEWS, DEFAULT_FILTERS, applyFilters, sortJobs, paginate, activeFilterCount, toggleSort, toCSV } from "/jobs/lib/filters.mjs";
import { nextStatus, STATUS_LABEL } from "/jobs/lib/status.mjs";
import { grossToNet, BUNDESLAENDER } from "/jobs/lib/tax.mjs";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const DASH = '<span class="dash">—</span>';
const PLATFORM_NAME = { stepstone: "StepStone", linkedin: "LinkedIn", indeed: "Indeed", kleinanzeigen: "Kleinanzeigen", arbeitsagentur: "Arbeitsagentur" };
const VIEW_LABEL = { all: "All", new: "New", selected: "Working on it", not_applied: "Not applied yet", applied: "Applied", ignored: "Ignored", reposted: "Reposted", archived: "Offline / expired" };
const EMPLOYMENT = { full_time: "Full-time", part_time: "Part-time", contract: "Contract", temporary: "Temporary", internship: "Internship", apprenticeship: "Apprenticeship", working_student: "Working student", mini_job: "Mini job", freelance: "Freelance" };
const WORKPLACE = { remote: "Remote", hybrid: "Hybrid", onsite: "On-site" };
const LANG = { de: "German", en: "English", fr: "French", es: "Spanish", it: "Italian", nl: "Dutch", pl: "Polish", tr: "Turkish", ar: "Arabic", fa: "Persian", ru: "Russian" };
const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (s) => (s ? new Date(s).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : null);
const fmtDateTime = (s) => (s ? new Date(s).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const safeUrl = (u) => { try { const x = new URL(u); return ["http:", "https:"].includes(x.protocol) ? x.href : null; } catch { return null; } };

const state = {
  jobs: [], byId: new Map(), filters: structuredClone(DEFAULT_FILTERS), page: 1,
  settings: {}, tax: {}, profiles: [], run: null, stats: null, nextScheduled: null, workerOnline: false, logAfter: 0, pollTimer: null,
};

// ------------------------------------------------------------------ API
async function api(path, { method = "GET", body } = {}) {
  const r = await fetch(`/jobs/api/${path}`, {
    method, credentials: "same-origin",
    headers: { "X-JobX": "1", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) { location.replace("/jobs/"); throw new Error("Signed out"); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Request failed (${r.status})`);
  return d;
}

let toastTimer;
function toast(msg, error = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.toggle("error", error);
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), error ? 6000 : 2600);
}
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { if (e.message !== "Signed out") toast(e.message, true); } };

// ------------------------------------------------------------------ theme + tabs
function initTheme() {
  let t = null;
  try { t = localStorage.getItem("theme"); } catch {}
  if (t === "dark" || t === "light") document.documentElement.dataset.theme = t;
  $("#theme-btn").addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
  });
}

function showTab() {
  const tab0 = (location.hash || "#search").slice(1);
  const valid = ["search", "jobs", "profiles", "runs", "stats", "settings"].includes(tab0) ? tab0 : "search";
  $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== valid));
  $$(".tabs a").forEach((a) => (a.dataset.tab === valid ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  const sub = { profiles: "Saved searches", runs: "History", stats: "Statistics", settings: "Settings" }[valid];
  $("#more-tab").classList.toggle("is-current", Boolean(sub));
  $("#more-label").textContent = sub || "More";
  if (valid === "runs") guard(loadRuns)();
  if (valid === "stats") guard(loadStats)();
  if (valid === "settings") renderSettings();
}

// ------------------------------------------------------------------ jobs table
const COLUMNS = [
  { key: "status", label: "", sort: "status", title: "Click: grey (saved) → blue (working on it) → green (applied)" },
  { key: "copy", label: "" },
  { key: "title", label: "Title", sort: "title" },
  { key: "company", label: "Company", sort: "company" },
  { key: "location", label: "Location", sort: "location" },
  { key: "published", label: "Published", sort: "published_at" },
  { key: "gross", label: "Gross / yr", sort: "salary" },
  { key: "net", label: "Net / mo (est.)", sort: "net" },
  { key: "exp", label: "Exp.", sort: "experience" },
  { key: "lang", label: "Languages", sort: "languages" },
  { key: "platform", label: "Platform", sort: "platform" },
  { key: "added", label: "Added", sort: "created_at" },
  { key: "apply", label: "Apply" },
  { key: "ignore", label: "" },
];

function renderHead() {
  const s = state.filters.sort;
  $("#jobs-head").innerHTML = COLUMNS.map((c) => {
    if (!c.sort) return `<th>${esc(c.label)}</th>`;
    const aria = s.key === c.sort ? ` aria-sort="${s.dir === "asc" ? "ascending" : "descending"}"` : "";
    return `<th${aria}><button type="button" data-sort="${c.sort}" title="${esc(c.title || `Sort by ${c.label}`)}">${esc(c.label || "✓")}</button></th>`;
  }).join("");
}

function range(min, max, f) {
  if (min == null && max == null) return DASH;
  if (min != null && max != null && Number(min) !== Number(max)) return `${f(Number(min))} – ${f(Number(max))}`;
  return f(Number(min ?? max));
}
const langText = (ls) => (ls?.length ? ls.map((l) => `${l.lang.toUpperCase()}${l.level ? " " + l.level : ""}`).join(", ") : null);

function row(j) {
  const url = safeUrl(j.url), apply = safeUrl(j.apply_url) || url, comp = safeUrl(j.company_url);
  const cls = [j.status === 2 && "applied", j.is_repost && "repost", j.ignored && "ignored", !j.seen_at && !j.ignored && "is-new"].filter(Boolean).join(" ");
  const exp = j.experience_years != null ? `${Number(j.experience_years)}+ yrs` : null;
  const platforms = (j.sources?.length ? j.sources : [{ platform: j.platform, url: j.url }])
    .map((s) => { const u = safeUrl(s.url); return u ? `<a class="plat" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(PLATFORM_NAME[s.platform] || s.platform)}</a>` : `<span class="plat">${esc(s.platform)}</span>`; })
    .join("");
  return `<tr data-id="${j.id}" class="${cls}">
<td><button class="state" type="button" data-act="status" data-s="${j.status}" title="${esc(STATUS_LABEL[j.status])} – click for ${esc(STATUS_LABEL[nextStatus(j.status)])}" aria-label="Status: ${esc(STATUS_LABEL[j.status])}"></button></td>
<td><button class="icon-btn" type="button" data-act="copy" title="Copy title, company and link" aria-label="Copy">⧉</button></td>
<td class="c-title">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(j.title)}</a>` : esc(j.title)}${j.is_repost ? '<span class="tag repost">reposted</span>' : ""}${j.archived ? '<span class="tag archived">offline</span>' : ""}${j.workplace ? `<span class="tag">${esc(WORKPLACE[j.workplace])}</span>` : ""} <button class="link-btn small" type="button" data-act="details">details</button></td>
<td class="c-company" title="${esc(j.company || "")}">${j.company ? (comp ? `<a href="${esc(comp)}" target="_blank" rel="noopener noreferrer">${esc(j.company)}</a>` : esc(j.company)) : DASH}</td>
<td class="c-loc" title="${esc(j.location || "")}">${j.location ? esc(j.location) : DASH}</td>
<td>${j.published_at ? `${j.published_approx ? "~" : ""}${fmtDate(j.published_at)}` : DASH}</td>
<td class="num">${range(j.salary_min, j.salary_max, (v) => eur.format(v))}</td>
<td class="num" title="Estimate based on your tax settings">${range(j.net_month_min, j.net_month_max, (v) => eur.format(v))}</td>
<td>${exp ? esc(exp) : DASH}</td>
<td>${langText(j.languages) ? esc(langText(j.languages)) : DASH}</td>
<td>${platforms}</td>
<td>${fmtDate(j.created_at)}</td>
<td>${apply ? `<a class="btn btn-sm" href="${esc(apply)}" target="_blank" rel="noopener noreferrer" data-act="open">${j.apply_url ? "Apply" : "Open ad"}</a>` : DASH}</td>
<td><button class="btn btn-sm" type="button" data-act="ignore">${j.ignored ? "Restore" : "Ignore"}</button></td>
</tr>`;
}

function filtered() {
  return sortJobs(applyFilters(state.jobs, state.filters), state.filters.sort);
}

function renderListCount() {
  const n = state.jobs.filter((j) => !j.ignored && !j.archived).length;
  $("#list-count").textContent = n;
  $("#list-count").hidden = !n;
  $("#list-count").title = `${n} jobs in your list`;
}

function renderViews() {
  renderListCount();
  const counts = Object.fromEntries(VIEWS.map((v) => [v, applyFilters(state.jobs, { ...DEFAULT_FILTERS, view: v }).length]));
  $("#views").innerHTML = VIEWS.map((v) => `<option value="${v}" ${state.filters.view === v ? "selected" : ""}>${VIEW_LABEL[v]} (${counts[v]})</option>`).join("");
}

function renderChips() {
  const f = state.filters, chips = [];
  for (const k of ["company", "title", "location"]) if (f[k]) chips.push([k, `${k}: ${f[k]}`]);
  if (f.q) chips.push(["q", `“${f.q}”`]);
  if (f.salaryMin || f.salaryMax) chips.push(["salary", `gross ${f.salaryMin || 0}–${f.salaryMax || "∞"}`]);
  if (f.expMax != null && f.expMax !== "") chips.push(["expMax", `≤ ${f.expMax} yrs exp.`]);
  if (f.language) chips.push(["language", LANG[f.language] || f.language]);
  if (f.publishedDays) chips.push(["publishedDays", `published ≤ ${f.publishedDays} d`]);
  if (f.addedDays) chips.push(["addedDays", `added ≤ ${f.addedDays} d`]);
  for (const k of ["platforms", "workplace", "employment"]) if (f[k]?.length) chips.push([k, f[k].map((x) => PLATFORM_NAME[x] || WORKPLACE[x] || EMPLOYMENT[x] || x).join(" / ")]);
  $("#active-chips").innerHTML = chips.map(([k, l]) => `<button class="chip" type="button" data-clear="${k}" title="Remove filter">${esc(l)} ✕</button>`).join("");
  const n = activeFilterCount(f);
  $("#filter-count").textContent = n;
  $("#filter-count").hidden = !n;
}

function renderJobs() {
  renderHead();
  renderViews();
  renderChips();
  const all = filtered();
  const pg = paginate(all, state.page, state.filters.pageSize || 50);
  state.page = pg.page;
  $("#jobs-body").innerHTML = pg.rows.map(row).join("");
  const empty = !pg.rows.length;
  $("#jobs-empty").hidden = !empty;
  if (empty) {
    $("#jobs-empty").textContent = state.jobs.length
      ? "No jobs match these filters."
      : "Your list is empty. Go to Search, find jobs and press “Add”.";
  }
  $("#pager").innerHTML = `<span class="muted">${pg.total} jobs</span>
    <select id="page-size" aria-label="Rows per page">${[25, 50, 100, 250].map((n) => `<option ${n === (state.filters.pageSize || 50) ? "selected" : ""}>${n}</option>`).join("")}</select>
    <button class="btn btn-sm" type="button" data-page="${pg.page - 1}" ${pg.page <= 1 ? "disabled" : ""}>‹ Prev</button>
    <span>${pg.page} / ${pg.pages}</span>
    <button class="btn btn-sm" type="button" data-page="${pg.page + 1}" ${pg.page >= pg.pages ? "disabled" : ""}>Next ›</button>`;
}

let saveTimer;
function filtersChanged({ resetPage = true } = {}) {
  if (resetPage) state.page = 1;
  renderJobs();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => api("settings", { method: "PUT", body: { filters: state.filters } }).catch(() => {}), 800);
}

function syncFilterForm() {
  const f = state.filters, form = $("#filters");
  for (const k of ["company", "title", "location", "salaryMin", "salaryMax", "expMax", "language", "publishedDays", "addedDays"]) form[k].value = f[k] ?? "";
  for (const k of ["platforms", "workplace", "employment"]) $$(`input[name="${k}"]`, form).forEach((c) => (c.checked = (f[k] || []).includes(c.value)));
  $("#q").value = f.q || "";
}

function readFilterForm() {
  const form = $("#filters"), f = state.filters;
  for (const k of ["company", "title", "location", "language"]) f[k] = form[k].value.trim();
  for (const k of ["salaryMin", "salaryMax", "expMax", "publishedDays", "addedDays"]) f[k] = form[k].value === "" ? null : Number(form[k].value);
  for (const k of ["platforms", "workplace", "employment"]) f[k] = $$(`input[name="${k}"]:checked`, form).map((c) => c.value);
}

function updateJob(j) {
  const cur = state.byId.get(j.id);
  const merged = { ...cur, ...j, platforms: cur?.platforms, sources: cur?.sources };
  state.byId.set(j.id, merged);
  state.jobs = state.jobs.map((x) => (x.id === j.id ? merged : x));
}

async function loadJobs() {
  const d = await api("jobs");
  state.jobs = d.jobs;
  state.byId = new Map(d.jobs.map((j) => [j.id, j]));
  renderJobs();
}

function initJobs() {
  $("#views").addEventListener("change", (e) => {
    state.filters.view = e.target.value;
    filtersChanged();
  });
  // close dropdown menus after choosing an item or clicking elsewhere
  document.addEventListener("click", (e) => {
    $$("details.menu[open]").forEach((d) => { if (!d.contains(e.target) || e.target.closest(".menu-list a, .menu-list button")) d.open = false; });
  });
  let qTimer;
  $("#q").addEventListener("input", (e) => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { state.filters.q = e.target.value; filtersChanged(); }, 120);
  });
  $("#filters").addEventListener("input", () => { readFilterForm(); filtersChanged(); });
  $("#filters").addEventListener("submit", (e) => e.preventDefault());
  $("#filters-btn").addEventListener("click", (e) => {
    const f = $("#filters");
    f.hidden = !f.hidden;
    e.currentTarget.setAttribute("aria-expanded", String(!f.hidden));
  });
  $("#reset-btn").addEventListener("click", () => {
    const { view, sort, pageSize } = state.filters;
    state.filters = { ...structuredClone(DEFAULT_FILTERS), view, sort, pageSize };
    syncFilterForm();
    filtersChanged();
  });
  $("#active-chips").addEventListener("click", (e) => {
    const k = e.target.closest("[data-clear]")?.dataset.clear;
    if (!k) return;
    if (k === "salary") { state.filters.salaryMin = null; state.filters.salaryMax = null; }
    else state.filters[k] = DEFAULT_FILTERS[k] === undefined ? null : structuredClone(DEFAULT_FILTERS[k]);
    syncFilterForm();
    filtersChanged();
  });
  $("#jobs-head").addEventListener("click", (e) => {
    const k = e.target.closest("[data-sort]")?.dataset.sort;
    if (!k) return;
    state.filters.sort = toggleSort(state.filters.sort, k);
    filtersChanged({ resetPage: false });
  });
  $("#pager").addEventListener("click", (e) => {
    const p = e.target.closest("[data-page]");
    if (!p || p.disabled) return;
    state.page = Number(p.dataset.page);
    renderJobs();
    $(".table-wrap").scrollIntoView({ block: "start", behavior: "smooth" });
  });
  $("#pager").addEventListener("change", (e) => {
    if (e.target.id !== "page-size") return;
    state.filters.pageSize = Number(e.target.value);
    filtersChanged();
  });
  $("#csv-btn").addEventListener("click", () => {
    const blob = new Blob([toCSV(filtered())], { type: "text/csv;charset=utf-8" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `jobx-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $("#seen-btn").addEventListener("click", guard(async () => {
    await api("jobs/seen", { method: "POST", body: { all: true } });
    const now = new Date().toISOString();
    state.jobs.forEach((j) => { if (!j.seen_at) j.seen_at = now; });
    renderJobs();
  }));

  $("#jobs-body").addEventListener("click", guard(async (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const id = Number(el.closest("tr").dataset.id);
    const j = state.byId.get(id);
    const act = el.dataset.act;
    if (act === "status") {
      el.disabled = true;
      try {
        const d = await api(`jobs/${id}/status`, { method: "POST", body: { status: nextStatus(j.status) } });
        updateJob(d.job);
      } finally { el.disabled = false; }
      renderJobs();
    } else if (act === "ignore") {
      const d = await api(`jobs/${id}/ignore`, { method: "POST", body: { ignored: !j.ignored } });
      updateJob(d.job);
      renderJobs();
      toast(d.job.ignored ? "Ignored. It stays in the database and won’t be imported again." : "Restored.");
    } else if (act === "copy") {
      const text = [j.title, j.company, j.location, safeUrl(j.url)].filter(Boolean).join("\n");
      await navigator.clipboard.writeText(text);
      toast("Copied.");
    } else if (act === "details") {
      openDetails(id);
    } else if (act === "open") {
      // opening the ad or the apply link never changes the status; it only marks the job as seen
      if (!j.seen_at) {
        j.seen_at = new Date().toISOString();
        api(`jobs/${id}`, { method: "PATCH", body: { seen: true } }).catch(() => {});
        setTimeout(renderJobs, 50);
      }
    }
  }));
}

// ------------------------------------------------------------------ details drawer
const ALLOWED = new Set(["P", "BR", "UL", "OL", "LI", "STRONG", "B", "EM", "I", "U", "H1", "H2", "H3", "H4", "H5", "H6", "A", "SPAN", "DIV", "TABLE", "TBODY", "THEAD", "TR", "TD", "TH", "BLOCKQUOTE"]);
/** Second sanitising pass in the browser (the worker already sanitises): allowlisted tags, no attributes except safe links. */
function sanitize(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const walk = (node) => {
    for (const el of [...node.children]) {
      if (!ALLOWED.has(el.tagName)) {
        if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "SVG", "MATH", "FORM", "INPUT", "BUTTON", "IMG", "VIDEO", "AUDIO"].includes(el.tagName)) { el.remove(); continue; }
        walk(el);
        el.replaceWith(...el.childNodes);
        continue;
      }
      const href = el.tagName === "A" ? safeUrl(el.getAttribute("href")) : null;
      for (const a of [...el.attributes]) el.removeAttribute(a.name);
      if (href) { el.setAttribute("href", href); el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer nofollow"); }
      walk(el);
    }
  };
  const root = doc.body.firstElementChild;
  walk(root);
  return root.innerHTML;
}

async function openDetails(id) {
  const { job: j } = await api(`jobs/${id}`);
  if (!j.seen_at) {
    api(`jobs/${id}`, { method: "PATCH", body: { seen: true } }).then((d) => { updateJob(d.job); renderJobs(); }).catch(() => {});
  }
  $("#d-title").textContent = j.title;
  const kv = (k, v) => `<dt>${esc(k)}</dt><dd>${v ?? DASH}</dd>`;
  const link = (u, label) => (safeUrl(u) ? `<a href="${esc(safeUrl(u))}" target="_blank" rel="noopener noreferrer">${esc(label || u)}</a>` : null);
  const sources = (j.job_sources || []).map((s) => `<li>${esc(PLATFORM_NAME[s.platform] || s.platform)} ${s.platform_job_id ? `#${esc(s.platform_job_id)}` : ""}: ${link(s.url, "listing") || "—"}${s.apply_url ? ` · ${link(s.apply_url, "apply")}` : ""} <span class="muted small">first seen ${fmtDate(s.first_seen_at)}, last seen ${fmtDate(s.last_seen_at)}</span></li>`).join("");
  const hist = (j.job_status_history || []).sort((a, b) => b.id - a.id).map((h) => {
    const v = (x) => (h.field === "status" ? STATUS_LABEL[x] || x : x);
    return `<li>${fmtDateTime(h.changed_at)} · ${esc(h.field)}: ${esc(v(h.old_value) ?? "—")} → ${esc(v(h.new_value))}</li>`;
  }).join("");
  const desc = j.description_html ? `<div class="desc">${sanitize(j.description_html)}</div>` : `<div class="desc plain">${esc(j.description_text) || DASH}</div>`;
  $("#d-body").innerHTML = `
<dl class="kv">
  ${kv("Company", j.company ? (link(j.company_url, j.company) || esc(j.company)) : null)}
  ${kv("Location", j.location ? esc(j.location) : null)}
  ${kv("Workplace", j.workplace ? esc(WORKPLACE[j.workplace]) : null)}
  ${kv("Employment", j.employment_type ? esc(EMPLOYMENT[j.employment_type] || j.employment_type) : null)}
  ${kv("Published", j.published_at ? `${j.published_approx ? "approx. " : ""}${fmtDate(j.published_at)}` : null)}
  ${kv("Valid until", fmtDate(j.valid_through))}
  ${kv("Gross salary / yr", j.salary_min != null || j.salary_max != null ? range(j.salary_min, j.salary_max, (v) => eur.format(v)) : null)}
  ${kv("Salary as written", j.salary_text ? esc(j.salary_text) : null)}
  ${kv("Net / month (estimate)", j.net_month_min != null || j.net_month_max != null ? range(j.net_month_min, j.net_month_max, (v) => eur.format(v)) : null)}
  ${kv("Experience", j.experience_years != null ? `${Number(j.experience_years)}+ years` : null)}
  ${kv("Experience as written", j.experience_text ? esc(j.experience_text) : null)}
  ${kv("Languages", (j.languages || []).length ? j.languages.map((l) => esc(`${LANG[l.lang] || l.lang}${l.level ? ` (${l.level})` : ""}`)).join(", ") : null)}
  ${kv("Original ad", link(j.url, "open listing"))}
  ${kv("Apply", link(j.apply_url, "application link"))}
  ${kv("Status", esc(STATUS_LABEL[j.status]) + (j.ignored ? " · ignored" : "") + (j.archived ? " · offline" : "") + (j.is_repost ? " · reposted" : ""))}
  ${kv("Added", fmtDateTime(j.created_at))}
  ${kv("Last verified", fmtDateTime(j.last_verified_at))}
</dl>
<form id="d-form" class="grid">
  <label class="field"><span>Application date</span><input type="date" name="applied_at" value="${j.applied_at ? j.applied_at.slice(0, 10) : ""}"></label>
  <label class="field wide"><span>Notes</span><textarea name="notes" rows="4" maxlength="20000">${esc(j.notes)}</textarea></label>
  <div class="row wide"><button class="btn btn-primary" type="submit">Save notes</button>
  <button class="btn" type="button" data-d="archive">${j.archived ? "Mark as online" : "Mark as offline / expired"}</button>
  <button class="btn btn-danger" type="button" data-d="delete" title="Removes the job completely. It can be imported again later.">Delete permanently</button></div>
</form>
${sources ? `<h3>Sources</h3><ul>${sources}</ul>` : ""}
<h3>Description</h3>${desc}
${hist ? `<h3>History</h3><ul class="log">${hist}</ul>` : ""}`;
  const form = $("#d-form");
  form.addEventListener("submit", guard(async (e) => {
    e.preventDefault();
    const d = await api(`jobs/${id}`, { method: "PATCH", body: { notes: form.notes.value, applied_at: form.applied_at.value || null } });
    updateJob(d.job); renderJobs(); toast("Saved.");
  }));
  form.addEventListener("click", guard(async (e) => {
    const a = e.target.closest("[data-d]")?.dataset.d;
    if (a === "archive") {
      const d = await api(`jobs/${id}`, { method: "PATCH", body: { archived: !j.archived } });
      updateJob(d.job); renderJobs(); $("#drawer").close();
    } else if (a === "delete") {
      if (!confirm("Delete this job permanently? Ignoring keeps it out of future imports; deleting does not.")) return;
      await api(`jobs/${id}`, { method: "DELETE" });
      state.jobs = state.jobs.filter((x) => x.id !== id); state.byId.delete(id);
      renderJobs(); $("#drawer").close();
    }
  }));
  $("#drawer").showModal();
}

// ------------------------------------------------------------------ runs + live progress
const COUNTERS = [["discovered", "Discovered"], ["processed", "Processed"], ["new", "New"], ["duplicates", "Duplicates"], ["skipped_ignored", "Ignored skipped"], ["skipped_applied", "Applied skipped"], ["reposted", "Reposted"], ["filtered", "Filtered out"], ["errors", "Errors"]];
const ACTIVE = ["requested", "running", "stopping"];
const RUN_PILL = { requested: "run", running: "run", stopping: "warn", completed: "ok", stopped: "warn", failed: "bad" };
const PSTATE_PILL = { ok: "ok", partial: "warn", blocked: "bad", error: "bad", skipped: "", unverified: "warn" };

function renderRun() {
  const r = state.run;
  const active = r && ACTIVE.includes(r.status);
  $("#find-btn").disabled = Boolean(active);
  $("#stop-btn").hidden = !(active && r.status !== "stopping");
  if (!r) { $("#run-panel").hidden = true; return; }
  $("#run-panel").hidden = !active && $("#run-panel").dataset.dismissed === String(r.id);
  $("#run-title").textContent = `Search #${r.id}${r.trigger === "schedule" ? " (scheduled)" : ""}`;
  const label = r.status === "requested" ? (state.workerOnline ? "waiting for worker" : "waiting for worker (offline)") : r.status;
  $("#run-status").textContent = label;
  $("#run-status").className = `pill ${RUN_PILL[r.status] || ""}`;
  $("#run-platform").textContent = r.current_platform ? `now: ${PLATFORM_NAME[r.current_platform] || r.current_platform}` : (r.error || "");
  $("#run-close").hidden = active;
  const c = r.counters || {};
  $("#run-counters").innerHTML = COUNTERS.map(([k, l]) => `<div><dt>${l}</dt><dd>${c[k] ?? 0}</dd></div>`).join("");
  $("#run-platforms").innerHTML = Object.entries(r.platform_results || {}).map(([p, v]) =>
    `<span class="pill ${PSTATE_PILL[v.state] || ""}" title="${esc(v.message || "")}">${esc(PLATFORM_NAME[p] || p)}: ${esc(v.state)}${v.new != null ? ` · ${v.new} new` : ""}</span>`).join("");
}

function appendLogs(logs, list = $("#run-log")) {
  for (const l of logs) {
    const li = document.createElement("li");
    li.className = l.level;
    li.textContent = `${new Date(l.at).toLocaleTimeString("de-DE")} ${l.platform ? `[${l.platform}] ` : ""}${l.message}`;
    list.append(li);
  }
  list.scrollTop = list.scrollHeight;
}

async function pollRun() {
  clearTimeout(state.pollTimer);
  if (!state.run) return;
  try {
    const d = await api(`runs/${state.run.id}?after=${state.logAfter}`);
    const was = state.run.status;
    state.run = d.run;
    if (d.logs.length) { appendLogs(d.logs); state.logAfter = d.logs.at(-1).id; }
    renderRun();
    if ((d.run.counters?.new || 0) > 0 && ACTIVE.includes(d.run.status)) loadJobsThrottled();
    if (ACTIVE.includes(d.run.status)) state.pollTimer = setTimeout(pollRun, 2000);
    else if (ACTIVE.includes(was)) {
      await loadJobs();
      toast(`Search finished: ${d.run.counters?.new || 0} new jobs.`);
      refreshBootstrap();
    }
  } catch {
    state.pollTimer = setTimeout(pollRun, 5000);
  }
}
let lastJobsLoad = 0;
function loadJobsThrottled() {
  if (Date.now() - lastJobsLoad < 10000) return;
  lastJobsLoad = Date.now();
  loadJobs().catch(() => {});
}

function initRun() {
  $("#find-btn").addEventListener("click", guard(async () => {
    const d = await api("runs", { method: "POST" });
    state.run = d.run; state.logAfter = 0;
    $("#run-log").innerHTML = "";
    $("#run-panel").hidden = false;
    delete $("#run-panel").dataset.dismissed;
    renderRun();
    if (!state.workerOnline) toast("Search queued. The crawler worker is offline – it starts when the worker runs.", true);
    pollRun();
  }));
  $("#stop-btn").addEventListener("click", guard(async () => {
    const d = await api(`runs/${state.run.id}/stop`, { method: "POST" });
    if (d.run) state.run = { ...state.run, ...d.run };
    renderRun();
    pollRun();
  }));
  $("#run-close").addEventListener("click", () => { $("#run-panel").hidden = true; $("#run-panel").dataset.dismissed = String(state.run?.id); });
}

function duration(r) {
  if (!r.started_at) return "—";
  const s = Math.round((Date.parse(r.finished_at || new Date().toISOString()) - Date.parse(r.started_at)) / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

async function loadRuns() {
  const [{ runs }] = await Promise.all([api("runs"), refreshBootstrap()]);
  $("#runs-body").innerHTML = runs.length ? runs.map((r) => {
    const c = r.counters || {};
    return `<tr><td>${r.id}</td><td>${fmtDateTime(r.started_at || r.requested_at)}</td><td>${esc(r.trigger)}</td><td><span class="pill ${RUN_PILL[r.status] || ""}" title="${esc(r.error || "")}">${esc(r.status)}</span></td><td>${duration(r)}</td><td class="num">${c.discovered ?? 0}</td><td class="num">${c.new ?? 0}</td><td class="num">${c.duplicates ?? 0}</td><td class="num">${c.reposted ?? 0}</td><td class="num">${c.errors ?? 0}</td><td><button class="link-btn" type="button" data-run="${r.id}">log</button></td></tr>`;
  }).join("") : `<tr><td colspan="11" class="empty">No searches yet.</td></tr>`;
  const ps = state.settings.platform_status || {};
  $("#platform-status").innerHTML = ["stepstone", "kleinanzeigen", "arbeitsagentur", "indeed", "linkedin"].map((p) => {
    const s = ps[p] || {};
    return `<div class="card"><h3>${PLATFORM_NAME[p]} <span class="pill ${PSTATE_PILL[s.state] || ""}">${esc(s.state || "never run")}</span></h3>
      <p class="small">Last successful sync: <strong>${fmtDateTime(s.last_success)}</strong></p>
      <p class="small">Last attempt: ${fmtDateTime(s.last_attempt)}</p>
      ${s.message ? `<p class="small muted">${esc(s.message)}</p>` : ""}</div>`;
  }).join("");
}

function initRuns() {
  $("#runs-body").addEventListener("click", guard(async (e) => {
    const id = e.target.closest("[data-run]")?.dataset.run;
    if (!id) return;
    const d = await api(`runs/${id}`);
    $("#run-detail-title").textContent = `Search #${id} · ${d.run.status}${d.run.error ? ` · ${d.run.error}` : ""}`;
    $("#run-detail-log").innerHTML = "";
    appendLogs(d.logs, $("#run-detail-log"));
    if (!d.logs.length) $("#run-detail-log").innerHTML = "<li>No log entries.</li>";
    $("#run-detail").hidden = false;
    $("#run-detail").scrollIntoView({ behavior: "smooth" });
  }));
  $("#run-detail-close").addEventListener("click", () => ($("#run-detail").hidden = true));
}

// ------------------------------------------------------------------ profiles
function renderProfiles() {
  $("#profiles-list").innerHTML = state.profiles.length ? state.profiles.map((p) => `<div class="card">
    <h3>${esc(p.name)} ${p.active ? '<span class="pill ok">active</span>' : '<span class="pill">paused</span>'}</h3>
    <p><strong>${esc(p.keywords.join(", "))}</strong></p>
    ${p.excluded_keywords.length ? `<p class="small muted">Excluding: ${esc(p.excluded_keywords.join(", "))}</p>` : ""}
    <p class="small">${esc(p.location || "anywhere")}${p.radius_km != null && p.location ? ` · ${p.radius_km} km` : ""}${p.max_age_days ? ` · ≤ ${p.max_age_days} days old` : ""}${p.min_salary ? ` · ≥ ${eur.format(p.min_salary)}` : ""}</p>
    <p class="small">${esc([...p.workplace.map((w) => WORKPLACE[w]), ...p.employment.map((x) => EMPLOYMENT[x])].join(", ") || "any workplace / employment")}</p>
    <p class="small">${p.platforms.map((x) => PLATFORM_NAME[x]).join(", ")} · ${p.max_pages} pages</p>
    <div class="row"><button class="btn btn-sm" type="button" data-edit="${p.id}">Edit</button><button class="btn btn-sm" type="button" data-toggle="${p.id}">${p.active ? "Pause" : "Activate"}</button><button class="btn btn-sm btn-danger" type="button" data-del="${p.id}">Delete</button></div>
  </div>`).join("") : '<p class="muted">No search profiles yet.</p>';
}

function fillProfileForm(p) {
  const f = $("#profile-form");
  f.reset();
  $("#profile-error").hidden = true;
  $("#profile-form-title").textContent = p ? `Edit “${p.name}”` : "New profile";
  f.id.value = p?.id || "";
  if (p) {
    for (const k of ["name", "location", "radius_km", "max_age_days", "min_salary", "max_pages"]) f[k].value = p[k] ?? "";
    f.keywords.value = p.keywords.join("\n");
    f.excluded_keywords.value = p.excluded_keywords.join("\n");
    for (const k of ["workplace", "employment", "platforms"]) $$(`input[name="${k}"]`, f).forEach((c) => (c.checked = p[k].includes(c.value)));
    f.active.checked = p.active;
  }
  f.hidden = false;
  f.scrollIntoView({ behavior: "smooth" });
}

function profilePayload(f) {
  const lines = (v) => v.split("\n").map((x) => x.trim()).filter(Boolean);
  return {
    name: f.name.value, location: f.location.value, radius_km: f.radius_km.value, max_age_days: f.max_age_days.value,
    min_salary: f.min_salary.value, max_pages: f.max_pages.value, keywords: lines(f.keywords.value), excluded_keywords: lines(f.excluded_keywords.value),
    workplace: $$('input[name="workplace"]:checked', f).map((c) => c.value), employment: $$('input[name="employment"]:checked', f).map((c) => c.value),
    platforms: $$('input[name="platforms"]:checked', f).map((c) => c.value), active: f.active.checked,
  };
}

function initProfiles() {
  $("#new-profile").addEventListener("click", () => fillProfileForm(null));
  $("#profile-cancel").addEventListener("click", () => ($("#profile-form").hidden = true));
  $("#profile-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      const body = profilePayload(f);
      const d = f.id.value ? await api(`profiles/${f.id.value}`, { method: "PATCH", body }) : await api("profiles", { method: "POST", body });
      state.profiles = f.id.value ? state.profiles.map((p) => (p.id === d.profile.id ? d.profile : p)) : [...state.profiles, d.profile];
      f.hidden = true;
      renderProfiles();
      toast("Profile saved.");
    } catch (err) {
      $("#profile-error").textContent = err.message;
      $("#profile-error").hidden = false;
    }
  });
  $("#profiles-list").addEventListener("click", guard(async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const id = Number(b.dataset.edit || b.dataset.toggle || b.dataset.del);
    const p = state.profiles.find((x) => x.id === id);
    if (b.dataset.edit) fillProfileForm(p);
    if (b.dataset.toggle) {
      const d = await api(`profiles/${id}`, { method: "PATCH", body: { ...p, active: !p.active } });
      state.profiles = state.profiles.map((x) => (x.id === id ? d.profile : x));
      renderProfiles();
    }
    if (b.dataset.del && confirm(`Delete the profile “${p.name}”? Jobs it found stay.`)) {
      await api(`profiles/${id}`, { method: "DELETE" });
      state.profiles = state.profiles.filter((x) => x.id !== id);
      renderProfiles();
    }
  }));
}

// ------------------------------------------------------------------ settings, tax, stats
function taxFormValues() {
  const f = $("#tax-form");
  return {
    tax_year: Number(f.tax_year.value), steuerklasse: Number(f.steuerklasse.value), bundesland: f.bundesland.value, church: f.church.checked,
    kv_type: f.kv_type.value, kv_zusatz: Number(f.kv_zusatz.value), pkv_premium: Number(f.pkv_premium.value), age: Number(f.age.value),
    children: Number(f.children.value), rv_insured: f.rv_insured.checked, av_insured: f.av_insured.checked,
  };
}

function renderCalc() {
  const gross = Number($("#calc-gross").value) || 0;
  const r = grossToNet(gross, taxFormValues());
  const m = (v) => eur2.format(v / 12);
  $("#calc-out").innerHTML = `<dt>Gross / month</dt><dd>${eur2.format(r.grossMonthly)}</dd>
    <dt>Lohnsteuer</dt><dd>− ${m(r.lohnsteuer)}</dd><dt>Solidaritätszuschlag</dt><dd>− ${m(r.soli)}</dd><dt>Kirchensteuer</dt><dd>− ${m(r.kirchensteuer)}</dd>
    <dt>Rentenversicherung</dt><dd>− ${m(r.social.rv)}</dd><dt>Arbeitslosenversicherung</dt><dd>− ${m(r.social.av)}</dd>
    <dt>Krankenversicherung</dt><dd>− ${m(r.social.kv)}</dd><dt>Pflegeversicherung</dt><dd>− ${m(r.social.pv)}</dd>
    <dt class="total">Net / month (estimate)</dt><dd class="total">${eur2.format(r.netMonthly)}</dd><dt>Net / year</dt><dd>${eur2.format(r.net)}</dd>`;
}

function renderSettings() {
  const s = state.settings, f = $("#schedule-form");
  f.schedule_mode.value = s.schedule_mode || "manual";
  f.schedule_hours.value = s.schedule_hours || "";
  $("#custom-hours").hidden = f.schedule_mode.value !== "custom";
  $("#schedule-info").innerHTML = `<dt>Last search</dt><dd>${fmtDateTime(state.run?.requested_at)}</dd>
    <dt>Next scheduled</dt><dd>${state.nextScheduled ? fmtDateTime(state.nextScheduled) : "— (manual)"}</dd>`;
  const t = $("#tax-form");
  for (const k of ["tax_year", "steuerklasse", "bundesland", "kv_type", "kv_zusatz", "pkv_premium", "age", "children"]) t[k].value = state.tax[k] ?? "";
  for (const k of ["church", "rv_insured", "av_insured"]) t[k].checked = Boolean(state.tax[k]);
  renderCalc();
  const w = s.worker_info || {};
  $("#worker-info").innerHTML = `<dt>Status</dt><dd>${state.workerOnline ? "online" : "offline"}</dd><dt>Last seen</dt><dd>${fmtDateTime(s.worker_last_seen)}</dd>
    <dt>Worker</dt><dd>${esc(w.worker_id || "—")}</dd><dt>Version</dt><dd>${esc(w.version || "—")}</dd><dt>Platforms</dt><dd>${esc((w.platforms || []).join(", ") || "—")}</dd>`;
}

function initSettings() {
  $("#bl-select").innerHTML = Object.entries(BUNDESLAENDER).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
  $("#schedule-form").schedule_mode.addEventListener("change", (e) => ($("#custom-hours").hidden = e.target.value !== "custom"));
  $("#schedule-form").addEventListener("submit", guard(async (e) => {
    e.preventDefault();
    const f = e.target;
    const d = await api("settings", { method: "PUT", body: { schedule_mode: f.schedule_mode.value, schedule_hours: f.schedule_hours.value } });
    state.settings = d.settings; state.nextScheduled = d.next_scheduled;
    renderSettings(); toast("Schedule saved.");
  }));
  $("#tax-form").addEventListener("input", renderCalc);
  $("#calc-gross").addEventListener("input", renderCalc);
  $("#tax-form").addEventListener("submit", guard(async (e) => {
    e.preventDefault();
    const d = await api("tax", { method: "PUT", body: taxFormValues() });
    state.tax = d.tax;
    await loadJobs();
    toast(`Saved. ${d.updated} net estimates recalculated.`);
  }));
  $("#password-form").addEventListener("submit", guard(async (e) => {
    e.preventDefault();
    await api("password", { method: "POST", body: { current: e.target.current.value, next: e.target.next.value } });
    e.target.reset(); toast("Password changed. Other sessions are signed out.");
  }));
  $("#logout-btn").addEventListener("click", guard(async () => { await api("logout", { method: "POST" }); location.replace("/jobs/"); }));
}

function bars(el, items) {
  const max = Math.max(1, ...items.map((i) => i.n));
  el.innerHTML = items.length ? items.map((i) => `<div class="bar"><span>${esc(i.label)}</span><span class="bar-track"><span class="bar-fill" data-w="${(i.n / max) * 100}"></span></span><span class="v">${i.n}</span></div>`).join("") : '<p class="muted small">No data yet.</p>';
  $$(".bar-fill", el).forEach((b) => (b.style.width = `${b.dataset.w}%`)); // CSSOM, allowed by the CSP
}

async function loadStats() {
  const { stats: s } = await api("stats");
  const L = { total: "Total", active: "Active", new: "New", selected: "Working on it", applied: "Applied", ignored: "Ignored", reposted: "Reposted", archived: "Offline / expired", with_salary: "With salary" };
  $("#stat-grid").innerHTML = Object.entries(L).map(([k, l]) => `<div><dt>${l}</dt><dd>${s[k] ?? 0}</dd></div>`).join("") +
    `<div><dt>Application rate</dt><dd>${s.total ? Math.round((s.applied / s.total) * 100) : 0}%</dd></div>`;
  const week = (w) => fmtDate(w)?.slice(0, 6) || w;
  bars($("#added-bars"), (s.added_by_week || []).map((x) => ({ label: `wk ${week(x.week)}`, n: x.n })));
  bars($("#applied-bars"), (s.applied_by_week || []).map((x) => ({ label: `wk ${week(x.week)}`, n: x.n })));
  bars($("#platform-bars"), Object.entries(s.by_platform || {}).map(([p, n]) => ({ label: PLATFORM_NAME[p] || p, n })));
}

// ------------------------------------------------------------------ live search
const STATE_TEXT = { added: "Already in your list", ignored: "In your ignored jobs", applied: "Already applied", repost: "Reposted – an earlier ad is in your list" };
let lastResults = [];

function resultItem(r, i) {
  const url = safeUrl(r.url);
  const done = ["added", "ignored", "applied"].includes(r.state);
  const meta = [r.company && `<span>${esc(r.company)}</span>`, r.location && `<span>${esc(r.location)}</span>`,
    r.distance_km != null && `<span>${esc(String(r.distance_km))} km</span>`, r.published_at && `<span>${r.published_approx ? "~" : ""}${fmtDate(r.published_at)}</span>`, `<span class="plat">${esc(PLATFORM_NAME[r.platform] || r.platform)}</span>`].filter(Boolean).join("");
  let act;
  if (r.adding) act = `<button class="btn" type="button" disabled><span class="spinner"></span> Adding…</button>`;
  else if (done) act = `<button class="btn btn-added" type="button" data-show="${r.job_id || ""}" title="Show in my list">✓ ${r.state === "applied" ? "Applied" : r.state === "ignored" ? "Ignored" : "Added"}</button>`;
  else act = `<button class="btn btn-primary" type="button" data-add="${i}">${r.state === "repost" ? "Add (reposted)" : "Add"}</button>`;
  const note = r.message || STATE_TEXT[r.state] || "";
  return `<li class="result${done ? " is-added" : ""}" data-i="${i}">
    <div><h3>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(r.title || "(no title)")}</a>` : esc(r.title)}</h3>
    <div class="meta">${meta}</div>${r.snippet ? `<p class="snippet">${esc(r.snippet)}</p>` : ""}</div>
    <div class="act">${act}${note ? `<small>${esc(note)}</small>` : ""}</div></li>`;
}

function renderResults() {
  const hide = $("#hide-added").checked;
  const items = lastResults.map((r, i) => [r, i]).filter(([r]) => !(hide && ["added", "ignored", "applied"].includes(r.state)));
  $("#results").innerHTML = items.map(([r, i]) => resultItem(r, i)).join("");
  const fresh = lastResults.filter((r) => r.state === "new" || r.state === "repost").length;
  $("#results-count").textContent = `${lastResults.length} jobs found · ${fresh} not in your list yet`;
  $("#results-bar").hidden = !lastResults.length;
  $("#add-all").disabled = !fresh;
}

function renderSources() {
  const on = $$('#search-form input[name="platforms"]:checked').map((c) => PLATFORM_NAME[c.value]);
  $("#sources-label").textContent = on.length ? (on.length > 2 ? `${on.length} sites` : on.join(" + ")) : "no site";
}

function searchForm() {
  const f = $("#search-form");
  return { keyword: f.keyword.value.trim(), location: f.location.value.trim(), radius: f.radius.value, maxAgeDays: f.maxAgeDays.value, excluded: f.excluded.value.trim(),
    platforms: $$('input[name="platforms"]:checked', f).map((c) => c.value) };
}

async function doSearch() {
  const q = searchForm();
  if (!q.keyword) return;
  if (!q.platforms.length) return toast("Choose at least one platform.", true);
  try { localStorage.setItem("jobx-search", JSON.stringify(q)); } catch {}
  const btn = $("#search-btn");
  btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Searching…';
  $("#search-status").innerHTML = `<span class="pill run">Searching ${q.platforms.map((p) => PLATFORM_NAME[p]).join(", ")} …</span>`;
  try {
    const d = await api("search", { method: "POST", body: q });
    lastResults = d.results;
    const notes = [];
    $("#search-status").innerHTML = Object.entries(d.platforms).map(([p, v]) => {
      if (v.message) notes.push(`${PLATFORM_NAME[p]}: ${v.message}`);
      else if (v.notes?.length) notes.push(`${PLATFORM_NAME[p]}: ${v.notes.join(" ")}`);
      const cls = v.state === "ok" ? "ok" : v.state === "blocked" ? "bad" : "warn";
      return `<span class="pill ${cls}">${esc(PLATFORM_NAME[p])}: ${v.state === "ok" ? `${v.count} found` : esc(v.state)}</span>`;
    }).join("") + (d.filtered ? `<span class="pill">${d.filtered} left out by your filters</span>` : "") +
      notes.map((n) => `<p class="note">${esc(n)}</p>`).join("");
    renderResults();
    if (!lastResults.length) $("#results").innerHTML = '<li class="empty">No jobs found. Try another keyword or city.</li>';
  } catch (e) {
    $("#search-status").innerHTML = `<span class="pill bad">${esc(e.message)}</span>`;
    throw e;
  } finally {
    btn.disabled = false; btn.textContent = "Search";
  }
}

async function addResult(i) {
  const r = lastResults[i];
  if (!r || r.adding || !["new", "repost"].includes(r.state)) return false;
  r.adding = true; renderResults();
  try {
    const d = await api("search/add", { method: "POST", body: { result: r } });
    if (d.added) {
      r.state = "added"; r.job_id = d.job.id; r.message = d.partial ? "Added (short text only – full ad on the website)" : "Added to your list";
      if (!state.byId.has(d.job.id)) { state.jobs.unshift(d.job); state.byId.set(d.job.id, d.job); }
      renderJobs();
      return true;
    }
    r.state = /applied/i.test(d.reason) ? "applied" : /ignored/i.test(d.reason) ? "ignored" : "added";
    r.job_id = d.job_id; r.message = d.reason;
    toast(d.reason);
    return false;
  } catch (e) {
    r.message = e.message; toast(e.message, true);
    return false;
  } finally {
    r.adding = false; renderResults();
  }
}

function initSearch() {
  try {
    const q = JSON.parse(localStorage.getItem("jobx-search") || "null");
    if (q) {
      const f = $("#search-form");
      for (const k of ["keyword", "location", "radius", "maxAgeDays", "excluded"]) if (q[k] != null) f[k].value = q[k];
      if (q.platforms?.length) $$('input[name="platforms"]', f).forEach((c) => (c.checked = !c.disabled && q.platforms.includes(c.value)));
    }
  } catch {}
  renderSources();
  $("#search-form").addEventListener("change", (e) => { if (e.target.name === "platforms") renderSources(); });
  $("#search-form").addEventListener("submit", (e) => { e.preventDefault(); $$("details.menu[open]").forEach((d) => (d.open = false)); guard(doSearch)(); });
  $("#hide-added").addEventListener("change", renderResults);
  $("#results").addEventListener("click", async (e) => {
    const add = e.target.closest("[data-add]");
    if (add) { if (await addResult(Number(add.dataset.add))) toast("Added to your list."); return; }
    const show = e.target.closest("[data-show]");
    if (show && show.dataset.show) { location.hash = "#jobs"; setTimeout(() => openDetails(Number(show.dataset.show)).catch(() => {}), 50); }
  });
  $("#add-all").addEventListener("click", async () => {
    const todo = lastResults.map((r, i) => [r, i]).filter(([r]) => r.state === "new" || r.state === "repost");
    if (!todo.length || !confirm(`Add ${todo.length} jobs to your list?`)) return;
    let n = 0;
    for (const [, i] of todo) if (await addResult(i)) n++;
    toast(`${n} jobs added to your list.`);
  });
  $("#profile-pick")?.addEventListener("change", (e) => {
    const p = state.profiles.find((x) => x.id === Number(e.target.value));
    if (!p) return;
    const f = $("#search-form");
    f.keyword.value = p.keywords.join(", ");
    f.location.value = p.location || "";
    f.excluded.value = (p.excluded_keywords || []).join(", ");
    f.maxAgeDays.value = [1, 3, 7, 14, 30].includes(p.max_age_days) ? String(p.max_age_days) : "";
    $$('input[name="platforms"]', f).forEach((c) => (c.checked = !c.disabled && p.platforms.includes(c.value)));
  });
}

function renderProfilePick() {
  if (!$("#profile-pick")) return;
  $("#profile-pick").innerHTML = '<option value="">—</option>' + state.profiles.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
}

// ------------------------------------------------------------------ boot
function renderWorker() {
  const recent = state.settings.worker_last_seen && Date.now() - Date.parse(state.settings.worker_last_seen) < 7 * 86400000;
  $("#worker-pill").hidden = !recent;
  $("#find-btn").hidden = !recent;
  const p = $("#worker-pill");
  p.textContent = state.workerOnline ? "worker online" : "worker offline";
  p.className = `pill ${state.workerOnline ? "ok" : "bad"}`;
  p.title = state.settings.worker_last_seen ? `Last seen ${fmtDateTime(state.settings.worker_last_seen)}` : "The crawler worker has never connected.";
}

async function refreshBootstrap() {
  const d = await api("bootstrap");
  state.settings = d.settings; state.tax = d.tax; state.profiles = d.profiles; state.stats = d.stats;
  state.nextScheduled = d.next_scheduled; state.workerOnline = d.worker_online;
  const prevActive = state.run && ACTIVE.includes(state.run.status);
  if (!prevActive) state.run = d.run;
  renderWorker(); renderRun(); renderProfiles(); renderProfilePick();
  return d;
}

async function boot() {
  initTheme();
  initJobs(); initRun(); initRuns(); initProfiles(); initSettings(); initSearch();
  const d = await refreshBootstrap();
  state.filters = { ...structuredClone(DEFAULT_FILTERS), ...(d.settings.filters || {}) };
  syncFilterForm();
  await loadJobs();
  if (state.run && ACTIVE.includes(state.run.status)) { $("#run-panel").hidden = false; pollRun(); }
  else if (state.run) $("#run-panel").dataset.dismissed = String(state.run.id), ($("#run-panel").hidden = true);
  window.addEventListener("hashchange", showTab);
  showTab();
  // keep worker status and scheduled runs fresh
  setInterval(() => refreshBootstrap().then(() => {
    if (state.run && ACTIVE.includes(state.run.status) && !state.pollTimer) pollRun();
    if (state.run && ACTIVE.includes(state.run.status)) { $("#run-panel").hidden = false; pollRun(); }
  }).catch(() => {}), 60000);
}

document.addEventListener("DOMContentLoaded", () => guard(boot)());
