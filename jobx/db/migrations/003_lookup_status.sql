-- lookup_candidates: source matches also report the matched job's status and ignored flag, so the
-- worker can count "ignored skipped" / "applied skipped" correctly for listings it already knows.
create or replace function jobx.lookup_candidates(p jsonb)
returns jsonb language sql stable as $$
  with c as (
    select (x->>'i')::int i, x->>'platform' platform, nullif(x->>'platform_job_id','') pid, x->>'canonical_url' curl,
           coalesce(x->>'company_norm','') cn, coalesce(x->>'title_norm','') tn, coalesce(x->>'location_norm','') ln, nullif(x->>'fp','') fp
    from jsonb_array_elements(p) x
  ),
  src as (
    select distinct on (c.i, s.id) c.i, s.job_id, s.platform, s.platform_job_id, s.canonical_url, j.status, j.ignored
    from c join jobx.job_sources s
      on (s.platform = c.platform and s.platform_job_id = c.pid) or s.canonical_url = c.curl
    join jobx.jobs j on j.id = s.job_id
  ),
  jb as (
    select distinct on (c.i, j.id) c.i, j.id, j.published_at, j.status, j.ignored, j.archived, j.is_repost, j.description_fp,
           j.company_norm, j.title_norm, j.location_norm
    from c join jobx.jobs j
      on (c.cn <> '' and j.company_norm = c.cn and j.title_norm = c.tn)
      or (c.fp is not null and j.description_fp = c.fp)
  )
  select jsonb_build_object(
    'sources', coalesce((select jsonb_agg(to_jsonb(src)) from src), '[]'::jsonb),
    'jobs', coalesce((select jsonb_agg(to_jsonb(jb)) from jb), '[]'::jsonb)
  )
$$;
revoke all on function jobx.lookup_candidates(jsonb) from public, anon, authenticated;
grant execute on function jobx.lookup_candidates(jsonb) to service_role;
