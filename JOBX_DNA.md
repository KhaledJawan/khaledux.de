# JobX — DNA

JobX is a private, automated job search for one person, at **https://www.khaledux.de/jobs/**.
You search StepStone, Kleinanzeigen and the Bundesagentur für Arbeit from the dashboard (all of Germany or
around a city), add the jobs you want to **My list**, and JobX tells you when a result is already in your list. It removes duplicates, estimates
net salaries and keeps track of applications. No AI APIs, no LLMs, no paid job APIs.

This file is the source of truth for how JobX works. Change it together with the code.

---

## 1. Architecture

```
 Browser (you)                       Cloudflare Worker "khaledux-site"            Supabase (project iname.app)
 /jobs/ dashboard  ── HTTPS, cookie ──▶  /jobs/api/*        (jobx/api/routes.mjs)  ──▶  schema "jobx" (Postgres)
                                        /jobs/api/search   (jobx/api/search/) ──▶ StepStone, Kleinanzeigen
                                        /jobs/api/worker/* (bearer token)              service role only, RLS on
                                                ▲  optional
 Crawler worker (Python, your machine/VPS) ─────┘  HTTPS polling, JOBX_WORKER_TOKEN
   └─ StepStone · Kleinanzeigen · Indeed · LinkedIn (robots.txt-compliant, rate limited)
```

| Part | Where | What |
| --- | --- | --- |
| Dashboard | `jobx/web/public/` | Vanilla JS/CSS in the khaledux.de design system, served only after login |
| Shared logic | `jobx/web/public/lib/` | `tax.mjs` (gross→net), `filters.mjs` (filter/sort/paginate/CSV), `status.mjs` (3-state) — used by both browser and API |
| API | `jobx/api/` | `routes.mjs` (all endpoints), `auth.mjs` (password, session, CSRF, worker token), `db.mjs` (PostgREST client) |
| Live search | `jobx/api/search/` | Runs inside the Worker: `platforms.mjs` (result/ad parsers), `net.mjs` (robots.txt, polite fetch, block detection), `extract.mjs`, `normalize.mjs`, `dedup.mjs` (JS ports of the Python rules), `index.mjs` (search + add) |
| Database | `jobx/db/migrations/` | Schema, constraints, indexes and SQL functions; `jobx/db/migrate.mjs` applies them |
| Worker (optional) | `jobx/worker/` | Python: crawlers, extraction, dedup, runner, APScheduler loop, Docker — only needed for *saved searches* and scheduled runs |

**Why this shape**

- The dashboard and API run inside the existing khaledux.de Worker: no new hosting, same domain, same
  deploy (`npm run deploy`). The database keys live only in Worker secrets.
- **Live search** (the normal way) runs in the Worker: one result page per platform and keyword, in a few
  seconds, and an ad page only when you press *Add*. Nothing needs to run on your machine.
- Large scheduled crawls cannot run inside a Cloudflare Worker (long runs, HTML parsing at scale), so they use a separate
  Python process. It only *polls* the API over HTTPS — it needs no inbound port and holds **no database
  credentials**, only its own revocable token.
- Searches are a queue in the database (`search_runs`): the dashboard inserts a `requested` run; the worker
  claims it with `FOR UPDATE SKIP LOCKED`. A partial unique index allows only one active run at a time.

## 2. Security

- **Private route.** Every `/jobs/*` URL except the login page and its two assets requires a session.
  Unauthenticated dashboard files answer 401 with the login page; API calls answer 401 JSON.
- **Password.** Single user. PBKDF2-SHA256, 100,000 iterations, 16-byte salt, stored in
  `user_settings.password_hash`. Change it in *Settings → Password* (min. 12 characters); changing it bumps
  `session_version`, which signs out every other session.
- **Session.** HMAC-SHA256 signed cookie `jobx_session` (`Path=/jobs; HttpOnly; Secure; SameSite=Strict`,
  30 days) containing only expiry and session version. Secret: `JOBX_SESSION_SECRET`.
- **Login rate limit.** 5 failed attempts per IP per 15 minutes (`auth_attempts`).
- **CSRF.** State-changing requests need the `X-JobX: 1` header and a same-origin `Origin`; cookies are
  `SameSite=Strict`.
- **Worker.** `Authorization: Bearer JOBX_WORKER_TOKEN` (constant-time comparison), only for
  `/jobs/api/worker/*`. Rotate by setting a new secret and updating the worker's `.env`.
- **Database.** Schema `jobx` has RLS enabled and every privilege revoked from `anon`/`authenticated`;
  only `service_role` (used by the Worker) can read or write. The anon key of the iname.app project cannot
  see JobX data.
