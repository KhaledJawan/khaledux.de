// Generates the CV PDFs (English + German) plus social preview images.
// Requires Playwright with Chromium (dev only): `npm run assets`.
// Content comes from src/content — the same source as the website.
// Design: Khaled's classic CV layout (Arial-style, black on white, bold section headings with thin
// dividers, contact block top right) – two pages, single column, ATS-friendly selectable text.
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as P from "./content/profile.mjs";
import { projects } from "./content/projects.mjs";

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_HTML = join(ROOT, "src/cv-html");
// Liberation Sans (SIL OFL) is metrically identical to Arial and embeds as normal TrueType.
const FONT_DIR = "file://" + join(ROOT, "src/cv-fonts");
mkdirSync(OUT_HTML, { recursive: true });
mkdirSync(join(ROOT, "assets/cv"), { recursive: true });

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (v, l) => (v && typeof v === "object" && !Array.isArray(v) ? v[l] : v);
const MON = { en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], de: ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."] };
const d = (ym, l) => (ym ? `${MON[l][Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}` : l === "de" ? "heute" : "Present");
const range = (i, l) => `${i.startLabel ? t(i.startLabel, l) : d(i.start, l)} – ${i.endLabel ? t(i.endLabel, l) : d(i.end, l)}`;
const exp = (id) => P.experience.find((e) => e.id === id);
const edu = (id) => P.education.find((e) => e.id === id);

// ---------------------------------------------------------------- CV text (facts only)
// Experience and education bullets are pulled directly from src/content/profile.mjs
// (see expOrder/eduOrder in cvHtml) so the CV never drifts from the website/chat content.
// Only CV-specific labels and the profile summary live here.
const EXP_ORDER = ["independent", "event-planning", "thw", "microcis", "moore", "avicenna-webdev", "bluesonic"];
const EDU_ORDER = ["era", "mdh", "german", "bsc"];

