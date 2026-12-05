// Live search from the dashboard: search -> results marked "already added" -> user adds jobs one by one.
import { SEARCH, fetchDetail, jobFromResult } from "./platforms.mjs";
import { Blocked } from "./net.mjs";
import { complete } from "./extract.mjs";
import { decide } from "./dedup.mjs";
import { canonicalUrl, descriptionFingerprint, fold, normCompany, normLocation, normTitle } from "./normalize.mjs";

export const PLATFORMS = ["stepstone", "kleinanzeigen", "arbeitsagentur", "indeed", "linkedin"];
const HOSTS = { stepstone: "www.stepstone.de", kleinanzeigen: "www.kleinanzeigen.de", arbeitsagentur: "www.arbeitsagentur.de", indeed: "de.indeed.com" };
const num = (v) => (Number.isFinite(Number(v)) && Number(v) >= 1000 && Number(v) <= 1000000 ? Math.round(Number(v)) : null);
const SAVED = 0; // added jobs start normal (grey); the user marks them blue (working on it) and green (applied)

function candidate(r, i, fp = null) {
  return {
    i, platform: r.platform, platform_job_id: r.platform_job_id || null, canonical_url: canonicalUrl(r.url),
    title_norm: normTitle(r.title), company_norm: normCompany(r.company), location_norm: normLocation(r.location), fp,
    published_at: r.published_at || null,
  };
}

function stateOf(d) {
  switch (d.action) {
    case "known": case "duplicate": return "added";
    case "skip_ignored": return "ignored";
    case "skip_applied": return "applied";
    case "repost": return "repost";
    default: return "new";
  }
}

