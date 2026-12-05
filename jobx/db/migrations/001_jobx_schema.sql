-- JobX – personal job search system. Schema "jobx" (isolated from every other schema in the project).
-- Only the service role (used server-side by the khaledux.de Worker) can read or write it.
-- Apply with: node jobx/db/migrate.mjs   (idempotent; records applied files in jobx.schema_migrations)

create schema if not exists jobx;

create table if not exists jobx.schema_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- search profiles
create table if not exists jobx.search_profiles (
  id bigint generated always as identity primary key,
  name text not null,
  keywords text[] not null default '{}',            -- job titles / keywords, one search per keyword
  excluded_keywords text[] not null default '{}',   -- title or description containing one of these is skipped
  location text,                                    -- city or postal code
  radius_km integer check (radius_km between 0 and 500),
  workplace text[] not null default '{}',           -- subset of {remote,hybrid,onsite}; empty = any
  employment text[] not null default '{}',          -- subset of {full_time,part_time}; empty = any
  max_age_days integer check (max_age_days between 1 and 90),
  min_salary integer check (min_salary >= 0),       -- annual gross EUR; jobs with a known lower salary are skipped
  platforms text[] not null default '{stepstone,linkedin,indeed,kleinanzeigen}',
  max_pages integer not null default 3 check (max_pages between 1 and 20),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- search runs + logs
create table if not exists jobx.search_runs (
  id bigint generated always as identity primary key,
  trigger text not null check (trigger in ('manual','schedule')),
  status text not null default 'requested'
    check (status in ('requested','running','stopping','completed','stopped','failed')),
  requested_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  heartbeat_at timestamptz,
  worker_id text,
  current_platform text,
  counters jsonb not null default '{}'::jsonb,
  platform_results jsonb not null default '{}'::jsonb,
  error text
);
-- At most one active search session at any time (prevents simultaneous runs).
create unique index if not exists search_runs_single_active
  on jobx.search_runs ((true)) where status in ('requested','running','stopping');
create index if not exists search_runs_requested_at on jobx.search_runs (requested_at desc);

create table if not exists jobx.search_logs (
  id bigint generated always as identity primary key,
  run_id bigint references jobx.search_runs(id) on delete cascade,
  at timestamptz not null default now(),
  level text not null default 'info' check (level in ('debug','info','warning','error')),
  platform text,
  message text not null
);
create index if not exists search_logs_run on jobx.search_logs (run_id, id);

-- ---------------------------------------------------------------- jobs
create table if not exists jobx.jobs (
  id bigint generated always as identity primary key,
  title text not null,
  company text,
  company_url text,
  location text,
  published_at timestamptz,               -- original publication date; NULL when the source has none
  published_approx boolean not null default false, -- true when derived from a relative age ("vor 3 Tagen")
  salary_min numeric(12,2),               -- annual gross EUR
  salary_max numeric(12,2),
  salary_text text,                       -- the original salary wording
  net_month_min numeric(10,2),            -- estimated monthly net (rule-based calculator, see tax.mjs)
  net_month_max numeric(10,2),
  net_settings_hash text,                 -- which tax settings the estimate was computed with
  experience_years numeric(4,1),          -- required years of professional experience
  experience_text text,
  languages jsonb not null default '[]'::jsonb, -- [{"lang":"de","level":"C1","text":"verhandlungssicheres Deutsch"}]
  employment_type text,                   -- full_time | part_time | contract | temporary | internship | apprenticeship | working_student | mini_job | freelance
  workplace text check (workplace in ('remote','hybrid','onsite')),
  description_text text not null default '',
  description_html text,                  -- sanitised HTML of the original description
  description_fp text,                    -- sha1 of the normalised description
  url text not null,                      -- original advertisement (first source)
  apply_url text,                         -- direct application URL when the ad provides one
  platform text not null,                 -- platform of the first source
  title_norm text not null,
  company_norm text not null default '',
  location_norm text not null default '',
  status smallint not null default 0 check (status in (0,1,2)), -- 0 none, 1 selected, 2 applied
  status_changed_at timestamptz,
  applied_at timestamptz,
  ignored boolean not null default false,
  ignored_at timestamptz,
  is_repost boolean not null default false,
  repost_of bigint references jobx.jobs(id) on delete set null,
  archived boolean not null default false, -- advertisement expired / no longer online
  archived_at timestamptz,
  valid_through timestamptz,
  notes text not null default '',
  seen_at timestamptz,                     -- NULL = new (not opened or actioned yet)
  created_run_id bigint references jobx.search_runs(id) on delete set null,
  created_at timestamptz not null default now(),   -- date added to JobX
  last_verified_at timestamptz not null default now()
);
create index if not exists jobs_identity on jobx.jobs (company_norm, title_norm, location_norm);
create index if not exists jobs_fp on jobx.jobs (description_fp);
create index if not exists jobs_created on jobx.jobs (created_at desc);
create index if not exists jobs_status on jobx.jobs (status, ignored);

-- every platform listing of a job (the same ad on StepStone and LinkedIn = 1 job, 2 sources)
create table if not exists jobx.job_sources (
  id bigint generated always as identity primary key,
  job_id bigint not null references jobx.jobs(id) on delete cascade,
  platform text not null check (platform in ('stepstone','linkedin','indeed','kleinanzeigen')),
  platform_job_id text,
  url text not null,
  canonical_url text not null,
  apply_url text,
  published_at timestamptz,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create unique index if not exists job_sources_platform_id on jobx.job_sources (platform, platform_job_id) where platform_job_id is not null;
create unique index if not exists job_sources_canonical on jobx.job_sources (canonical_url);
create index if not exists job_sources_job on jobx.job_sources (job_id);

create table if not exists jobx.job_status_history (
  id bigint generated always as identity primary key,
  job_id bigint not null references jobx.jobs(id) on delete cascade,
  field text not null check (field in ('status','ignored','archived')),
  old_value text,
  new_value text,
  changed_at timestamptz not null default now()
);
create index if not exists job_status_history_job on jobx.job_status_history (job_id, id);

-- ---------------------------------------------------------------- settings (single rows)
create table if not exists jobx.tax_settings (
  id smallint primary key default 1 check (id = 1),
  tax_year integer not null default 2026 check (tax_year in (2025, 2026)),
  steuerklasse smallint not null default 1 check (steuerklasse between 1 and 6),
  bundesland text not null default 'RP',
  church boolean not null default false,
  kv_type text not null default 'gkv' check (kv_type in ('gkv','pkv')),
  kv_zusatz numeric(4,2) not null default 2.9,      -- Zusatzbeitrag in percent (total, split 50/50)
  pkv_premium numeric(8,2) not null default 0,      -- monthly private premium (KV+PV) before employer subsidy
  age integer not null default 30 check (age between 15 and 80),
  children smallint not null default 0 check (children between 0 and 10),
  rv_insured boolean not null default true,         -- statutory pension insurance
  av_insured boolean not null default true,         -- unemployment insurance
  updated_at timestamptz not null default now()
);
insert into jobx.tax_settings (id) values (1) on conflict do nothing;

create table if not exists jobx.user_settings (
  id smallint primary key default 1 check (id = 1),
  schedule_mode text not null default 'manual' check (schedule_mode in ('manual','6h','12h','24h','custom')),
  schedule_hours numeric(5,2) check (schedule_hours is null or schedule_hours between 1 and 168),
  filters jsonb not null default '{}'::jsonb,       -- persisted dashboard filter preferences
  password_hash text,                              -- pbkdf2$<iterations>$<salt b64>$<hash b64>
  session_version integer not null default 1,      -- bump to sign out every session
  worker_last_seen timestamptz,
  worker_info jsonb not null default '{}'::jsonb,
  platform_status jsonb not null default '{}'::jsonb, -- {stepstone:{state,last_success,last_error,message}}
  updated_at timestamptz not null default now()
);
insert into jobx.user_settings (id) values (1) on conflict do nothing;

create table if not exists jobx.auth_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  at timestamptz not null default now(),
  ok boolean not null
);
create index if not exists auth_attempts_ip on jobx.auth_attempts (ip, at desc);

-- ---------------------------------------------------------------- functions (atomic status changes)
-- 3-state checkbox: 0 none -> 1 selected -> 2 applied -> 0. Only the next state is accepted.
create or replace function jobx.set_status(p_job bigint, p_status smallint)
returns jobx.jobs language plpgsql as $$
declare j jobx.jobs;
begin
  select * into j from jobx.jobs where id = p_job for update;
  if not found then raise exception 'job % not found', p_job using errcode = 'P0002'; end if;
  if p_status <> (j.status + 1) % 3 then
    raise exception 'invalid transition % -> %', j.status, p_status using errcode = '22023';
  end if;
  update jobx.jobs set
    status = p_status,
    status_changed_at = now(),
    applied_at = case when p_status = 2 then now() when p_status = 0 then null else applied_at end,
    seen_at = coalesce(seen_at, now())
  where id = p_job returning * into j;
  insert into jobx.job_status_history (job_id, field, old_value, new_value)
    values (p_job, 'status', ((p_status + 2) % 3)::text, p_status::text);
  return j;
end $$;

create or replace function jobx.set_ignored(p_job bigint, p_ignored boolean)
returns jobx.jobs language plpgsql as $$
declare j jobx.jobs;
begin
  select * into j from jobx.jobs where id = p_job for update;
  if not found then raise exception 'job % not found', p_job using errcode = 'P0002'; end if;
  if j.ignored = p_ignored then return j; end if;
  update jobx.jobs set ignored = p_ignored, ignored_at = case when p_ignored then now() else null end,
    seen_at = coalesce(seen_at, now())
  where id = p_job returning * into j;
  insert into jobx.job_status_history (job_id, field, old_value, new_value)
    values (p_job, 'ignored', (not p_ignored)::text, p_ignored::text);
  return j;
end $$;

-- bulk update of net salary estimates after the tax settings changed: [{"id":1,"min":2500.5,"max":2900}]
create or replace function jobx.set_net_estimates(p_rows jsonb, p_hash text)
returns integer language sql as $$
  with r as (
    select (x->>'id')::bigint id, (x->>'min')::numeric mn, (x->>'max')::numeric mx
    from jsonb_array_elements(p_rows) x
  )
  update jobx.jobs j set net_month_min = r.mn, net_month_max = r.mx, net_settings_hash = p_hash
  from r where j.id = r.id
  returning 1
$$;

-- claim the requested run for a worker (atomic)
create or replace function jobx.claim_run(p_worker text)
returns setof jobx.search_runs language sql as $$
  update jobx.search_runs set status = 'running', started_at = now(), heartbeat_at = now(), worker_id = p_worker
  where id = (select id from jobx.search_runs where status = 'requested' order by id limit 1 for update skip locked)
  returning *
$$;

-- statistics for the dashboard
create or replace function jobx.stats()
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'total', (select count(*) from jobx.jobs),
    'active', (select count(*) from jobx.jobs where not ignored and not archived),
    'new', (select count(*) from jobx.jobs where seen_at is null and not ignored and not archived),
    'selected', (select count(*) from jobx.jobs where status = 1 and not ignored),
    'applied', (select count(*) from jobx.jobs where status = 2),
    'ignored', (select count(*) from jobx.jobs where ignored),
    'reposted', (select count(*) from jobx.jobs where is_repost),
    'archived', (select count(*) from jobx.jobs where archived),
    'with_salary', (select count(*) from jobx.jobs where salary_min is not null or salary_max is not null),
    'by_platform', (select coalesce(jsonb_object_agg(platform, n), '{}'::jsonb) from (select platform, count(*) n from jobx.job_sources group by platform) s),
    'applied_by_week', (select coalesce(jsonb_agg(jsonb_build_object('week', w, 'n', n) order by w), '[]'::jsonb)
                        from (select to_char(date_trunc('week', applied_at), 'YYYY-MM-DD') w, count(*) n
                              from jobx.jobs where applied_at is not null group by 1 order by 1 desc limit 12) a),
    'added_by_week', (select coalesce(jsonb_agg(jsonb_build_object('week', w, 'n', n) order by w), '[]'::jsonb)
                      from (select to_char(date_trunc('week', created_at), 'YYYY-MM-DD') w, count(*) n
                            from jobx.jobs group by 1 order by 1 desc limit 12) a)
  )
$$;

-- ---------------------------------------------------------------- access: service role only
alter table jobx.search_profiles enable row level security;
alter table jobx.search_runs enable row level security;
alter table jobx.search_logs enable row level security;
alter table jobx.jobs enable row level security;
alter table jobx.job_sources enable row level security;
alter table jobx.job_status_history enable row level security;
alter table jobx.tax_settings enable row level security;
alter table jobx.user_settings enable row level security;
alter table jobx.auth_attempts enable row level security;
alter table jobx.schema_migrations enable row level security;

revoke all on schema jobx from public, anon, authenticated;
revoke all on all tables in schema jobx from public, anon, authenticated;
revoke all on all sequences in schema jobx from public, anon, authenticated;
revoke all on all functions in schema jobx from public, anon, authenticated;
grant usage on schema jobx to service_role;
grant all on all tables in schema jobx to service_role;
grant all on all sequences in schema jobx to service_role;
grant execute on all functions in schema jobx to service_role;
alter default privileges in schema jobx revoke all on tables from public, anon, authenticated;
alter default privileges in schema jobx revoke all on functions from public, anon, authenticated;
