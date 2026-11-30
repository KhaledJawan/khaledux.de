// Copies only the public website files into dist/ (for Cloudflare Pages).
// Sources, worker code, knowledge files and internal docs are never published.
import { cpSync, rmSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist");
const PUBLIC = ["index.html", "404.html", "home.html", "story.html", "portfolio.html", "service.html", "contact.html", "sitemap.xml", "robots.txt", "en", "projekte", "assets"];
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const f of PUBLIC) cpSync(join(ROOT, f), join(OUT, f), { recursive: true });
// Real 301 redirects for the old URLs (the HTML stubs remain as a fallback).
writeFileSync(join(OUT, "_redirects"), ["/home.html / 301", "/story.html /#about 301", "/portfolio.html /projekte/ 301", "/service.html /#expertise 301", "/contact.html /#contact 301", ""].join("\n"));
writeFileSync(join(OUT, "_headers"), [
  "/*",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
  "/assets/*",
  "  Cache-Control: public, max-age=604800",
  "/assets/fonts/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "",
].join("\n"));
const count = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(join(d, e.name)) : 1), 0);
console.log(`dist/ ready: ${count(OUT)} files`);
