// JobX request handler for every URL under /jobs (dashboard pages, dashboard API, worker API).
// Mounted by the khaledux.de site Worker (src/deploy-site.mjs).
import { db, DbError } from "./db.mjs";
import {
  COOKIE, createSession, readSession, sessionCookie, hashPassword, verifyPassword, tooManyAttempts, clientIp,
  isWorker, sameOrigin,
} from "./auth.mjs";
import { grossToNet, settingsHash, DEFAULT_SETTINGS } from "../web/public/lib/tax.mjs";
import { isValidTransition } from "../web/public/lib/status.mjs";
import { runSearch, addJob } from "./search/index.mjs";

const PRIVATE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};
const PLATFORMS = ["stepstone", "linkedin", "indeed", "kleinanzeigen", "arbeitsagentur"];
const LIST_COLUMNS =
  "id,title,company,company_url,location,published_at,published_approx,salary_min,salary_max,salary_text,net_month_min,net_month_max," +
  "experience_years,experience_text,languages,employment_type,workplace,url,apply_url,platform,status,status_changed_at,applied_at," +
  "ignored,ignored_at,is_repost,repost_of,archived,notes,seen_at,created_at,last_verified_at,job_sources(platform,url)";
const ACTIVE_RUN = "status=in.(requested,running,stopping)";
const STALE_MINUTES = 4; // a running search without a worker heartbeat for this long is marked failed

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...PRIVATE_HEADERS, "Content-Type": "application/json; charset=utf-8", ...extra } });
const fail = (status, message) => json({ error: message }, status);

async function body(request) {
  try { return await request.json(); } catch { return {}; }
}

function scheduleHours(settings) {
  return { "6h": 6, "12h": 12, "24h": 24, custom: Number(settings.schedule_hours) || null }[settings.schedule_mode] || null;
}

async function markStaleRuns(store) {
  const before = new Date(Date.now() - STALE_MINUTES * 60000).toISOString();
  await store.update("search_runs", `status=in.(running,stopping)&heartbeat_at=lt.${before}`, {
    status: "failed", finished_at: new Date().toISOString(), error: "The crawler worker stopped responding.",
  });
  // a requested run that no worker picked up within 30 minutes is dropped
  const old = new Date(Date.now() - 30 * 60000).toISOString();
  await store.update("search_runs", `status=eq.requested&requested_at=lt.${old}`, {
    status: "failed", finished_at: new Date().toISOString(), error: "No crawler worker picked up the search (is the worker running?).",
  });
}

async function nextScheduled(store, settings) {
  const h = scheduleHours(settings);
  if (!h) return null;
  const last = await store.one("search_runs", "select=requested_at&order=requested_at.desc");
  return last ? new Date(Date.parse(last.requested_at) + h * 3600000).toISOString() : new Date().toISOString();
}

function publicSettings(s) {
  const { password_hash, ...rest } = s || {};
  return rest;
}

function withPlatforms(j) {
  const sources = j.job_sources || [];
  delete j.job_sources;
  j.platforms = [...new Set([j.platform, ...sources.map((s) => s.platform)])];
  j.sources = sources;
  return j;
}

// ---------------------------------------------------------------- net salary estimates
async function taxSettings(store) {
  return (await store.one("tax_settings", "select=*&id=eq.1")) || { ...DEFAULT_SETTINGS };
}

async function recomputeNets(store, tax) {
  const hash = settingsHash(tax);
  const rows = await store.all("jobs", "select=id,salary_min,salary_max&or=(salary_min.not.is.null,salary_max.not.is.null)");
  const out = rows.map((r) => ({
    id: r.id,
    min: r.salary_min != null ? grossToNet(Number(r.salary_min), tax).netMonthly : null,
    max: r.salary_max != null ? grossToNet(Number(r.salary_max), tax).netMonthly : null,
  }));
  for (let i = 0; i < out.length; i += 500) await store.rpc("set_net_estimates", { p_rows: out.slice(i, i + 500), p_hash: hash });
  return out.length;
}

// ---------------------------------------------------------------- validation helpers
const str = (v, max = 500) => (v === undefined || v === null ? null : String(v).trim().slice(0, max) || null);
const strList = (v, max = 30) => (Array.isArray(v) ? v : String(v || "").split(/[\n,]/)).map((x) => String(x).trim()).filter(Boolean).slice(0, max).map((x) => x.slice(0, 120));
const intOrNull = (v, lo, hi) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null;
};