const C = {
  en: {
    title: "AI & Full-Stack Software Engineer",
    location: "Trier, Germany",
    h: { profile: "Profile", skills: "Technical Skills", experience: "Experience", education: "Education & Training", awards: "Awards & Community", languages: "Languages & Additional" },
    profile: "AI and full-stack software engineer with a B.Sc. in Computer Science: roughly seven years in software engineering — starting as an Android developer, most recently almost four years self-employed with an AI focus, and before that over two years as a senior developer and team lead. Plus over two years of UX/UI design in product teams. I build products end to end: data model, backend, web and Android clients, and the AI layer on top — among them a five-app restaurant ecosystem with its own MCP server, in production in two restaurants, and a revenue-intelligence platform for Hotel Karlsmühle near Trier. Focus: LLM integration, RAG, AI agents and backend architecture. 1st place in Afghanistan's national ICPC contest. German C1, English fluent, Dari native; open to relocation within Germany.",
    skills: [
      ["Artificial Intelligence", "LLM integration (OpenAI, Anthropic, Gemini), RAG, AI agents, tool calling, Model Context Protocol (MCP), LangChain, evaluation and monitoring"],
      ["Backend", "Python, FastAPI, Node.js, REST APIs, authentication and authorization"],
      ["Frontend", "TypeScript, React, Next.js, JavaScript, HTML, CSS, Tailwind CSS"],
      ["Mobile", "Kotlin, Jetpack Compose, Wear OS, Compose Multiplatform, Java, Flutter/Dart"],
      ["Databases", "PostgreSQL, PostGIS, pgvector, Supabase, Redis, MySQL, SQLite"],
      ["Infrastructure", "Docker, CI/CD, Linux servers, Vercel, Cloudflare Workers/D1, Firebase"],
      ["Product design", "UX/UI design, Figma, design systems, prototyping, UX research"],
    ],
  },
  de: {
    title: "AI & Full-Stack Software Engineer",
    location: "Trier, Deutschland",
    h: { profile: "Profil", skills: "Technische Fähigkeiten", experience: "Berufserfahrung", education: "Ausbildung & Weiterbildung", awards: "Erfolge & Engagement", languages: "Sprachen & Weiteres" },
    profile: "KI- und Full-Stack-Software-Engineer mit B.Sc. in Informatik: rund sieben Jahre Erfahrung in der Softwareentwicklung — beginnend als Android-Entwickler, zuletzt fast vier Jahre selbstständig mit Fokus auf KI, davor über zwei Jahre als Senior Developer und Teamleiter. Dazu über zwei Jahre UX/UI-Design in Produktteams. Ich entwickle Produkte vollständig: Datenmodell, Backend, Web- und Android-Clients sowie die KI-Schicht darüber — darunter ein Restaurant-Ökosystem aus fünf Anwendungen mit eigenem MCP-Server, in Produktion in zwei Restaurants, und eine Revenue-Intelligence-Plattform für das Hotel Karlsmühle bei Trier. Schwerpunkt: LLM-Integration, RAG, KI-Agenten und Backend-Architektur. 1. Platz beim nationalen ICPC-Wettbewerb Afghanistans. Deutsch C1, Englisch fließend, Dari Muttersprache; offen für einen Umzug innerhalb Deutschlands.",
    skills: [
      ["Künstliche Intelligenz", "LLM-Integration (OpenAI, Anthropic, Gemini), RAG, KI-Agenten, Tool Calling, Model Context Protocol (MCP), LangChain, Evaluation und Monitoring"],
      ["Backend", "Python, FastAPI, Node.js, REST-APIs, Authentifizierung und Autorisierung"],
      ["Frontend", "TypeScript, React, Next.js, JavaScript, HTML, CSS, Tailwind CSS"],
      ["Mobile", "Kotlin, Jetpack Compose, Wear OS, Compose Multiplatform, Java, Flutter/Dart"],
      ["Datenbanken", "PostgreSQL, PostGIS, pgvector, Supabase, Redis, MySQL, SQLite"],
      ["Infrastruktur", "Docker, CI/CD, Linux-Server, Vercel, Cloudflare Workers/D1, Firebase"],
      ["Produktdesign", "UX/UI-Design, Figma, Designsysteme, Prototyping, UX-Research"],
    ],
  },
};

// Simple line icons (vector, not emoji) for the contact block.
const ICON = {
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  web: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  code: '<svg viewBox="0 0 24 24"><path d="m8 8-4 4 4 4M16 8l4 4-4 4"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.4 11.4 0 0 0 .57 3.6 1 1 0 0 1-.25 1Z"/></svg>',
};

