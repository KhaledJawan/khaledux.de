// Deploys the public website (dist/) as a Cloudflare Worker ("khaledux-site") that serves the files
// itself. Every file is uploaded as a module of the Worker script, so no separate asset upload or
// GitHub connection is needed and the repository can stay private.
//
//   npm run build && npm run dist && npm run deploy:site
//
// Needs CLOUDFLARE_API_TOKEN (Workers Scripts: Edit) and optionally CLOUDFLARE_ACCOUNT_ID.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, extname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { legacyCvFiles } from "./content/profile.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || "c0a1e4f609f9f5bf86ff136b0b7c4b40";
const TOKEN = process.env.CLOUDFLARE_API_TOKEN || "set-by-proxy";
const SCRIPT = "khaledux-site";
const SUPABASE_URL = process.env.JOBX_SUPABASE_URL || "https://gjdvqvisbeisjoeuhlar.supabase.co";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".xml": "application/xml; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".mjs": "text/javascript; charset=utf-8", ".pdf": "application/pdf", ".woff2": "font/woff2", ".ico": "image/x-icon",
};
const TEXT = new Set([".html", ".css", ".js", ".mjs", ".json", ".xml", ".txt", ".svg"]);

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    statSync(p).isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}

const files = walk(DIST).filter((p) => !/\/_(headers|redirects)$/.test(p));
const entries = files.map((p, i) => {
  const rel = "/" + relative(DIST, p).split("\\").join("/");
  const ext = extname(p).toLowerCase();
  const buf = readFileSync(p);
  return { rel, ext, buf, mod: `f${i}${TEXT.has(ext) ? ".txt" : ".bin"}`, type: TYPES[ext] || "application/octet-stream", etag: createHash("sha1").update(buf).digest("hex").slice(0, 16) };
});

// JobX (private job search dashboard, /jobs): the API code is uploaded as ES modules with their
// repository paths so relative imports resolve; the dashboard files are embedded separately and are
// only served by the JobX handler after sign-in (never through the public FILES table).
const JOBX = join(ROOT, "jobx");
const jobxModules = [...walk(join(JOBX, "api")), ...walk(join(JOBX, "web", "public", "lib"))]
  .filter((p) => p.endsWith(".mjs"))
  .map((p) => ({ name: relative(ROOT, p).split("\\").join("/"), buf: readFileSync(p) }));
const jobxFiles = walk(join(JOBX, "web", "public")).map((p, i) => {
  const rel = "/jobs/" + relative(join(JOBX, "web", "public"), p).split("\\").join("/");
  const ext = extname(p).toLowerCase();
  return { rel, ext, buf: readFileSync(p), mod: `j${i}${TEXT.has(ext) ? ".txt" : ".bin"}`, type: TYPES[ext] || "application/octet-stream" };
});

const imports = entries.map((e, i) => `import m${i} from "./${e.mod}";`).join("\n");
const table = entries.map((e, i) => `  ${JSON.stringify(e.rel)}: [m${i}, ${JSON.stringify(e.type)}, ${JSON.stringify(e.etag)}]`).join(",\n");
const jImports = jobxFiles.map((e, i) => `import j${i} from "./${e.mod}";`).join("\n");
const jTable = jobxFiles.map((e, i) => `  ${JSON.stringify(e.rel)}: [j${i}, ${JSON.stringify(e.type)}]`).join(",\n");
const main = `${imports}
${jImports}
import { handleJobs } from "./jobx/api/routes.mjs";
const FILES = {
${table}
};
const JOBX_FILES = {
${jTable}
};
function serveJobx(path, status = 200) {
  const f = JOBX_FILES[path];
  if (!f) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(f[0], { status, headers: { "Content-Type": f[1] } });
}
const REDIRECTS = { "/home.html": "/", "/story.html": "/#about", "/portfolio.html": "/projekte/", "/service.html": "/#expertise", "/contact.html": "/#contact", "/projekte/farsi-fuehrerschein/": "/projekte/", "/projekte/farsi-fuehrerschein": "/projekte/", "/en/projects/farsi-fuehrerschein/": "/en/projects/", "/en/projects/farsi-fuehrerschein": "/en/projects/", ...${JSON.stringify(legacyCvFiles)} };
const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000",
};
function cacheFor(path) {
  if (path.startsWith("/assets/fonts/")) return "public, max-age=31536000, immutable";
  if (path.startsWith("/assets/")) return "public, max-age=604800";
  return "public, max-age=0, must-revalidate";
}
function serve(path, req, status = 200) {
  const f = FILES[path];
  const headers = { ...SECURITY, "Content-Type": f[1], "Cache-Control": cacheFor(path), ETag: '"' + f[2] + '"' };
  if (status === 200 && req.headers.get("If-None-Match") === headers.ETag) return new Response(null, { status: 304, headers });
  return new Response(req.method === "HEAD" ? null : f[0], { status, headers });
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.hostname === "khaledux.de") return Response.redirect("https://www.khaledux.de" + url.pathname + url.search, 301);
    if (url.pathname === "/jobs" || url.pathname.startsWith("/jobs/")) return handleJobs(req, env, ctx, serveJobx);
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    let path = decodeURIComponent(url.pathname);
    if (REDIRECTS[path]) return Response.redirect(url.origin + REDIRECTS[path], 301);
    if (path.endsWith("/")) path += "index.html";
    if (FILES[path]) return serve(path, req);
    if (FILES[path + "/index.html"]) return Response.redirect(url.origin + url.pathname + "/" + url.search, 301);
    return serve("/404.html", req, 404);
  },
};
`;

const form = new FormData();
const metadata = {
  main_module: "index.js", compatibility_date: "2025-12-14", observability: { enabled: true },
  // secrets (SUPABASE_SERVICE_KEY, JOBX_SESSION_SECRET, JOBX_WORKER_TOKEN) are set once via the API and kept
  keep_bindings: ["secret_text"],
  bindings: [{ type: "plain_text", name: "SUPABASE_URL", text: SUPABASE_URL }],
};
form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
form.append("index.js", new Blob([main], { type: "application/javascript+module" }), "index.js");
for (const e of entries) {
  form.append(e.mod, new Blob([e.buf], { type: TEXT.has(e.ext) ? "text/plain" : "application/octet-stream" }), e.mod);
}
for (const e of jobxFiles) {
  form.append(e.mod, new Blob([e.buf], { type: TEXT.has(e.ext) ? "text/plain" : "application/octet-stream" }), e.mod);
}
for (const m of jobxModules) form.append(m.name, new Blob([m.buf], { type: "application/javascript+module" }), m.name);
const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers/scripts/${SCRIPT}`, {
  method: "PUT", headers: { Authorization: `Bearer ${TOKEN}` }, body: form,
});
const d = await r.json();
if (!d.success) {
  console.error("Deploy failed:", JSON.stringify(d.errors));
  process.exit(1);
}
const total = entries.reduce((n, e) => n + e.buf.length, 0);
console.log(`Deployed ${SCRIPT}: ${entries.length} files, ${(total / 1024).toFixed(0)} KB, JobX: ${jobxModules.length} modules + ${jobxFiles.length} private files`);
