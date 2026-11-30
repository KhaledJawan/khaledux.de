// Generates the four ATS-friendly CV PDFs plus social preview images.
// Requires Playwright with Chromium (dev only): `npm run assets`.
// Content comes from src/content — the same source as the website.

import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as P from "./content/profile.mjs";
import { projects } from "./content/projects.mjs";

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_HTML = join(ROOT, "src/cv-html");
// Static TrueType instances (from the variable web font) so PDFs embed normal, ATS-friendly fonts.
const FONT_DIR = "file://" + join(ROOT, "src/cv-fonts");
mkdirSync(OUT_HTML, { recursive: true });
mkdirSync(join(ROOT, "assets/cv"), { recursive: true });

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (v, l) => (v && typeof v === "object" && !Array.isArray(v) ? v[l] : v);
const M = {
  de: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"],
  en: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"],
};
const d = (ym, l) => (ym ? `${M[l][Number(ym.slice(5, 7)) - 1]}/${ym.slice(0, 4)}` : l === "de" ? "heute" : "present");
const range = (i, l) => {
  const s = i.startLabel ? t(i.startLabel, l) : d(i.start, l);
  const e = i.endLabel ? t(i.endLabel, l) : d(i.end, l);
  return s === e ? s : `${s} – ${e}`;
};

const H = {
  de: { summary: "Profil", skills: "Technische Kenntnisse", projects: "Ausgewählte Projekte", experience: "Berufserfahrung", education: "Ausbildung & Weiterbildung", achievements: "Erfolge & Engagement", languages: "Sprachen", certs: "Zertifikate", status: "Status", stack: "Stack" },
  en: { summary: "Summary", skills: "Technical Skills", projects: "Selected Projects", experience: "Experience", education: "Education & Training", achievements: "Achievements & Leadership", languages: "Languages", certs: "Certifications", status: "Status", stack: "Stack" },
};

const TRACKS = {
  ai: {
    title: { de: "AI Software Engineer", en: "AI Software Engineer" },
    summary: {
      de: "AI Software Engineer mit B.Sc. in Informatik und Hintergrund im Produktdesign. Ich entwickle LLM-gestützte Produkte von der Architektur bis zum Deployment: agentische Copilots mit Tool Calling, strikten Schemas und Grounding-Validierung, Human-in-the-Loop-Freigaben und deterministische Sicherheitsregeln – umgesetzt mit Python/FastAPI, PostgreSQL und React/Next.js. Aktuell vertiefe ich Generative AI, Agentic AI, RAG und MCP in einer Weiterbildung. Gründer von Nefrin, zusätzlich selbstständig in B2B-Projekten. Deutsch C1, wohnhaft in Trier.",
      en: "AI software engineer with a B.Sc. in Computer Science and a product design background. I build LLM-powered products from architecture to deployment: agentic copilots with tool calling, strict schemas and grounding validation, human-in-the-loop approvals and deterministic safety rules – implemented with Python/FastAPI, PostgreSQL and React/Next.js. Currently deepening generative AI, agentic AI, RAG and MCP through continuing education. Founder of Nefrin, also working independently on B2B projects. German C1, based in Trier, Germany.",
    },
    skillOrder: ["ai", "backend", "frontend", "data", "mobile", "design"],
    projects: ["kis", "mizzz", "miz-ai", "open-map-afghanistan"],
  },
  fullstack: {
    title: { de: "Full-Stack Software Engineer", en: "Full-Stack Software Engineer" },
    summary: {
      de: "Full-Stack Software Engineer mit B.Sc. in Informatik und mehreren eigenständig entwickelten Produkten. Ich verantworte Datenmodell, Backend, Web- und Mobile-Frontend sowie Deployment: Next.js/React und TypeScript, Python/FastAPI, Supabase/PostgreSQL mit Row-Level-Security, native Android-Apps mit Kotlin und Jetpack Compose sowie KI-Integration. Mein UX/UI-Hintergrund sorgt für Produkte, die sich an echten Nutzern orientieren. Gründer von Nefrin, zusätzlich selbstständig in B2B-Projekten. Deutsch C1, wohnhaft in Trier.",
      en: "Full-stack software engineer with a B.Sc. in Computer Science and several independently built products. I own the data model, backend, web and mobile frontend and deployment: Next.js/React and TypeScript, Python/FastAPI, Supabase/PostgreSQL with row-level security, native Android apps in Kotlin and Jetpack Compose, plus AI integration. My UX/UI background keeps products focused on real users. Founder of Nefrin, also working independently on B2B projects. German C1, based in Trier, Germany.",
    },
    skillOrder: ["frontend", "backend", "data", "mobile", "ai", "design"],
    projects: ["mizzz", "teksi1", "farsi-familie", "iname", "kis"],
  },
};