function cvHtml(l) {
  const c = C[l];
  const role = (title, org, place, dates) => `<p class="role"><b>${esc(title)} — ${esc(org)}</b>${place ? `, ${esc(place)}` : ""} · ${esc(dates)}</p>`;
  const ul = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
  const expItems = EXP_ORDER.map(exp);
  const eduItems = EDU_ORDER.map(edu);
  const awards = P.achievements.filter((a) => a.cv);
  const eduLabel = (e) => t(e.title, l).replace(/^Continuing Education: /, "Professional training, ").replace(/^Weiterbildung /, "Weiterbildung, ");
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8">
<title>${esc(P.person.name)} – ${l === "de" ? "Lebenslauf" : "CV"}</title>
<meta name="author" content="${esc(P.person.shortName)}">
<meta name="subject" content="${esc(c.title)}">
<meta name="keywords" content="${esc(P.person.targetRoles.join(", "))}">
<style>
@font-face { font-family: "CV Sans"; font-weight: 400; src: url("${FONT_DIR}/LiberationSans-Regular.ttf") format("truetype"); }
@font-face { font-family: "CV Sans"; font-weight: 700; src: url("${FONT_DIR}/LiberationSans-Bold.ttf") format("truetype"); }
@page { size: A4; margin: 17mm 17mm 15mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: "CV Sans", Arial, sans-serif; font-size: 9.6pt; line-height: 1.42; color: #000; }
header { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; margin-bottom: 14px; }
h1 { font-size: 21pt; font-weight: 700; margin: 0 0 3px; letter-spacing: -0.01em; }
.title { font-weight: 700; font-size: 9.6pt; margin: 0; }
.contact { list-style: none; margin: 2px 0 0; padding: 0; font-size: 8.8pt; line-height: 1.5; }
.contact li { display: flex; align-items: center; gap: 6px; }
.contact a { color: #000; text-decoration: none; }
.contact svg { width: 10px; height: 10px; fill: none; stroke: #333; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; }
h2 { font-size: 12pt; font-weight: 700; margin: 0 0 7px; break-after: avoid; }
section { padding: 11px 0 12px; border-top: 1px solid #c8c8c8; }
section.first { border-top: 0; padding-top: 0; }
p { margin: 0 0 5px; }
.indent { padding-left: 10px; }
.justify { text-align: justify; hyphens: auto; -webkit-hyphens: auto; }
.skills p { margin: 0 0 2px; }
.role { margin: 6px 0 3px; break-after: avoid; }
ul { margin: 2px 0 6px; padding-left: 26px; }
li { margin: 0 0 2px; }
.item { break-inside: avoid; }
</style></head><body>
<header>
  <div><h1>${esc(P.person.name)}</h1><p class="title">${esc(c.title)}</p></div>
  <ul class="contact">
    <li>${ICON.pin}${esc(c.location)}</li>
    <li>${ICON.mail}<a href="mailto:${P.person.email}">${P.person.email}</a></li>
    <li>${ICON.phone}<a href="tel:${P.person.phone.replace(/\s/g, "")}">${esc(P.person.phone)}</a></li>
    <li>${ICON.link}<a href="${P.person.links.linkedin}">linkedin.com/in/khaled-jawan</a></li>
    <li>${ICON.code}<a href="${P.person.links.github}">github.com/KhaledJawan</a></li>
    <li>${ICON.web}<a href="${P.SITE_URL}">www.khaledux.de</a></li>
  </ul>
</header>

<section class="first"><h2>${c.h.profile}</h2><p class="indent justify">${esc(c.profile)}</p></section>

<section class="skills"><h2>${c.h.skills}</h2><div class="indent">${c.skills.map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(v)}</p>`).join("")}</div></section>

<section><h2>${c.h.experience}</h2>
  ${expItems.map((e) => {
    const bullets = t(e.bullets, l);
    const body = bullets ? ul(bullets.map(esc)) : `<p class="indent">${esc(t(e.summary, l))}</p>`;
    return `<div class="item">${role(t(e.title, l), t(e.org, l), e.place ? t(e.place, l) : "", range(e, l))}${body}</div>`;
  }).join("")}
</section>

<section class="item"><h2>${c.h.education}</h2>
  ${eduItems.map((e) => `<div class="item"><p class="role"><b>${esc(eduLabel(e))}</b> – ${esc(t(e.org, l))} · ${esc(range(e, l).replace(/^(\d{4}) – \1$/, "$1"))}</p><p class="indent">${esc(t(e.summary, l))}</p></div>`).join("")}
</section>

<section class="item"><h2>${c.h.awards}</h2>${ul(awards.map((a) => `<b>${esc(t(a.title, l))}</b> — ${esc(t(a.text, l))}`))}</section>

<section class="item"><h2>${c.h.languages}</h2><div class="indent">
  <p>${P.languages.map((x) => `${esc(t(x.name, l))} — ${esc(t(x.level, l))}`).join(" · ")}</p>
  <p>${esc(t(P.person.drivingLicence, l))} · ${esc(l === "de" ? "Offen für einen Umzug innerhalb Deutschlands" : "Open to relocation within Germany")}</p>
</div></section>
</body></html>`;
}

function countPages(buf) {
  return (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
}

const { chromium } = require("playwright");
const browser = await chromium.launch();
const page = await browser.newPage();

for (const c of P.cvFiles) {
  const html = cvHtml(c.lang);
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
