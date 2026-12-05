// Duplicate and repost detection (same rules as jobx/worker/jobx_worker/dedup.py, see JOBX_DNA.md §6).
export const REPOST_DAYS = 14;
const ts = (v) => (v ? (Number.isNaN(Date.parse(v)) ? null : Date.parse(v)) : null);

export function sourceMatch(c, sources) {
  for (const s of sources) {
    const sameId = c.platform_job_id && s.platform === c.platform && String(s.platform_job_id) === String(c.platform_job_id);
    const sameUrl = s.canonical_url && s.canonical_url === c.canonical_url;
    if (sameId || sameUrl) {
      if (s.ignored) return { action: "skip_ignored", job_id: s.job_id };
      if (s.status === 2) return { action: "skip_applied", job_id: s.job_id };
      return { action: "known", job_id: s.job_id };
    }
  }
  return null;
}

export function sameJob(c, j) {
  if ((c.location_norm || "") !== (j.location_norm || "")) return false;
  if (c.company_norm && c.company_norm === j.company_norm && c.title_norm === j.title_norm) return true;
  return Boolean(c.fp && c.fp === j.description_fp);
}

export function decide(c, sources, jobs) {
  const s = sourceMatch(c, sources);
  if (s) return s;
  const m = jobs.filter((j) => sameJob(c, j));
  if (!m.length) return { action: "new" };
  const ign = m.find((j) => j.ignored);
  if (ign) return { action: "skip_ignored", job_id: ign.id };
  const app = m.find((j) => j.status === 2);
  if (app) return { action: "skip_applied", job_id: app.id };
  const nt = ts(c.published_at);
  const dated = m.map((j) => [ts(j.published_at), j]).filter(([t]) => t !== null);
  if (nt !== null && dated.length && dated.length === m.length) {
    const [newest, job] = dated.reduce((a, b) => (b[0] > a[0] ? b : a));
    if (nt - newest > REPOST_DAYS * 86400000) return { action: "repost", job_id: job.id };
    return { action: "duplicate", job_id: job.id };
  }
  return { action: "duplicate", job_id: m.reduce((a, b) => (b.id > a.id ? b : a)).id };
}