- **No indexing.** `robots.txt` disallows `/jobs`; every JobX response sends
  `X-Robots-Tag: noindex, nofollow, noarchive` and `Cache-Control: no-store`; pages carry `noindex` meta.
- **Headers.** Strict CSP (`default-src 'self'`, no inline script/style), `frame-ancestors 'none'`,
  `nosniff`, `no-referrer`, HSTS.
- **Scraped HTML.** Sanitised twice: allow-list sanitiser in the worker (`extract.sanitize_html`) and again in
  the browser before rendering (`sanitize()` in `jobx.js`). Only `http(s)` links survive. All other values are
  rendered as escaped text.

## 3. Respectful crawling (no bypassing)

- **robots.txt is obeyed** for every request (RFC 9309 matching with `*` and `$`, longest match wins).
- Identifying user agent: `Mozilla/5.0 (compatible; JobX/1.0; private job search; +https://www.khaledux.de)`.
- At least `JOBX_MIN_INTERVAL` (3 s) + random jitter between two requests to the same site; at most
  `JOBX_RETRIES` (2) retries for network errors and 5xx; at most `JOBX_MAX_DETAILS` (150) ad pages per
  platform and search.
- **Detection, not evasion:** CAPTCHAs, bot challenges (“Authenticating…”, Cloudflare), login walls,
  HTTP 401/403 and 429 raise `Blocked`. The platform is reported as *blocked* in the run and in
  *History → Platforms*, and the other platforms continue. JobX never uses stealth flags, CAPTCHA services,
  rotating proxies, logins or fake browser fingerprints.

### Live search from the Worker (verified 5 December 2026)

| Platform | Status | Details |
| --- | --- | --- |
| StepStone | **Works, sometimes refused** | StepStone is behind Akamai bot management. From Cloudflare's servers roughly one search in three gets HTTP 520 (connection dropped). JobX retries twice (after 1 s and 2 s) and otherwise shows “try again”. This is not worked around. |
| Kleinanzeigen | **Works** | Occasionally answers HTTP 403 after many searches in a short time; shown as *blocked*, try again later. |
| Arbeitsagentur | **Not verified** | Public job search API of the Bundesagentur für Arbeit (`rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobs`, public client ID `jobboerse-jobsuche`, documented at jobsuche.api.bund.dev). The only source that supports a distance (`umkreis`). Tests ran through a US network and reached Cloudflare in Chicago, where the API answered HTTP 403; requests from Germany run in a German Cloudflare location and were not testable from here. Shown as *blocked* if refused. Add uses `pc/v4/jobdetails/<base64 refnr>` and falls back to the list data. |
| Indeed | **Search works from Germany** (seen by the user on 5 Dec 2026; captcha from the US test location) | robots.txt allows `/jobs?q=…&l=…` but disallows every ad page (`/viewjob`, `/m/viewjob`, `/rc/clk`). So *Add* saves an Indeed job from the search-result data (title, company, place, date, short text, salary, job type) **without** opening the ad; the link opens the full ad on Indeed for you. |
| LinkedIn | **Not permitted** | robots.txt, see below. No request is made. |

### Python worker (verified 5 December 2026 from a cloud datacenter IP)