/** Runs one search on the selected platforms (in parallel) and marks results that are already in the list. */
export async function runSearch(store, body) {
  const keywords = String(body.keyword || "").split(/[,\n]/).map((k) => k.trim()).filter(Boolean).slice(0, 5);
  if (!keywords.length) throw Object.assign(new Error("Enter a job title or keyword."), { status: 400 });
  const location = String(body.location || "").trim().slice(0, 80) || null;
  const platforms = (Array.isArray(body.platforms) ? body.platforms : PLATFORMS).filter((p) => PLATFORMS.includes(p));
  const maxAge = Number(body.maxAgeDays) > 0 ? Number(body.maxAgeDays) : null;
  const radius = [5, 10, 20, 25, 50, 100, 200].includes(Number(body.radius)) ? Number(body.radius) : null;
  const excluded = String(body.excluded || "").split(/[,\n]/).map((x) => fold(x.trim())).filter(Boolean);
  const started = new Date().toISOString();

  const perPlatform = {};
  await Promise.all(platforms.map(async (p) => {
    const res = { state: "ok", count: 0, notes: [], message: null };
    perPlatform[p] = res;
    const items = [];
    for (const kw of keywords) {
      try {
        const r = await SEARCH[p]({ keyword: kw, location, radius, maxAgeDays: maxAge });
        items.push(...r.results.map((x) => ({ ...x, keyword: kw })));
        if (r.note && !res.notes.includes(r.note)) res.notes.push(r.note);
      } catch (e) {
        res.state = e instanceof Blocked ? "blocked" : "error";
        res.message = e instanceof Blocked ? `${e.kind}: ${e.message}` : String(e.message || e);
        break; // a blocked platform is not asked again for the other keywords
      }
    }
    res.items = items;
  }));

  // merge, de-duplicate within the results, apply age and excluded-keyword filters
  const seen = new Set(), results = [];
  let filtered = 0;
  for (const p of platforms) {
    for (const r of perPlatform[p].items) {
      const key = `${r.platform}:${r.platform_job_id || r.url}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (maxAge && r.published_at && Date.now() - Date.parse(r.published_at) > maxAge * 86400000) { filtered++; continue; }
      const hay = fold(`${r.title} ${r.snippet || ""}`);
      if (excluded.some((x) => hay.includes(x))) { filtered++; continue; }
      results.push(r);
    }
    perPlatform[p].count = perPlatform[p].items.filter((r) => results.includes(r)).length;
    delete perPlatform[p].items;
  }

  // mark results that are already in the list (same listing, or the same job from another listing/platform)
  if (results.length) {
    const cands = results.map((r, i) => candidate(r, i));
    const found = await store.rpc("lookup_candidates", { p: cands });
    const jobIds = new Set();
    cands.forEach((c, i) => {
      const d = decide(c, found.sources.filter((s) => s.i === i), found.jobs.filter((j) => j.i === i));
      results[i].state = stateOf(d);
      results[i].job_id = d.job_id || null;
      if (d.job_id) jobIds.add(d.job_id);
    });
    if (jobIds.size) {
      const rows = await store.select("jobs", `select=id,status,ignored&id=in.(${[...jobIds].join(",")})`);
      const byId = new Map(rows.map((j) => [j.id, j]));
      for (const r of results) if (r.job_id && byId.has(r.job_id)) r.job_status = byId.get(r.job_id).status;
    }
  }

  // history (counts only) and per-platform status
  const counters = { discovered: results.length + filtered, new: results.filter((r) => r.state === "new" || r.state === "repost").length,
    duplicates: results.filter((r) => r.state === "added").length, skipped_ignored: results.filter((r) => r.state === "ignored").length,
    skipped_applied: results.filter((r) => r.state === "applied").length, reposted: results.filter((r) => r.state === "repost").length, filtered,
    errors: Object.values(perPlatform).filter((x) => x.state === "error").length };
  const platform_results = Object.fromEntries(Object.entries(perPlatform).map(([p, v]) => [p, { state: v.state, discovered: v.count, message: v.message || v.notes.join(" ") || null }]));
  try {
    await store.insert("search_runs", [{ trigger: "live", status: "completed", requested_at: started, started_at: started, finished_at: new Date().toISOString(),
      worker_id: `live: ${keywords.join(", ")}${location ? ` · ${location}` : ""}`.slice(0, 200), counters, platform_results }], false);
    const s = await store.one("user_settings", "select=platform_status&id=eq.1");
    const ps = { ...(s?.platform_status || {}) };
    const now = new Date().toISOString();
    for (const [p, v] of Object.entries(perPlatform)) {
      ps[p] = { ...(ps[p] || {}), state: v.state, last_attempt: now, message: v.message || `${v.count} found`, ...(v.state === "ok" ? { last_success: now } : {}) };
    }
    await store.update("user_settings", "id=eq.1", { platform_status: ps });
  } catch (e) { console.error("jobx search history", e); }

  return { results, platforms: perPlatform, filtered, keywords, location, radius };
}

/** Loads the ad, extracts all fields and adds it to the list as "saved" (status 0) unless it is already there. */
export async function addJob(store, body, netFor) {
  const r = body.result || {};
  if (!HOSTS[r.platform]) throw Object.assign(new Error("This platform cannot be added."), { status: 400 });
  let url;
  try { url = new URL(r.url); } catch { throw Object.assign(new Error("Invalid ad URL."), { status: 400 }); }
  if (url.protocol !== "https:" || url.host !== HOSTS[r.platform]) throw Object.assign(new Error("The ad URL does not belong to the platform."), { status: 400 });

  // 1) same listing already stored? (no request to the platform needed)
  const quick = await store.rpc("lookup_candidates", { p: [candidate({ ...r, url: url.href }, 0)] });
  if (quick.sources.length) {
    const s = quick.sources[0];
    const reason = s.ignored ? "This ad is in your ignored jobs." : s.status === 2 ? "You already applied for this job." : "This ad is already in your list.";
    return { already: true, job_id: s.job_id, reason };
  }

  // 2) load and extract the full ad
  const stub = { platform: r.platform, platform_job_id: r.platform_job_id, url: url.href, title: r.title, company: r.company,
    location: r.location, published_at: r.published_at, published_approx: r.published_approx, work_from_home: r.work_from_home,
    external_url: typeof r.external_url === "string" && /^https:\/\//.test(r.external_url) ? r.external_url : null,
    // result-only fields (used for Indeed, whose ad pages robots.txt does not allow); typed and size-limited
    snippet: String(r.snippet || "").slice(0, 600), salary_text: r.salary_text ? String(r.salary_text).slice(0, 120) : null,
    salary_min: num(r.salary_min), salary_max: num(r.salary_max), job_types: Array.isArray(r.job_types) ? r.job_types.map(String).slice(0, 5) : [] };
  let job;
  try {
    job = complete(await fetchDetail(stub));
  } catch (e) {
    if (/no longer online/i.test(e.message)) throw Object.assign(new Error(e.message), { status: 410 });
    // the ad page could not be loaded (e.g. HTTP 520, timeout, refused): save the job from the search result instead
    if (!stub.title) throw Object.assign(new Error(e instanceof Blocked ? `The platform refused the request (${e.kind}).` : e.message), { status: 502 });
    job = complete(jobFromResult(stub));
  }
  if (!job.title) throw Object.assign(new Error("The ad could not be read."), { status: 502 });

  // 3) same job from another listing or platform?
  const fp = await descriptionFingerprint(job.description_text);
  const c = candidate({ ...stub, ...job, url: url.href }, 0, fp);
  const found = await store.rpc("lookup_candidates", { p: [c] });
  const d = decide(c, found.sources, found.jobs);
  const src = { platform: r.platform, platform_job_id: r.platform_job_id || null, url: url.href, canonical_url: c.canonical_url,
    apply_url: job.apply_url || null, published_at: job.published_at || null };
  if (["known", "duplicate", "skip_ignored", "skip_applied"].includes(d.action)) {
    await store.rpc("add_sources", { p: [{ job_id: d.job_id, ...src }] });
    const reason = { skip_ignored: "This job is in your ignored jobs.", skip_applied: "You already applied for this job." }[d.action]
      || "This job is already in your list (same company, title and location).";
    return { already: true, job_id: d.job_id, reason };
  }

  const net = netFor(job.salary_min, job.salary_max);
  const row = {
    title: job.title.slice(0, 500), company: job.company || null, company_url: job.company_url || null, location: job.location || null,
    published_at: job.published_at || null, published_approx: Boolean(job.published_approx), salary_min: job.salary_min, salary_max: job.salary_max,
    salary_text: job.salary_text || null, net_month_min: net.min, net_month_max: net.max, net_settings_hash: net.hash,
    experience_years: job.experience_years, experience_text: job.experience_text || null, languages: job.languages || [],
    employment_type: job.employment_type || null, workplace: job.workplace || null, description_text: job.description_text || "",
    description_html: job.description_html, description_fp: fp, url: url.href, apply_url: job.apply_url || null, platform: r.platform,
    title_norm: c.title_norm, company_norm: c.company_norm, location_norm: c.location_norm,
    is_repost: d.action === "repost", repost_of: d.action === "repost" ? d.job_id : null, valid_through: job.valid_through || null,
    status: SAVED, seen_at: new Date().toISOString(),
  };
  const [res] = await store.rpc("import_jobs", { p: [{ i: 0, job: row, sources: [src] }] });
  if (!res?.id) return { already: true, job_id: null, reason: "This ad is already in your list." };
  const [saved] = await store.select("jobs", `select=*,job_sources(platform,url)&id=eq.${res.id}`);
  return { added: true, job: saved, repost: d.action === "repost", partial: Boolean(job.partial) };
}