// Short, CV-specific project bullets (facts only; see projects.mjs for sources).
const CVP = {
  kis: {
    de: [
      "KI-Copilot über ein Tool-Registry mit strikten Schemas, Orchestrator-Zustandsautomat und Grounding-Validator; austauschbare LLM-Anbieter (OpenAI/Anthropic).",
      "Autopilot mit Freigabe-Center, Rollback, Not-Aus und Pricing-Safety-Engine (feste Grenzen pro Änderung/24 h); die KI darf nichts freigeben.",
      "FastAPI-Modulmonolith, PostgreSQL/PostGIS, Celery/Redis für geplantes Monitoring, SSE-Live-Updates, hash-verkettetes Audit-Log; Next.js-Frontend.",
    ],
    en: [
      "AI copilot built on a tool registry with strict schemas, an orchestrator state machine and a grounding validator; swappable LLM providers (OpenAI/Anthropic).",
      "Autopilot with approval center, rollback, emergency stop and a pricing safety engine (hard limits per change/24 h); the AI cannot approve anything.",
      "FastAPI modular monolith, PostgreSQL/PostGIS, Celery/Redis scheduled monitoring, SSE live updates, hash-chained audit log; Next.js frontend.",
    ],
  },
  mizzz: {
    de: [
      "Live-MCP-Server (TypeScript, MCP SDK) mit eigenem OAuth-2.1-Server (PKCE, Scopes, Token-Rotation): ChatGPT und Claude lesen Speisekarte, Bestand, Umsätze und Teamzeiten mit den Rechten des Inhabers über Supabase-RLS.",
      "Ökosystem auf einem Supabase-Backend: Next.js-Web-Apps, native Android-Apps (Kotlin/Compose) für Management, Team, Service und Wear OS.",
      "Lokaler Offline-Server in Rust (axum, SQLite, Tauri 2), der Supabase-Protokolle nachbildet; Synchronisation ohne doppelte Verkäufe.",
    ],
    en: [
      "Live MCP server (TypeScript, MCP SDK) with its own OAuth 2.1 server (PKCE, scopes, token rotation): ChatGPT and Claude read menus, stock, sales and staff hours with the owner's permissions via Supabase RLS.",
      "Ecosystem on one Supabase backend: Next.js web apps and native Android apps (Kotlin/Compose) for management, staff, floor service and Wear OS.",
      "Offline local server in Rust (axum, SQLite, Tauri 2) mirroring Supabase protocols; sync without double-counted sales.",
    ],
  },
  "miz-ai": {
    de: [
      "KI-first Food-Assistent (Flutter): Gemini-Tool-Calling-Loop, bei dem die KI die Oberfläche wählt; Speisekarten-OCR mit dreistufigem Abgleich gegen den Mizzz-Katalog (Supabase Edge Functions).",
    ],
    en: [
      "AI-first food assistant (Flutter): a Gemini tool-calling loop where the AI chooses the interface; menu-photo OCR with three-tier matching against the Mizzz catalog (Supabase edge functions).",
    ],
  },
  "farsi-familie": {
    de: [
      "Live-Community-Plattform (Next.js, Supabase, Vercel) für Persischsprachige in Deutschland: Städte, Vereine, Events, Jobs, Finanzberichte; Rollen und Rechte vollständig in RLS, jede Regel per SQL-Test abgesichert, Playwright + axe in CI.",
    ],
    en: [
      "Live community platform (Next.js, Supabase, Vercel) for Persian speakers in Germany: cities, associations, events, jobs, financial reports; roles fully in RLS, every rule covered by SQL tests, Playwright + axe in CI.",
    ],
  },
  teksi1: {
    de: [
      "Zwei native Android-Apps (Fahrgast, Fahrer; Kotlin, Compose, Hilt, Google Maps) auf gemeinsamem Supabase-Backend; serverseitiger Fahrpreis, Live-Tracking, PIN-Start, Mietwagen; Admin-Dashboard (Astro/Cloudflare) mit Zwei-Faktor-Anmeldung.",
      "Rechts-nach-links-Layout für Dari/Paschtu, gedrosselte Hintergrund-Ortung, unit-getesteter Aktivierungs-Zustandsautomat.",
    ],
    en: [
      "Two native Android apps (rider, driver; Kotlin, Compose, Hilt, Google Maps) on a shared Supabase backend; server-side fares, live tracking, PIN start, car rental; admin dashboard (Astro/Cloudflare) with two-factor sign-in.",
      "Right-to-left layout for Dari/Pashto, throttled background location, unit-tested activation state machine.",
    ],
  },
  "open-map-afghanistan": {
    de: [
      "Adressplattform für Kabul auf Basis von 34.396 OSM-Straßensegmenten: Next.js, MapLibre, PostGIS-Vektor-Tiles, Supabase mit RLS und versionierter API.",
      "KI-Vorschläge über die OpenAI Responses API mit striktem JSON-Schema, Budget und Cache; Community-Abstimmung mit Manipulationsschutz.",
    ],
    en: [
      "Address platform for Kabul built on 34,396 OSM road segments: Next.js, MapLibre, PostGIS vector tiles, Supabase with RLS and a versioned API.",
      "AI suggestions via the OpenAI Responses API with strict JSON schema, budget and caching; community voting with anti-manipulation checks.",
    ],
  },
  iname: {
    de: [
      "Mandantenfähige Buchungs-SaaS (Next.js, Supabase, Vercel), live seit 11/2026: Business-Profile, Online-Terminbuchung, Dashboard.",
      "Verfügbarkeitsberechnung über Öffnungs- und Mitarbeiterzeiten; Doppelbuchungen per Datenbank-Exclusion-Constraint verhindert, Mandantenisolation getestet.",
    ],
    en: [
      "Multi-tenant booking SaaS (Next.js, Supabase, Vercel), live since 11/2026: business profiles, online appointment booking, dashboard.",
      "Availability computed from shop and employee hours; double bookings prevented by a database exclusion constraint, tenant isolation tested.",
    ],
  },
};