function profileFromBody(b) {
  return {
    name: str(b.name, 120) || "Search",
    keywords: strList(b.keywords),
    excluded_keywords: strList(b.excluded_keywords),
    location: str(b.location, 120),
    radius_km: intOrNull(b.radius_km, 0, 500),
    workplace: strList(b.workplace).filter((x) => ["remote", "hybrid", "onsite"].includes(x)),
    employment: strList(b.employment).filter((x) => ["full_time", "part_time"].includes(x)),
    max_age_days: intOrNull(b.max_age_days, 1, 90),
    min_salary: intOrNull(b.min_salary, 0, 1000000),
    platforms: strList(b.platforms).filter((x) => PLATFORMS.includes(x)),
    max_pages: intOrNull(b.max_pages, 1, 20) || 3,
    active: b.active !== false,
    updated_at: new Date().toISOString(),
  };
}

function taxFromBody(b) {
  const bl = ["BW", "BY", "BE", "BB", "HB", "HH", "HE", "MV", "NI", "NW", "RP", "SL", "SN", "ST", "SH", "TH"];
  return {
    tax_year: [2025, 2026].includes(Number(b.tax_year)) ? Number(b.tax_year) : 2026,
    steuerklasse: intOrNull(b.steuerklasse, 1, 6) || 1,
    bundesland: bl.includes(b.bundesland) ? b.bundesland : "RP",
    church: Boolean(b.church),
    kv_type: b.kv_type === "pkv" ? "pkv" : "gkv",
    kv_zusatz: Math.min(10, Math.max(0, Number(b.kv_zusatz) || 0)),
    pkv_premium: Math.min(5000, Math.max(0, Number(b.pkv_premium) || 0)),
    age: intOrNull(b.age, 15, 80) || 30,
    children: intOrNull(b.children, 0, 10) || 0,
    rv_insured: b.rv_insured !== false,
    av_insured: b.av_insured !== false,
    updated_at: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------- dashboard API (session)
async function dashboardApi(request, env, store, path, settings) {
  const method = request.method;
  const id = (path.match(/\/(\d+)(?:\/|$)/) || [])[1];

  if (path === "bootstrap" && method === "GET") {
    await markStaleRuns(store);
    const [tax, profiles, runs, stats] = await Promise.all([
      taxSettings(store),
      store.select("search_profiles", "select=*&order=id"),
      store.select("search_runs", "select=*&order=id.desc&limit=1"),
      store.rpc("stats"),
    ]);
    const s = await store.one("user_settings", "select=*&id=eq.1");
    return json({
      settings: publicSettings(s), tax, profiles, run: runs[0] || null, stats,
      next_scheduled: await nextScheduled(store, s),
      worker_online: Boolean(s.worker_last_seen && Date.now() - Date.parse(s.worker_last_seen) < 3 * 60000),
    });
  }

  if (path === "jobs" && method === "GET") {
    const rows = await store.all("jobs", `select=${LIST_COLUMNS}&order=created_at.desc`);
    return json({ jobs: rows.map(withPlatforms) });
  }
  if (/^jobs\/\d+$/.test(path) && method === "GET") {
    const job = await store.one("jobs", `select=*,job_sources(*),job_status_history(*)&id=eq.${id}`);
    return job ? json({ job }) : fail(404, "Job not found");
  }
  if (/^jobs\/\d+\/status$/.test(path) && method === "POST") {
    const b = await body(request);
    const job = await store.one("jobs", `select=status&id=eq.${id}`);
    if (!job) return fail(404, "Job not found");
    if (!isValidTransition(job.status, b.status)) return fail(409, "The status changed in the meantime. Reload the list.");
    return json({ job: await store.rpc("set_status", { p_job: Number(id), p_status: Number(b.status) }) });
  }
  if (/^jobs\/\d+\/ignore$/.test(path) && method === "POST") {
    const b = await body(request);
    return json({ job: await store.rpc("set_ignored", { p_job: Number(id), p_ignored: Boolean(b.ignored) }) });
  }
  if (/^jobs\/\d+$/.test(path) && method === "PATCH") {
    const b = await body(request);
    const patch = {};
    if (b.notes !== undefined) patch.notes = String(b.notes).slice(0, 20000);
    if (b.seen) patch.seen_at = new Date().toISOString();
    if (b.applied_at !== undefined) patch.applied_at = b.applied_at ? new Date(b.applied_at).toISOString() : null;
    if (b.archived !== undefined) {
      patch.archived = Boolean(b.archived);
      patch.archived_at = b.archived ? new Date().toISOString() : null;
    }
    if (!Object.keys(patch).length) return fail(400, "Nothing to update");
    const [job] = await store.update("jobs", `id=eq.${id}`, patch);
    if (b.archived !== undefined) await store.insert("job_status_history", [{ job_id: Number(id), field: "archived", new_value: String(Boolean(b.archived)) }], false);
    return json({ job });
  }
  if (/^jobs\/\d+$/.test(path) && method === "DELETE") {
    await store.remove("jobs", `id=eq.${id}`);
    return json({ ok: true });
  }
  if (path === "jobs/seen" && method === "POST") {
    const b = await body(request);
    const now = new Date().toISOString();
    if (b.all) await store.update("jobs", "seen_at=is.null", { seen_at: now });
    else if (Array.isArray(b.ids) && b.ids.length) await store.update("jobs", `id=in.(${b.ids.map(Number).filter(Boolean).join(",")})&seen_at=is.null`, { seen_at: now });
    return json({ ok: true });
  }

  // live search: results are only shown; the user adds jobs one by one (stored as "booked")
  if (path === "search" && method === "POST") {
    try { return json(await runSearch(store, await body(request))); } catch (e) { if (e.status) return fail(e.status, e.message); throw e; }
  }
  if (path === "search/add" && method === "POST") {
    const tax = await taxSettings(store);
    const hash = settingsHash(tax);
    const netFor = (min, max) => {
      const n = (v) => (v == null ? null : grossToNet(Number(v), tax).netMonthly);
      const r = { min: n(min), max: n(max) };
      return { ...r, hash: r.min != null || r.max != null ? hash : null };
    };
    try {
      const d = await addJob(store, await body(request), netFor);
      if (d.job) d.job = withPlatforms(d.job);
      return json(d);
    } catch (e) { if (e.status) return fail(e.status, e.message); throw e; }
  }

  // profiles
  if (path === "profiles" && method === "GET") return json({ profiles: await store.select("search_profiles", "select=*&order=id") });
  if (path === "profiles" && method === "POST") {
    const p = profileFromBody(await body(request));
    if (!p.keywords.length) return fail(400, "Add at least one job title or keyword.");
    if (!p.platforms.length) return fail(400, "Enable at least one platform.");
    return json({ profile: (await store.insert("search_profiles", [p]))[0] });
  }
  if (/^profiles\/\d+$/.test(path) && method === "PATCH") {
    const p = profileFromBody(await body(request));
    if (!p.keywords.length) return fail(400, "Add at least one job title or keyword.");
    return json({ profile: (await store.update("search_profiles", `id=eq.${id}`, p))[0] });
  }
  if (/^profiles\/\d+$/.test(path) && method === "DELETE") {
    await store.remove("search_profiles", `id=eq.${id}`);
    return json({ ok: true });
  }

  // tax settings (recomputes every stored net estimate)
  if (path === "tax" && method === "PUT") {
    const t = taxFromBody(await body(request));
    const [tax] = await store.update("tax_settings", "id=eq.1", t);
    const updated = await recomputeNets(store, tax);
    return json({ tax, updated });
  }

  // user settings: schedule + persisted filters
  if (path === "settings" && method === "PUT") {
    const b = await body(request);
    const patch = { updated_at: new Date().toISOString() };
    if (b.schedule_mode !== undefined) {
      if (!["manual", "6h", "12h", "24h", "custom"].includes(b.schedule_mode)) return fail(400, "Invalid schedule");
      patch.schedule_mode = b.schedule_mode;
      patch.schedule_hours = b.schedule_mode === "custom" ? intOrNull(b.schedule_hours, 1, 168) : null;
      if (b.schedule_mode === "custom" && !patch.schedule_hours) return fail(400, "Enter an interval between 1 and 168 hours.");
    }
    if (b.filters !== undefined) patch.filters = typeof b.filters === "object" && b.filters ? b.filters : {};
    const [s] = await store.update("user_settings", "id=eq.1", patch);
    return json({ settings: publicSettings(s), next_scheduled: await nextScheduled(store, s) });
  }
  if (path === "password" && method === "POST") {
    const b = await body(request);
    if (!(await verifyPassword(String(b.current || ""), settings.password_hash))) return fail(403, "The current password is wrong.");
    if (String(b.next || "").length < 12) return fail(400, "Use at least 12 characters.");
    const version = settings.session_version + 1;
    await store.update("user_settings", "id=eq.1", { password_hash: await hashPassword(String(b.next)), session_version: version });
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(await createSession(env, version)) });
  }

  // search runs
  if (path === "runs" && method === "GET") {
    return json({ runs: await store.select("search_runs", "select=*&order=id.desc&limit=50") });
  }
  if (path === "runs" && method === "POST") {
    await markStaleRuns(store);
    const active = await store.select("search_profiles", "select=id&active=eq.true");
    if (!active.length) return fail(400, "Create or activate a search profile first.");
    try {
      const [run] = await store.insert("search_runs", [{ trigger: "manual", status: "requested" }]);
      return json({ run });
    } catch (e) {
      if (e instanceof DbError && e.status === 409) return fail(409, "A search is already running.");
      throw e;
    }
  }
  if (/^runs\/\d+$/.test(path) && method === "GET") {
    const after = Number(new URL(request.url).searchParams.get("after") || 0);
    const [run] = await store.select("search_runs", `select=*&id=eq.${id}`);
    if (!run) return fail(404, "Run not found");
    const logs = await store.select("search_logs", `select=*&run_id=eq.${id}&id=gt.${after}&order=id&limit=500`);
    return json({ run, logs });
  }
  if (/^runs\/\d+\/stop$/.test(path) && method === "POST") {
    const [run] = await store.update("search_runs", `id=eq.${id}&status=in.(requested,running)`, { status: "stopping" });
    if (run && !run.started_at) await store.update("search_runs", `id=eq.${id}`, { status: "stopped", finished_at: new Date().toISOString() });
    return json({ run: run || null });
  }
  if (path === "stats" && method === "GET") return json({ stats: await store.rpc("stats") });

  return fail(404, "Unknown endpoint");
}

