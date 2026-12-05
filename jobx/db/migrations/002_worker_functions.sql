-- Functions used by the crawler worker (through the khaledux.de Worker API, service role only).

-- Existing records that could match import candidates. Input: [{"i":0,"platform":"stepstone",
-- "platform_job_id":"123","canonical_url":"...","company_norm":"...","title_norm":"...","location_norm":"...","fp":"sha1"}]
create or replace function jobx.lookup_candidates(p jsonb)
returns jsonb language sql stable as $$
  with c as (
    select (x->>'i')::int i, x->>'platform' platform, nullif(x->>'platform_job_id','') pid, x->>'canonical_url' curl,
           coalesce(x->>'company_norm','') cn, coalesce(x->>'title_norm','') tn, coalesce(x->>'location_norm','') ln, nullif(x->>'fp','') fp
    from jsonb_array_elements(p) x
  ),
  src as (
    select distinct on (c.i, s.id) c.i, s.job_id, s.platform, s.platform_job_id, s.canonical_url
    from c join jobx.job_sources s
      on (s.platform = c.platform and s.platform_job_id = c.pid) or s.canonical_url = c.curl
  ),
  jb as (
    select distinct on (c.i, j.id) c.i, j.id, j.published_at, j.status, j.ignored, j.archived, j.is_repost, j.description_fp,
           left(j.description_text, 20000) description_text, j.company_norm, j.title_norm, j.location_norm
    from c join jobx.jobs j
      on (c.cn <> '' and j.company_norm = c.cn and j.title_norm = c.tn)
      or (c.fp is not null and j.description_fp = c.fp)
  )
  select jsonb_build_object(
    'sources', coalesce((select jsonb_agg(to_jsonb(src)) from src), '[]'::jsonb),
    'jobs', coalesce((select jsonb_agg(to_jsonb(jb)) from jb), '[]'::jsonb)
  )
$$;

-- Atomic import: each job is inserted together with its sources; a unique-constraint conflict on a
-- source rolls back that job only. Input: [{"i":0,"job":{...jobs columns...},"sources":[{...}]}]
create or replace function jobx.import_jobs(p jsonb)
returns jsonb language plpgsql as $$
declare
  x jsonb; s jsonb; new_id bigint; out jsonb := '[]'::jsonb; j jsonb;
begin
  for x in select * from jsonb_array_elements(p) loop
    j := x->'job';
    begin
      insert into jobx.jobs (
        title, company, company_url, location, published_at, published_approx, salary_min, salary_max, salary_text,
        net_month_min, net_month_max, net_settings_hash, experience_years, experience_text, languages, employment_type,
        workplace, description_text, description_html, description_fp, url, apply_url, platform, title_norm, company_norm,
        location_norm, is_repost, repost_of, valid_through, created_run_id)
      values (
        j->>'title', j->>'company', j->>'company_url', j->>'location', (j->>'published_at')::timestamptz,
        coalesce((j->>'published_approx')::boolean, false), (j->>'salary_min')::numeric, (j->>'salary_max')::numeric, j->>'salary_text',
        (j->>'net_month_min')::numeric, (j->>'net_month_max')::numeric, j->>'net_settings_hash', (j->>'experience_years')::numeric,
        j->>'experience_text', coalesce(j->'languages', '[]'::jsonb), j->>'employment_type', j->>'workplace',
        coalesce(j->>'description_text', ''), j->>'description_html', j->>'description_fp', j->>'url', j->>'apply_url', j->>'platform',
        j->>'title_norm', coalesce(j->>'company_norm', ''), coalesce(j->>'location_norm', ''),
        coalesce((j->>'is_repost')::boolean, false), (j->>'repost_of')::bigint, (j->>'valid_through')::timestamptz, (j->>'created_run_id')::bigint)
      returning id into new_id;
      for s in select * from jsonb_array_elements(coalesce(x->'sources', '[]'::jsonb)) loop
        insert into jobx.job_sources (job_id, platform, platform_job_id, url, canonical_url, apply_url, published_at)
        values (new_id, s->>'platform', nullif(s->>'platform_job_id', ''), s->>'url', s->>'canonical_url', s->>'apply_url', (s->>'published_at')::timestamptz);
      end loop;
      out := out || jsonb_build_array(jsonb_build_object('i', x->'i', 'id', new_id));
    exception when unique_violation then
      out := out || jsonb_build_array(jsonb_build_object('i', x->'i', 'id', null, 'error', 'duplicate'));
    end;
  end loop;
  return out;
end $$;

-- Attach additional platform links to existing jobs (same ad on another platform). Never touches statuses.
create or replace function jobx.add_sources(p jsonb)
returns integer language plpgsql as $$
declare x jsonb; n integer := 0;
begin
  for x in select * from jsonb_array_elements(p) loop
    insert into jobx.job_sources (job_id, platform, platform_job_id, url, canonical_url, apply_url, published_at)
    values ((x->>'job_id')::bigint, x->>'platform', nullif(x->>'platform_job_id', ''), x->>'url', x->>'canonical_url', x->>'apply_url', (x->>'published_at')::timestamptz)
    on conflict do nothing;
    if found then n := n + 1; end if;
    update jobx.jobs set last_verified_at = now() where id = (x->>'job_id')::bigint;
  end loop;
  return n;
end $$;

-- Mark listings as still online. Input: [{"job_id":1,"platform":"stepstone","platform_job_id":"123","canonical_url":"..."}]
create or replace function jobx.touch_sources(p jsonb)
returns integer language sql as $$
  with x as (select (e->>'job_id')::bigint job_id, e->>'platform' platform, nullif(e->>'platform_job_id','') pid, e->>'canonical_url' curl
             from jsonb_array_elements(p) e),
  s as (update jobx.job_sources s set last_seen_at = now() from x
        where s.job_id = x.job_id and ((s.platform = x.platform and s.platform_job_id = x.pid) or s.canonical_url = x.curl) returning 1),
  j as (update jobx.jobs j set last_verified_at = now() where j.id in (select job_id from x) returning 1)
  select count(*)::int from j
$$;

-- Archive ads whose validThrough date has passed, plus explicitly reported offline ads (ids).
create or replace function jobx.archive_jobs(p_ids bigint[] default '{}')
returns integer language plpgsql as $$
declare n integer;
begin
  with a as (
    update jobx.jobs set archived = true, archived_at = now()
    where not archived and ((valid_through is not null and valid_through < now()) or id = any(p_ids))
    returning id
  ), h as (
    insert into jobx.job_status_history (job_id, field, old_value, new_value) select id, 'archived', 'false', 'true' from a returning 1
  )
  select count(*) into n from h;
  return n;
end $$;

-- Active jobs whose listing was verified longest ago (the worker re-checks a few per run).
create or replace function jobx.verification_queue(p_limit integer default 20)
returns table (id bigint, url text, platform text) language sql stable as $$
  select j.id, j.url, j.platform from jobx.jobs j
  where not j.archived and not j.ignored and j.last_verified_at < now() - interval '3 days'
  order by j.last_verified_at asc limit p_limit
$$;

revoke all on all functions in schema jobx from public, anon, authenticated;
grant execute on all functions in schema jobx to service_role;
