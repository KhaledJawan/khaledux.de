-- Live search from the dashboard: jobs are added one by one by the user ("booked" = status 1),
-- and each live search is recorded in search_runs with trigger 'live'.
alter table jobx.search_runs drop constraint if exists search_runs_trigger_check;
alter table jobx.search_runs add constraint search_runs_trigger_check check (trigger in ('manual','schedule','live'));

-- live searches are recorded as already finished, so they never block the single-active-run index
create or replace function jobx.import_jobs(p jsonb)
returns jsonb language plpgsql as $$
declare
  x jsonb; s jsonb; new_id bigint; out jsonb := '[]'::jsonb; j jsonb; st smallint;
begin
  for x in select * from jsonb_array_elements(p) loop
    j := x->'job';
    st := coalesce((j->>'status')::smallint, 0);
    if st not in (0, 1, 2) then st := 0; end if;
    begin
      insert into jobx.jobs (
        title, company, company_url, location, published_at, published_approx, salary_min, salary_max, salary_text,
        net_month_min, net_month_max, net_settings_hash, experience_years, experience_text, languages, employment_type,
        workplace, description_text, description_html, description_fp, url, apply_url, platform, title_norm, company_norm,
        location_norm, is_repost, repost_of, valid_through, created_run_id, status, status_changed_at, seen_at)
      values (
        j->>'title', j->>'company', j->>'company_url', j->>'location', (j->>'published_at')::timestamptz,
        coalesce((j->>'published_approx')::boolean, false), (j->>'salary_min')::numeric, (j->>'salary_max')::numeric, j->>'salary_text',
        (j->>'net_month_min')::numeric, (j->>'net_month_max')::numeric, j->>'net_settings_hash', (j->>'experience_years')::numeric,
        j->>'experience_text', coalesce(j->'languages', '[]'::jsonb), j->>'employment_type', j->>'workplace',
        coalesce(j->>'description_text', ''), j->>'description_html', j->>'description_fp', j->>'url', j->>'apply_url', j->>'platform',
        j->>'title_norm', coalesce(j->>'company_norm', ''), coalesce(j->>'location_norm', ''),
        coalesce((j->>'is_repost')::boolean, false), (j->>'repost_of')::bigint, (j->>'valid_through')::timestamptz, (j->>'created_run_id')::bigint,
        st, case when st > 0 then now() end, (j->>'seen_at')::timestamptz)
      returning id into new_id;
      if st > 0 then
        insert into jobx.job_status_history (job_id, field, old_value, new_value) values (new_id, 'status', null, st::text);
      end if;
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
revoke all on function jobx.import_jobs(jsonb) from public, anon, authenticated;
grant execute on function jobx.import_jobs(jsonb) to service_role;