| Platform | Status | Details |
| --- | --- | --- |
| StepStone | **Works (verified live)** | robots.txt allows `/jobs/<keyword>/in-<city>` without query parameters, so JobX reads the **first result page** (up to 25 ads, StepStone's default radius) per keyword; radius, paging and age parameters are disallowed, so age is filtered locally. “Similar jobs” suggestions are skipped. Details from the ad's JSON-LD. StepStone handles applications on its own page, so the apply link is the ad itself. |
| Kleinanzeigen | **Works (verified live)** | City → location ID from the public `/stadt/<city>/` page (the JSON suggestion endpoint is disallowed). Radius suffixes and pages above 5 are disallowed, so it searches the city area itself, up to 5 pages. Use a **city name**, not a postal code. Ads from other regions (“alternative ads”) are ignored. Many job ads on Kleinanzeigen are reposted by job portals (XING, hokify); the company shown is the poster. |
| Indeed | **Blocked** | de.indeed.com answers automated requests with an “Authenticating…” bot challenge (HTTP 401). JobX reports this and does not continue. The parser (`crawlers/indeed.py`) is **unverified**; it may work from a residential connection — check with `python -m jobx_worker check indeed …`. |
| LinkedIn | **Not permitted** | `linkedin.com/robots.txt` disallows everything for all crawlers (`User-agent: * / Disallow: /`) and LinkedIn's terms prohibit scraping. JobX stops at the robots.txt check and shows “not permitted”. No request to LinkedIn's job search is made. |

Re-check any platform at any time, independently and without touching the database:

```bash
python -m jobx_worker check stepstone --keyword "Softwareentwickler" --location Trier
python -m jobx_worker check kleinanzeigen --keyword "Entwickler" --location Köln
python -m jobx_worker check indeed --keyword "Softwareentwickler" --location Trier   # exit code 2 = blocked
```

## 4. Data model (`jobx` schema)

| Table | Purpose |
| --- | --- |
| `jobs` | One row per job (first source's data). Never deleted automatically; ignored and applied jobs stay forever. |
| `job_sources` | Every listing (platform + platform job ID + canonical URL) of a job; unique on `(platform, platform_job_id)` and on `canonical_url`. |
| `job_status_history` | Every status / ignored / archived change with old and new value. |
| `search_profiles` | Keywords, excluded keywords, city, radius, workplace, employment, max age, min salary, platforms, pages, active. |
| `search_runs` | Each search: trigger, status, counters, per-platform results, heartbeat. Only one active (`search_runs_single_active`). |
| `search_logs` | Log lines of each run (shown live). |
| `tax_settings` | One row: tax year, Steuerklasse, Bundesland, church, KV type/Zusatzbeitrag/PKV premium, age, children, RV/AV. |
| `user_settings` | One row: schedule, persisted filters, password hash, session version, worker heartbeat, platform status. |
| `auth_attempts` | Login attempts for rate limiting. |

SQL functions: `set_status` (validated 3-state transition + history), `set_ignored`, `claim_run`,
`lookup_candidates`, `import_jobs` (per-job transaction; unique violations become “duplicate”),
`add_sources`, `touch_sources`, `archive_jobs` (expired `validThrough` + offline ads), `verification_queue`,
`set_net_estimates`, `stats`.

## 5. Statuses

- Checkbox cycles **grey (0) “saved” → blue (1) “working on it” → green (2) “applied” → grey**. Jobs added from
  the search start **grey**; you mark them blue when you start working on an application. The database rejects any
  other transition (`set_status`), so two tabs cannot corrupt it. Applied sets `applied_at` (editable in the
  details); going back to grey clears it.
- Applied titles are **green**, reposted titles **yellow** (applied wins).
- Opening the ad or the apply link only marks the job as *seen*, never as applied.
- **Ignore** hides a job (view *Ignored* shows them, *Restore* brings them back). Ignored jobs stay in the
  database so they are never imported again. *Delete permanently* (details) really deletes — the ad can then
  be imported again.
- Jobs whose ad is offline or past `validThrough` are **archived** (view *Archived*, tag “offline”).

## 6. Duplicate detection (`jobx_worker/dedup.py`)

Normalisation: titles without gender tags `(m/w/d)`, reference numbers and punctuation; companies without
legal forms (GmbH, AG, & Co. KG …); locations reduced to the city (postal code and district removed;
multi-city ads → sorted list); URLs without query/fragment; description fingerprint = SHA-1 of the
normalised text (only for ≥ 200 characters).

1. **Same listing** — same platform job ID or same canonical URL → nothing new is stored; the listing is
   marked as seen again. Counted as duplicate, or as *ignored/applied skipped*.
2. **Same job** — same company + title in the **same location**, or the same description fingerprint in the
   same location:
   - matches an **ignored** job → skipped (*ignored skipped*); the new link is attached;
   - matches an **applied** job → skipped (*applied skipped*); the status is never touched;
   - both publication dates known and the new ad is **more than 14 days newer** than the newest match →
     **repost**: stored as a new job, `is_repost = true`, `repost_of` = the earlier job (yellow title);
   - otherwise (within 14 days, or a date missing) → **duplicate**: the new platform link is attached to the
     existing job (cross-platform duplicates keep every source link; see the platform badges).
3. **Different locations are different jobs.**
4. The import date is **never** used as a publication date. Without dates only IDs, URLs and fingerprints decide.
5. Within one search, the same ad found by several keywords/platforms is detected before it reaches the
   database (`BatchIndex`). Unique constraints on `job_sources` are the final safety net.
6. Existing statuses, notes and dates are never overwritten by an import.

## 7. Extraction rules (`jobx_worker/extract.py`)

Structured data first (JSON-LD `JobPosting`, platform data), then rules on the description. Nothing is
guessed: anything not stated in the ad stays empty and shows “—”.

- **Salary:** amounts need a currency sign, or a `k` suffix next to a salary word. Ranges, “ab”, “bis zu”,
  `60-70k`, monthly amounts (×12). Hourly wages keep only the wording (converting needs assumed hours).
  Plausibility 6,000–600,000 €/year. The original wording is stored in `salary_text`.
- **Experience:** “mindestens 3 Jahre Berufserfahrung”, “5+ years of experience”, number words. “mehrjährige
  Berufserfahrung” keeps only the wording (years unknown).
- **Languages:** German, English, French, Spanish, Italian, Dutch, Polish, Turkish, Arabic, Persian, Russian —
  only with a requirement word in the same clause (Kenntnisse, fließend, in Wort und Schrift, C1 …); CEFR
  level only when the ad states it. “Deutschland”/“deutsches Unternehmen” do not count.
- **Employment type:** JSON-LD `employmentType`, else Vollzeit/Teilzeit/Werkstudent/Praktikum/Ausbildung/
  Minijob/freiberuflich in the ad.
- **Workplace:** JSON-LD `TELECOMMUTE`, StepStone's work-from-home flag, else wording (100 % remote → remote;
  hybrid/Homeoffice-Tage/mobiles Arbeiten → hybrid; vor Ort/kein Homeoffice → on-site). Unknown stays empty.
- **Apply URL:** an explicit application link (ad data, or a URL in the description right after
  “Bewerbung…/apply”). Otherwise the Apply button opens the original ad.
- **Company URL:** the company link the platform provides (often the company's profile page on that platform).

## 8. Net salary estimate (`jobx/web/public/lib/tax.mjs`)

Rule-based German payroll calculation for the tax years 2025 and 2026 (Programmablaufplan logic):
§ 32a tariff incl. splitting (class III) and the class V/VI formula, Arbeitnehmer-Pauschbetrag,
Sonderausgaben-Pauschbetrag, Entlastungsbetrag (class II), Vorsorgepauschale (RV, KV/PV, AV; Mindest-
vorsorgepauschale 2025 only), Soli with Freigrenze/Milderungszone and Kinderfreibeträge, church tax 8 %
(BY, BW) / 9 %, social insurance with contribution ceilings (RV/AV 96,600 / 101,400 €; KV/PV 66,150 /
69,750 €), Zusatzbeitrag, PV child discounts and childless surcharge, Sachsen PV share, PKV with employer
subsidy. Net = gross − Lohnsteuer − Soli − church tax − employee contributions.

The dashboard shows it as **“Net / mo (est.)”**. Settings → *Net salary estimate* has a live calculator;
saving the settings recalculates every stored estimate. Ads without a salary have no estimate. It is an
estimate, not tax advice (no Freibeträge from ELStAM, no Faktorverfahren, no one-off payments).

## 9. Searching and scheduling

### Live search (Search tab, default)

1. Job (up to 5 keywords, comma-separated), Where (empty = all of Germany), Distance (city only, +10 … +200 km),
   Posted (any time … last 30 days). Dropdowns *Sites* and *Exclude words*.
   Distance is applied by the Arbeitsagentur only: StepStone's robots.txt allows only `?q=` (no radius, no
   paging) and Kleinanzeigen's forbids all radius suffixes (`r5` … `r200`), so those two search the city
   (StepStone: its own area around the city) or all of Germany.
2. `POST /jobs/api/search` asks the selected platforms in parallel (keywords one after another), merges
   the results, applies age/excluded-word filters and checks every result against the database with the
   duplicate rules of §6. Each result gets a state: **new**, **added** (already in your list — same listing,
   or the same job from another listing/platform), **ignored**, **applied** or **repost**. The search is
   recorded in History (counts only).
3. **Add** (`POST /jobs/api/search/add`) loads that one ad page, extracts all fields (§7), checks duplicates
   again with the full description and saves the job with status **saved** (grey). If it is already there the
   answer is “This job is already in your list”, “…in your ignored jobs” or “You already applied for this
   job.” and nothing is added twice.
   If the ad page cannot be loaded (e.g. StepStone HTTP 520, timeout, refused), the job is still added from the
   search-result data (title, company, place, date, short text) with a note to open the full ad; only an ad
   that is no longer online is an error. *Add all new* adds every new result one by one.
4. Security: only `https://` ad URLs on the platform's own host are accepted (`www.stepstone.de`,
   `www.kleinanzeigen.de`, `de.indeed.com`) — no fetching of arbitrary URLs.