const STATUS_TXT = { live: { de: "Live", en: "Live" }, mvp: { de: "MVP", en: "MVP" }, development: { de: "In Entwicklung", en: "In development" }, prototype: { de: "Prototyp", en: "Prototype" }, concept: { de: "Konzept", en: "Concept" } };

function cvHtml(track, l) {
  const T = TRACKS[track];
  const h = H[l];
  const skills = T.skillOrder.map((id) => P.skills.find((s) => s.id === id));
  const projs = T.projects.map((s) => projects.find((p) => p.slug === s));
  const exp = P.experience.filter((e) => e.cv);
  const short = (u) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8">
<title>${esc(P.person.shortName)} – ${esc(t(T.title, l))} – ${l === "de" ? "Lebenslauf" : "CV"}</title>
<meta name="author" content="${esc(P.person.shortName)}">
<meta name="subject" content="${esc(t(T.title, l))}">
<meta name="keywords" content="${esc(P.person.targetRoles.join(", "))}">
<style>
@page { size: A4; margin: 14mm 15mm 13mm; }
* { box-sizing: border-box; }
@font-face { font-family: "PJS CV"; font-weight: 400; src: url("${FONT_DIR}/pjs-400.ttf") format("truetype"); }
@font-face { font-family: "PJS CV"; font-weight: 600; src: url("${FONT_DIR}/pjs-600.ttf") format("truetype"); }
@font-face { font-family: "PJS CV"; font-weight: 700; src: url("${FONT_DIR}/pjs-700.ttf") format("truetype"); }
body { margin: 0; font-family: "PJS CV", Inter, "Liberation Sans", Arial, sans-serif; font-size: 9.4pt; line-height: 1.42; color: #111; }
h1 { font-size: 20pt; margin: 0; letter-spacing: -0.02em; font-weight: 700; }
.role { font-size: 11.5pt; font-weight: 600; color: #0f6b5f; margin: 2px 0 6px; }
.contact { font-size: 8.8pt; color: #333; margin: 0; }
.contact a { color: #333; text-decoration: none; }
h2 { font-size: 10pt; text-transform: uppercase; letter-spacing: 0.08em; margin: 13px 0 6px; padding-bottom: 3px; border-bottom: 1px solid #bbb; font-weight: 700; break-after: avoid; }
p { margin: 0 0 4px; }
ul { margin: 2px 0 0; padding-left: 14px; }
li { margin: 0 0 2px; }
.item { margin: 0 0 7px; break-inside: avoid; }
.item-head { display: flex; justify-content: space-between; gap: 12px; }
.item-head strong { font-weight: 600; }
.date { white-space: nowrap; color: #444; font-size: 8.8pt; }
.sub { color: #444; font-size: 8.8pt; margin: 0 0 2px; }
.skills p { margin: 0 0 3px; }
.skills b { font-weight: 600; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 18px; }
.muted { color: #555; }
</style></head><body>
<header>
  <h1>${esc(P.person.name)}</h1>
  <p class="role">${esc(t(T.title, l))}</p>
  <p class="contact">${esc(t(P.person.location, l))} · <a href="mailto:${P.person.email}">${P.person.email}</a> · <a href="${P.person.links.website}">${short(P.person.links.website)}</a> · <a href="${P.person.links.linkedin}">${short(P.person.links.linkedin)}</a> · <a href="${P.person.links.github}">${short(P.person.links.github)}</a></p>
</header>

<h2>${h.summary}</h2>
<p>${esc(t(T.summary, l))}</p>

<h2>${h.skills}</h2>
<div class="skills">${skills.map((s) => `<p><b>${esc(t(s.title, l))}:</b> ${esc(s.items.join(", "))}</p>`).join("")}</div>

<h2>${h.projects}</h2>
${projs.map((p) => `<div class="item"><div class="item-head"><strong>${esc(p.name)} – ${esc(t(p.tagline, l))}</strong><span class="date">${esc(STATUS_TXT[p.status][l])}${p.url ? ` · ${short(p.url)}` : ""}</span></div>
<ul>${CVP[p.slug][l].map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div>`).join("")}

<h2>${h.experience}</h2>
${exp.map((e) => `<div class="item"><div class="item-head"><strong>${esc(t(e.title, l))} · ${esc(t(e.org, l))}</strong><span class="date">${esc(range(e, l))}</span></div>
${e.place ? `<p class="sub">${esc(t(e.place, l))}</p>` : ""}${e.compact ? "" : `<p>${esc(t(e.summary, l))}</p>`}</div>`).join("")}

<h2>${h.education}</h2>
${P.education.map((e) => `<div class="item"><div class="item-head"><strong>${esc(t(e.title, l))}</strong><span class="date">${esc(range(e, l))}</span></div>
<p class="sub">${esc(t(e.org, l))}</p>${e.id === "bsc" || e.id === "era" ? `<p>${esc(t(e.summary, l))}</p>` : ""}</div>`).join("")}
<p><b>${h.certs}:</b> ${esc(P.certifications.map((c) => t(c.title, l)).join(", "))}</p>

<h2>${h.achievements}</h2>
<ul>${P.achievements.filter((a) => a.id !== "products").map((a) => `<li><b>${esc(t(a.title, l))}</b></li>`).join("")}</ul>

<h2>${h.languages}</h2>
<p>${P.languages.map((x) => `${esc(t(x.name, l))} (${esc(t(x.level, l))})`).join(" · ")}</p>
</body></html>`;
}

function countPages(buf) {
  return (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
}

const { chromium } = require("playwright");
const browser = await chromium.launch();
const page = await browser.newPage();

for (const c of P.cvFiles) {
  const html = cvHtml(c.track, c.lang);
  const htmlFile = join(OUT_HTML, `${c.id}.html`);
  writeFileSync(htmlFile, html);
  await page.goto("file://" + htmlFile);
  await page.evaluate(() => document.fonts.ready);
  const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, tagged: true, outline: false });
  writeFileSync(join(ROOT, c.file.slice(1)), pdf);
  const pages = countPages(pdf);
  console.log(`${c.file}  ${pages} page(s)  ${(pdf.length / 1024).toFixed(0)} KB`);
  if (pages > 2) {
    console.error(`✗ ${c.file} exceeds two pages`);
    process.exitCode = 1;
  }
}

// ---------- social preview + icons ----------
const og = async (file, title, sub, img) => {
  const p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const face = `<style>@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;src:url(data:font/woff2;base64,${readFileSync(join(ROOT, 'assets/fonts/plus-jakarta-sans-latin.woff2')).toString('base64')}) format('woff2')}</style>`;
  const photo = img ? `data:image/${img.endsWith("png") ? "png" : "webp"};base64,${readFileSync(join(ROOT, img.slice(1))).toString("base64")}` : null;
  await p.setContent(`<html>${face}<body style="margin:0;width:1200px;height:630px;display:flex;font-family:'Plus Jakarta Sans';background:#0c0d10;color:#ececee">
  <div style="flex:1;padding:64px 56px 56px 64px;display:flex;flex-direction:column;justify-content:space-between">
    <div style="display:flex;align-items:center;gap:14px"><div style="width:48px;height:48px;border-radius:12px;background:#ececee;color:#0c0d10;display:grid;place-items:center;font:600 18px 'JetBrains Mono'">KM</div><div style="font-size:24px;font-weight:600">Khaled Mohebi</div></div>
    <div><div style="font:500 20px 'JetBrains Mono';letter-spacing:.08em;text-transform:uppercase;color:#4fd1b5;margin-bottom:18px">${esc(sub)}</div>
    <div style="font-size:${title.length > 34 ? 54 : 66}px;font-weight:700;letter-spacing:-0.035em;line-height:1.03">${esc(title)}</div></div>
    <div style="font-size:22px;color:#b4b6bd">khaledux.de</div>
  </div>
  ${photo ? `<div style="width:470px;background:url(${photo}) ${img.includes("projects") ? "top left" : "center"}/cover;border-left:1px solid #25272e"></div>` : ""}
  </body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(ROOT, file), type: "jpeg", quality: 86 });
  await p.close();
};

// KIS architecture diagram (the public KIS site only exposes a login screen).
{
  const d = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const box = (t, s, c = "#16181d", b = "#34363e") => `<div style="background:${c};border:1px solid ${b};border-radius:14px;padding:16px 18px"><div style="font-weight:650;font-size:20px">${t}</div><div style="font:500 13px 'JetBrains Mono';color:#8d9099;margin-top:6px">${s}</div></div>`;
  const arrow = '<div style="display:grid;place-items:center;color:#4fd1b5;font-size:26px">→</div>';
  await d.setContent(`<body style="margin:0;width:1280px;height:800px;background:#0c0d10;color:#ececee;font-family:Inter;padding:56px;box-sizing:border-box;
    background-image:linear-gradient(#17191e 1px,transparent 1px),linear-gradient(90deg,#17191e 1px,transparent 1px);background-size:32px 32px">
  <div style="font:500 15px 'JetBrains Mono';letter-spacing:.1em;color:#4fd1b5;text-transform:uppercase">KIS · system architecture</div>
  <div style="font-size:38px;font-weight:700;letter-spacing:-.03em;margin:10px 0 36px">AI revenue intelligence with a human in the loop</div>
  <div style="display:grid;grid-template-columns:1fr 40px 1fr 40px 1fr 40px 1fr;gap:0;align-items:stretch">
    ${box("Price monitor", "Celery beat · Redis<br>scheduled, retries")}${arrow}
    ${box("Market data", "PostgreSQL · PostGIS<br>append-only history")}${arrow}
    ${box("Autopilot", "evaluation every 6 h<br>price proposals")}${arrow}
    ${box("Safety engine", "±€10 / change<br>≥3 offers · ≤12 h data", "#10302a", "#4fd1b5")}
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:28px;margin-top:40px">
    ${box("AI copilot", "tool registry · strict schemas<br>orchestrator · grounding validator<br>read + evaluate, never approve")}
    ${box("Approval center", "approve · modify · reject<br>rollback · emergency stop", "#10302a", "#4fd1b5")}
    ${box("Channel manager", "sandbox simulator · dry run<br>(production integration planned)", "#1b1c21", "#5a5d66")}
  </div>
  <div style="display:flex;gap:14px;margin-top:40px;font:500 14px 'JetBrains Mono';color:#b4b6bd;flex-wrap:wrap">
    ${["FastAPI", "Next.js", "PostgreSQL", "Celery/Redis", "SSE", "OpenAI / Anthropic", "Docker"].map((x) => `<span style="border:1px solid #34363e;border-radius:8px;padding:6px 10px">${x}</span>`).join("")}
  </div></body>`);
  await d.evaluate(() => document.fonts.ready);
  await d.screenshot({ path: join(ROOT, "assets/projects/kis-architecture.png") });
  await d.close();
}
await og("assets/img/og.jpg", "From ideas to intelligent products.", "AI & Full-Stack Software Engineer", "/assets/img/khaled-mohebi.webp");
for (const p of projects.filter((x) => x.image)) {
  await og(p.image.slice(1).replace(/\.(webp|png)$/, "-og.jpg"), `${p.name} — ${p.tagline.en}`, p.category.en, p.image);
}

const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
await icon.setContent(`<body style="margin:0"><div style="width:180px;height:180px;background:#121316;color:#f7f7f5;display:grid;place-items:center;font:600 72px 'JetBrains Mono'">KM</div></body>`);
await icon.screenshot({ path: join(ROOT, "assets/img/apple-touch-icon.png") });
await browser.close();
console.log("Assets generated.");