// ---------------------------------------------------------------- worker API (bearer token)
async function workerApi(request, env, store, path) {
  const b = request.method === "POST" ? await body(request) : {};
  const id = (path.match(/\/(\d+)(?:\/|$)/) || [])[1];

  if (path === "heartbeat") {
    await markStaleRuns(store);
    const now = new Date().toISOString();
    const [s] = await store.update("user_settings", "id=eq.1", {
      worker_last_seen: now,
      worker_info: { worker_id: str(b.worker_id, 80), version: str(b.version, 40), host: str(b.host, 80), platforms: strList(b.platforms) },
    });
    // scheduled searches: create a run when the interval has passed and nothing is active
    const next = await nextScheduled(store, s);
    if (next && Date.parse(next) <= Date.now()) {
      const active = await store.select("search_runs", `select=id&${ACTIVE_RUN}`);
      const profiles = await store.select("search_profiles", "select=id&active=eq.true");
      if (!active.length && profiles.length) {
        try { await store.insert("search_runs", [{ trigger: "schedule", status: "requested" }], false); } catch (e) { if (!(e instanceof DbError && e.status === 409)) throw e; }
      }
    }
    const pending = await store.select("search_runs", "select=id&status=eq.requested&limit=1");
    return json({ ok: true, pending: pending.length > 0, next_scheduled: await nextScheduled(store, s) });
  }
  if (path === "claim") {
    const rows = await store.rpc("claim_run", { p_worker: str(b.worker_id, 80) || "worker" });
    const run = rows[0] || null;
    if (!run) return json({ run: null });
    const profiles = await store.select("search_profiles", "select=*&active=eq.true&order=id");
    return json({ run, profiles });
  }
  if (/^runs\/\d+\/progress$/.test(path)) {
    const patch = { heartbeat_at: new Date().toISOString() };
    if (b.current_platform !== undefined) patch.current_platform = str(b.current_platform, 40);
    if (b.counters) patch.counters = b.counters;
    if (b.platform_results) patch.platform_results = b.platform_results;
    const [run] = await store.update("search_runs", `id=eq.${id}`, patch);
    const logs = (b.logs || []).slice(0, 200).map((l) => ({
      run_id: Number(id), level: ["debug", "info", "warning", "error"].includes(l.level) ? l.level : "info",
      platform: str(l.platform, 40), message: String(l.message || "").slice(0, 2000),
    }));
    if (logs.length) await store.insert("search_logs", logs, false);
    return json({ stop: run?.status === "stopping" });
  }
  if (/^runs\/\d+\/finish$/.test(path)) {
    const status = ["completed", "stopped", "failed"].includes(b.status) ? b.status : "completed";
    await store.update("search_runs", `id=eq.${id}`, {
      status, finished_at: new Date().toISOString(), current_platform: null,
      counters: b.counters || {}, platform_results: b.platform_results || {}, error: str(b.error, 2000),
    });
    if (b.platform_status && typeof b.platform_status === "object") {
      const s = await store.one("user_settings", "select=platform_status&id=eq.1");
      const merged = { ...(s?.platform_status || {}) };
      for (const [p, v] of Object.entries(b.platform_status)) if (PLATFORMS.includes(p)) merged[p] = { ...(merged[p] || {}), ...v };
      await store.update("user_settings", "id=eq.1", { platform_status: merged });
    }
    const archived = await store.rpc("archive_jobs", { p_ids: (b.archive_ids || []).map(Number).filter(Boolean) });
    return json({ ok: true, archived });
  }
  if (path === "lookup") return json(await store.rpc("lookup_candidates", { p: (b.candidates || []).slice(0, 500) }));
  if (path === "import") {
    const tax = await taxSettings(store);
    const hash = settingsHash(tax);
    const items = (b.items || []).slice(0, 200).map((it) => {
      const j = { ...it.job };
      const net = (v) => (v == null ? null : grossToNet(Number(v), tax).netMonthly);
      j.net_month_min = net(j.salary_min);
      j.net_month_max = net(j.salary_max);
      j.net_settings_hash = j.net_month_min != null || j.net_month_max != null ? hash : null;
      if (!PLATFORMS.includes(j.platform)) j.platform = "stepstone";
      return { ...it, job: j };
    });
    return json({ results: items.length ? await store.rpc("import_jobs", { p: items }) : [] });
  }
  if (path === "add-sources") return json({ added: await store.rpc("add_sources", { p: (b.sources || []).slice(0, 500) }) });
  if (path === "touch") return json({ touched: await store.rpc("touch_sources", { p: (b.sources || []).slice(0, 1000) }) });
  if (path === "verification-queue") return json({ jobs: await store.rpc("verification_queue", { p_limit: intOrNull(b.limit, 1, 100) || 20 }) });
  if (path === "settings") return json({ tax: await taxSettings(store) });
  return fail(404, "Unknown worker endpoint");
}