### Saved searches with the Python worker (optional)

- **Find new jobs** queues a search; a second click while one is active is refused (HTTP 409).
- Live panel: platform, discovered, processed, new, duplicates, ignored skipped, applied skipped, reposted,
  filtered out, errors, per-platform state, log. **Stop** ends the search at the next request.
- A platform failure is logged and the next platform continues.
- If the worker stops sending heartbeats for 4 minutes the run is marked *failed*; a request nobody picks up
  within 30 minutes is dropped.
- **Schedule:** manual (default), every 6/12/24 h or a custom interval (1–168 h). The worker's heartbeat
  creates the scheduled run when it is due — so scheduled searches run only while the worker runs.
  Settings shows last and next run; History lists every run with its log.
- After each search a few older ads (`JOBX_VERIFY_PER_RUN`) are re-checked; ads that are gone are archived.

## 10. Dashboard

Header: **Search**, **My list** (count) and **More ▾** (Statistics, History, Saved searches, Settings).
My list: a *Show* dropdown for the views, search box, *Filters*, and a *⋯* menu (reset filters, mark all as
seen, download CSV); a legend explains the three colours. The
“worker” pill and *Run saved searches* button only appear when the Python worker was seen in the last 7 days.

Views: All, New, Working on it, Not applied yet, Applied, Ignored, Reposted, Archived (with counts). Instant search,
filters (company, title, location, platform, gross range, max. experience, language, employment type,
workplace, published within, added within) with active-filter chips and a badge, Reset, sortable columns,
pagination (25/50/100/250), CSV export of the filtered list, “Mark all seen”. Filters, sort order and page
size are saved to the database. Details drawer: all fields, sanitised original description, sources, status
history, notes, application date, archive/delete. Statistics, search profiles (create, edit, pause,
delete), history with platform status (last successful sync), settings (schedule, tax, password, worker).
Dark/light follows the site setting (toggle in the header). Mobile: the table scrolls horizontally.

