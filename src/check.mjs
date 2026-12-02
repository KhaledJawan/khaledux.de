// Validates the generated site: structure, SEO metadata, internal links,
// DE/EN parity and content-integrity rules. `--external` also checks external URLs.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { projects } from "./content/projects.mjs";
import * as P from "./content/profile.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const warn = [];
const fail = (f, m) => errors.push(`${f}: ${m}`);

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (["node_modules", ".git", "src", "worker", "dist"].includes(n)) continue;
    const p = join(dir, n);
    statSync(p).isDirectory() ? walk(p, out) : n.endsWith(".html") && out.push(p);
  }
  return out;
}

const pages = walk(ROOT);
const externals = new Set();
for (const file of pages) {
  const rel = file.slice(ROOT.length);
  const html = readFileSync(file, "utf8");
  const isRedirect = html.includes('http-equiv="refresh"');
  if (!/<html lang="(de|en)">/.test(html)) fail(rel, "missing html lang");
  if (/lorem ipsum|themeforest|Eqanta|Project X/i.test(html)) fail(rel, "template placeholder content found");
  if (isRedirect) continue;
  const titles = html.match(/<title>[^<]+<\/title>/g) || [];
  if (titles.length !== 1) fail(rel, "needs exactly one <title>");
  if (!/<meta name="description" content="[^"]{50,}"/.test(html)) fail(rel, "missing/short meta description");
  if (!rel.includes("404") && !/<link rel="canonical" href="https:\/\/www\.khaledux\.de\//.test(html)) fail(rel, "missing canonical");
  if (!rel.includes("404") && !/hreflang="de"/.test(html)) fail(rel, "missing hreflang");
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) fail(rel, "needs exactly one <h1>");
  if (!/og:image/.test(html)) fail(rel, "missing og:image");
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt="[^"]+"/.test(m[0])) fail(rel, `img without alt: ${m[0].slice(0, 60)}`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { fail(rel, "invalid JSON-LD"); }
  }
  for (const m of html.matchAll(/\sdata-(?:i18n|msg)=(["'])([\s\S]*?)\1/g)) {
    try { JSON.parse(m[2].replace(/&quot;/g, '"').replace(/&amp;/g, "&")); } catch { fail(rel, "data attribute JSON does not parse (quoting?)"); }
  }
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    let url = m[1];
    if (url.startsWith("mailto:") || url.startsWith("tel:")) continue;
    if (/^https?:/.test(url)) {
      if (!url.startsWith("https://www.khaledux.de")) externals.add(url);
      continue;
    }
    const [path, hash] = url.split("#");
    if (!path) {
      if (hash && !ids.includes(hash)) fail(rel, `broken anchor #${hash}`);
      continue;
    }
    const clean = path.split("?")[0];
    const target = clean.endsWith("/") ? join(ROOT, clean, "index.html") : join(ROOT, clean);
    if (!existsSync(target)) fail(rel, `broken link ${url}`);
    else if (hash && target.endsWith(".html")) {
      const tHtml = readFileSync(target, "utf8");
      if (!tHtml.includes(`id="${hash}"`)) fail(rel, `broken anchor ${url}`);
    }
  }
}

// DE/EN parity: every DE project page has an EN twin.
for (const p of projects) {
  for (const f of [`projekte/${p.slug}/index.html`, `en/projects/${p.slug}/index.html`]) if (!existsSync(join(ROOT, f))) fail(f, "missing project page");
  const check = (v, path) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      if ("de" in v || "en" in v) {
        const a = v.de, b = v.en;
        if ((a === undefined) !== (b === undefined)) fail(`project ${p.slug}`, `${path}: DE/EN mismatch`);
        if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length) fail(`project ${p.slug}`, `${path}: DE has ${a.length} items, EN ${b.length}`);
      } else for (const [k, x] of Object.entries(v)) check(x, `${path}.${k}`);
    }
  };
  check(p, "");
  // Integrity: concept projects must not claim built features or live links.
  if (p.status === "concept" && (p.features.built.en.length || p.url)) fail(`project ${p.slug}`, "concept project lists built features or a live URL");
  if (p.image && !existsSync(join(ROOT, p.image.slice(1)))) fail(`project ${p.slug}`, `missing image ${p.image}`);
}
for (const c of P.cvFiles) if (!existsSync(join(ROOT, c.file.slice(1)))) fail("cv", `missing ${c.file} (run npm run assets)`);
for (const f of ["sitemap.xml", "robots.txt", "CNAME", "assets/js/chat-data.js", "knowledge/profile.md", "knowledge/personality.md", "worker/knowledge.js", "assets/img/og.jpg"]) if (!existsSync(join(ROOT, f))) fail(f, "missing");

if (process.argv.includes("--external")) {
  for (const url of externals) {
    try {
      const r = await fetch(url, { method: "GET", redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (link check)" } });
      const s = r.status;
      if (s >= 400 && !(url.includes("linkedin.com") && s === 999)) fail("external", `${url} → HTTP ${s}`);
      else console.log(`ok ${s} ${url}`);
    } catch (e) {
      warn.push(`external ${url}: ${e.cause?.code || e.message}`);
    }
  }
}

console.log(`Checked ${pages.length} HTML files, ${externals.size} external URLs referenced.`);
warn.forEach((w) => console.warn("warn:", w));
if (errors.length) {
  errors.forEach((e) => console.error("✗", e));
  process.exit(1);
}
console.log("✓ All checks passed.");
