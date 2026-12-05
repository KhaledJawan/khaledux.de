// Minimal PostgREST client for the "jobx" schema. Runs only inside the Worker: the service-role key
// (SUPABASE_SERVICE_KEY secret) never reaches the browser or the crawler worker.

export class DbError extends Error {
  constructor(status, body) {
    super(`database error ${status}: ${typeof body === "string" ? body : JSON.stringify(body)}`.slice(0, 500));
    this.status = status;
    this.body = body;
  }
}

export function db(env) {
  const base = `${String(env.SUPABASE_URL).replace(/\/$/, "")}/rest/v1`;
  const key = env.SUPABASE_SERVICE_KEY;
  if (!env.SUPABASE_URL || !key) throw new Error("JobX database is not configured (SUPABASE_URL / SUPABASE_SERVICE_KEY)");

  async function request(method, path, { body, prefer, range, profile = "jobx" } = {}) {
    const headers = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Accept-Profile": profile,
      "Content-Profile": profile,
    };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (prefer) headers.Prefer = prefer;
    if (range) headers.Range = range;
    const r = await fetch(`${base}/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!r.ok) throw new DbError(r.status, data);
    return { data, headers: r.headers };
  }

  return {
    request,
    async select(table, query = "") { return (await request("GET", `${table}?${query}`)).data; },
    async one(table, query) { const rows = (await request("GET", `${table}?${query}&limit=1`)).data; return rows[0] || null; },
    async insert(table, rows, returning = true) {
      return (await request("POST", table, { body: rows, prefer: returning ? "return=representation" : "return=minimal" })).data;
    },
    async update(table, query, patch) { return (await request("PATCH", `${table}?${query}`, { body: patch, prefer: "return=representation" })).data; },
    async remove(table, query) { return (await request("DELETE", `${table}?${query}`, { prefer: "return=representation" })).data; },
    async rpc(fn, args = {}) { return (await request("POST", `rpc/${fn}`, { body: args })).data; },
    /** Reads every row of a query in pages (PostgREST caps a single response at 1,000 rows). */
    async all(table, query, pageSize = 1000, max = 20000) {
      const out = [];
      for (let from = 0; from < max; from += pageSize) {
        const { data } = await request("GET", `${table}?${query}`, { range: `${from}-${from + pageSize - 1}` });
        out.push(...data);
        if (data.length < pageSize) break;
      }
      return out;
    },
  };
}