## 11. Installation and deployment

### Dashboard + API (already part of the site)

```bash
npm run deploy            # build + dist + deploy the khaledux-site Worker (JobX included)
```

Worker bindings (set once, kept on every deploy via `keep_bindings`):

| Name | Type | Value |
| --- | --- | --- |
| `SUPABASE_URL` | plain text (set by `src/deploy-site.mjs`) | `https://gjdvqvisbeisjoeuhlar.supabase.co` (override with `JOBX_SUPABASE_URL` at deploy time) |
| `SUPABASE_SERVICE_KEY` | secret | Supabase service-role key of that project |
| `JOBX_SESSION_SECRET` | secret | ≥ 32 random bytes (base64url) |
| `JOBX_WORKER_TOKEN` | secret | ≥ 32 random bytes (base64url); the same value goes into the worker's `.env` |

Set or rotate a secret: Cloudflare dashboard → Workers → khaledux-site → Settings → Variables and secrets,
or `PUT /accounts/{account}/workers/scripts/khaledux-site/secrets`.

Reset the password (if forgotten): compute a new hash with `hashPassword()` from `jobx/api/auth.mjs` and
`update jobx.user_settings set password_hash = '<hash>', session_version = session_version + 1;`.

### Database migrations

```bash
NODE_USE_ENV_PROXY=1 node jobx/db/migrate.mjs    # uses the Supabase Management API (SUPABASE_ACCESS_TOKEN or proxy)
```

Applied migrations are tracked in `jobx.schema_migrations`. The script also makes sure PostgREST exposes the
`jobx` schema.

### Crawler worker

Docker (recommended, on a VPS or home server; a residential connection may be treated better by sites):

```bash
cd jobx/worker
cp .env.example .env          # set JOBX_WORKER_TOKEN
docker compose up -d --build
docker compose logs -f
```

Without Docker (Python ≥ 3.11):

```bash
cd jobx/worker
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export $(grep -v '^#' .env | xargs)
python -m jobx_worker run      # long-running; or: python -m jobx_worker once
```

Worker environment variables: see `jobx/worker/.env.example` (API URL, token, worker name, request
interval/jitter/timeout/retries, poll and heartbeat intervals, detail limit, verification count, StepStone
suggestions).

Playwright is not used: the verified sources deliver complete data over plain HTTP, and the only reason a
headless browser would be needed — getting past bot challenges — is exactly what JobX must not do.

## 12. Tests

```bash
node --test jobx/web/test/*.test.mjs               # tax calculator, status, filters, sorting, CSV; live search: normalisation, dedup, extraction, robots, block detection, result parsers
cd jobx/worker && python -m pytest -q              # dedup, normalisation, extraction, robots, block detection, parsers, profile filters
python -m jobx_worker check <platform> --keyword … --location …   # live crawler check per platform
```