// ---------------------------------------------------------------- entry point
export async function handleJobs(request, env, ctx, serveFile) {
  const url = new URL(request.url);
  const p = url.pathname;
  const withPrivate = (res) => {
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(PRIVATE_HEADERS)) h.set(k, v);
    return new Response(res.body, { status: res.status, headers: h });
  };
  if (p === "/jobs") return Response.redirect(`${url.origin}/jobs/${url.search}`, 301);

  let store;
  try { store = db(env); } catch (e) {
    return p.startsWith("/jobs/api/") ? fail(503, e.message) : withPrivate(serveFile("/jobs/setup.html", 503));
  }

  try {
    // ---- worker API (bearer token, no cookies)
    if (p.startsWith("/jobs/api/worker/")) {
      if (!isWorker(env, request)) return fail(401, "Invalid worker token");
      return await workerApi(request, env, store, p.slice("/jobs/api/worker/".length));
    }

    const settings = await store.one("user_settings", "select=*&id=eq.1");

    // ---- login / logout
    if (p === "/jobs/api/login" && request.method === "POST") {
      if (!sameOrigin(request)) return fail(403, "Forbidden");
      const ip = clientIp(request);
      if (await tooManyAttempts(store, ip)) return fail(429, "Too many failed attempts. Try again in 15 minutes.");
      const b = await body(request);
      const ok = await verifyPassword(String(b.password || ""), settings?.password_hash);
      await store.insert("auth_attempts", [{ ip, ok }], false);
      if (!ok) return fail(401, "Wrong password.");
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(await createSession(env, settings.session_version)) });
    }
    if (p === "/jobs/api/logout" && request.method === "POST") {
      return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=; Path=/jobs; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
    }

    // public assets of the login page
    if (p === "/jobs/assets/login.js" || p === "/jobs/assets/jobx.css") return withPrivate(serveFile(p));

    const session = await readSession(env, request, settings?.session_version);
    if (p.startsWith("/jobs/api/")) {
      if (!session) return fail(401, "Not signed in");
      if (request.method !== "GET" && !sameOrigin(request)) return fail(403, "Forbidden");
      return await dashboardApi(request, env, store, p.slice("/jobs/api/".length), settings);
    }
    if (!session) return withPrivate(serveFile("/jobs/login.html", p === "/jobs/" ? 200 : 401));
    if (p === "/jobs/" || p === "/jobs/index.html") return withPrivate(serveFile("/jobs/index.html"));
    return withPrivate(serveFile(p));
  } catch (e) {
    console.error("jobx", e?.stack || e);
    return fail(e instanceof DbError ? 502 : 500, e instanceof DbError ? "Database request failed." : "Internal error.");
  }
}
