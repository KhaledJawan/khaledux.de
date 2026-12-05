// Applies jobx/db/migrations/*.sql in order through the Supabase Management API and records each
// file in jobx.schema_migrations. Idempotent: already applied files are skipped.
//
//   SUPABASE_PROJECT_REF=xxxx SUPABASE_ACCESS_TOKEN=sbp_... node jobx/db/migrate.mjs
//
// Also makes sure PostgREST exposes the "jobx" schema (needed by the Worker's REST calls).
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const REF = process.env.SUPABASE_PROJECT_REF || "gjdvqvisbeisjoeuhlar";
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN || "set-by-proxy";
const API = `https://api.supabase.com/v1/projects/${REF}`;
const DIR = join(dirname(fileURLToPath(import.meta.url)), "migrations");

async function sql(query) {
  const r = await fetch(`${API}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`SQL failed (${r.status}): ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : [];
}

await sql("create schema if not exists jobx; create table if not exists jobx.schema_migrations (name text primary key, applied_at timestamptz not null default now());");
const done = new Set((await sql("select name from jobx.schema_migrations")).map((r) => r.name));
for (const file of readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(file)) { console.log(`= ${file} (already applied)`); continue; }
  const body = readFileSync(join(DIR, file), "utf8");
  await sql(`begin;\n${body}\ninsert into jobx.schema_migrations (name) values ('${file.replace(/'/g, "''")}');\ncommit;`);
  console.log(`+ ${file}`);
}

// Expose the schema to PostgREST (keeps the schemas that are already exposed).
const pg = await (await fetch(`${API}/postgrest`, { headers: { Authorization: `Bearer ${TOKEN}` } })).json();
const schemas = String(pg.db_schema || "public").split(",").map((s) => s.trim()).filter(Boolean);
if (!schemas.includes("jobx")) {
  const r = await fetch(`${API}/postgrest`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ db_schema: [...schemas, "jobx"].join(",") }),
  });
  if (!r.ok) throw new Error(`PostgREST config failed: ${r.status} ${await r.text()}`);
  console.log(`PostgREST now exposes: ${[...schemas, "jobx"].join(", ")}`);
} else console.log("PostgREST already exposes jobx");
