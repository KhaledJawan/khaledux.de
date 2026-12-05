-- New source: Bundesagentur für Arbeit (Jobsuche). Allowed for job listings.
alter table jobx.job_sources drop constraint if exists job_sources_platform_check;
alter table jobx.job_sources add constraint job_sources_platform_check
  check (platform in ('stepstone','linkedin','indeed','kleinanzeigen','arbeitsagentur'));
