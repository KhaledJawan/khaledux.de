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
const C = {
  en: {
    title: "AI & Full-Stack Software Engineer",
    location: "Trier, Germany",
    h: { profile: "Profile", skills: "Core Skills", experience: "Professional Experience", education: "Education", certs: "Certificates", cp: "Competitive Programming", volunteer: "Volunteering", languages: "Languages", strengths: "Strengths", products: "Selected Products", furtherEdu: "Continuing Education" },
    profile: "Software engineer with a Computer Science degree and a product design background, building complete digital products – from data model and backend to web and Android apps and the AI layer on top. Experienced with LLM integration, AI agents and tool calling, RAG and MCP, Python/FastAPI, Next.js/TypeScript, Kotlin/Jetpack Compose and Supabase/PostgreSQL. Self-employed since 2023, open to permanent roles in Germany. German C1.",
    skills: [
      ["AI", "LLM integration (OpenAI, Anthropic, Gemini), AI agents & tool calling, RAG, MCP, structured outputs, AI workflow automation"],
      ["Backend", "Python, FastAPI, Node.js, REST APIs, authentication & authorisation, Celery/Redis"],
      ["Frontend", "React, Next.js, TypeScript, JavaScript, Tailwind CSS, HTML/CSS, responsive web apps"],
      ["Mobile", "Kotlin, Jetpack Compose, Wear OS, Java, Flutter/Dart, Compose Multiplatform"],
      ["Data & Infra", "PostgreSQL, PostGIS, Supabase, SQLite, Redis, Docker, CI/CD, Vercel, Cloudflare"],
      ["Design", "UX/UI, Figma, Adobe Creative Suite, design systems, prototyping, UX research"],
    ],
    independent: [
      "Design, build and run SaaS, AI and mobile products end to end – product idea, architecture, data model, backend, web and Android apps, deployment.",
      "Integrate LLMs into real workflows: tool calling with strict schemas, grounding validation, human approval steps and MCP access to business data.",
      "Write a project DNA before development to keep vision, architecture, design and implementation consistent.",
    ],
    productsList: [
      ["Mizzz — restaurant ecosystem of five applications", "Next.js platform, four Android apps (Kotlin, Jetpack Compose, Wear OS), a local offline server, and an MCP server that lets ChatGPT and Claude reach operational data under row-level-security permissions. Since December 2024. In production in two restaurants, around 35 users. Live on the Apple App Store and Google Play."],
      ["KIS — revenue-intelligence platform, Hotel Karlsmühle (near Trier)", "Python/FastAPI, PostgreSQL/PostGIS, SQLAlchemy, Celery/Redis. Continuous competitor rate monitoring and an AI copilot with an approval workflow: the model proposes pricing decisions and is never permitted to execute them. Since September 2026."],
      ["Teksi1 — mobility platform", "Passenger and driver apps (Kotlin, Jetpack Compose, Hilt), Google Maps, Supabase, admin dashboard, trilingual. Currently in pilot."],
      ["Farsi Familie, iName, OMA, ATAN PRO — live platforms", "Next.js, Supabase/PostGIS and Cloudflare Workers with row-level security, versioned APIs and tested tenant isolation."],
    ],
    microcis: ["Senior developer and technical lead of the development team.", "Implementation, code review and task allocation; sign-off with the product side.", "Remote from 2021."],
    moore: ["First year as an Android developer (Kotlin/Java), then fully in UI/UX design.", "Mobile and web interfaces for mobility, fintech and marketplace products, including security-critical payment flows."],
    productsLabel: "Products",
    microcisProducts: "Maktab (education platform) & Anar Store (e-commerce)",
    mooreProducts: "Buber Taxi, Hesab Payment App, One.af",
    bsc: "Algorithms, data structures, software design and development. Thesis: Augmented Reality in Education.",
    cp: ["1st place – national ICPC programming contest, Afghanistan", "ICPC World Finals Moscow 2021 – Team Coach"],
    volunteer: "Technisches Hilfswerk (THW), Trier – Federal Volunteer Service Dec 2024 – Nov 2025, volunteer since 2026",
    languages: [["German", "C1"], ["English", "Fluent"], ["Dari / Persian", "Native"]],
  },
  de: {
    title: "AI & Full-Stack Software Engineer",
    location: "Trier, Deutschland",
    h: { profile: "Profil", skills: "Kernkompetenzen", experience: "Berufserfahrung", education: "Ausbildung", certs: "Zertifikate", cp: "Programmierwettbewerbe", volunteer: "Ehrenamt", languages: "Sprachen", strengths: "Stärken", products: "Ausgewählte Produkte", furtherEdu: "Weiterbildung" },
    profile: "Software Engineer mit Informatikstudium und Hintergrund im Produktdesign. Ich entwickle digitale Produkte vollständig – vom Datenmodell über Backend, Web- und Android-Apps bis zur KI-Schicht. Erfahrung mit LLM-Integration, KI-Agenten und Tool Calling, RAG und MCP, Python/FastAPI, Next.js/TypeScript, Kotlin/Jetpack Compose und Supabase/PostgreSQL. Selbstständig seit 2023, offen für eine Festanstellung in Deutschland. Deutsch C1.",
    skills: [
      ["KI", "LLM-Integration (OpenAI, Anthropic, Gemini), KI-Agenten & Tool Calling, RAG, MCP, Structured Outputs, KI-Workflow-Automatisierung"],
      ["Backend", "Python, FastAPI, Node.js, REST-APIs, Authentifizierung & Autorisierung, Celery/Redis"],
      ["Frontend", "React, Next.js, TypeScript, JavaScript, Tailwind CSS, HTML/CSS, responsive Web-Apps"],
      ["Mobile", "Kotlin, Jetpack Compose, Wear OS, Java, Flutter/Dart, Compose Multiplatform"],
      ["Daten & Infra", "PostgreSQL, PostGIS, Supabase, SQLite, Redis, Docker, CI/CD, Vercel, Cloudflare"],
      ["Design", "UX/UI, Figma, Adobe Creative Suite, Designsysteme, Prototyping, UX-Research"],
    ],
    independent: [
      "Konzeption, Entwicklung und Betrieb von SaaS-, KI- und Mobile-Produkten – von Produktidee, Architektur und Datenmodell über Backend, Web- und Android-Apps bis zum Deployment.",
      "Integration von LLMs in echte Abläufe: Tool Calling mit strikten Schemas, Grounding-Validierung, menschliche Freigaben und MCP-Zugriff auf Geschäftsdaten.",
      "Vor jeder Entwicklung eine Projekt-DNA, die Vision, Architektur, Design und Umsetzung konsistent hält.",
    ],
    productsList: [
      ["Mizzz — Restaurant-Ökosystem aus fünf Anwendungen", "Next.js-Plattform, vier Android-Apps (Kotlin, Jetpack Compose, Wear OS), ein lokaler Offline-Server und ein MCP-Server, über den ChatGPT und Claude unter Row-Level-Security-Rechten auf Betriebsdaten zugreifen. Seit Dezember 2024. In Produktion in zwei Restaurants, rund 35 Nutzerinnen und Nutzern. Live im Apple App Store und bei Google Play."],
      ["KIS — Revenue-Intelligence-Plattform, Hotel Karlsmühle (bei Trier)", "Python/FastAPI, PostgreSQL/PostGIS, SQLAlchemy, Celery/Redis. Laufende Beobachtung der Wettbewerbspreise und ein KI-Copilot mit Freigabe-Workflow: Das Modell schlägt Preisentscheidungen vor, darf sie aber nie selbst ausführen. Seit September 2026."],
      ["Teksi1 — Mobilitätsplattform", "Fahrgast- und Fahrer-Apps (Kotlin, Jetpack Compose, Hilt), Google Maps, Supabase, Admin-Dashboard, dreisprachig. Aktuell im Pilotbetrieb."],
      ["Farsi Familie, iName, OMA, ATAN PRO — Live-Plattformen", "Next.js, Supabase/PostGIS und Cloudflare Workers mit Row-Level-Security, versionierten APIs und getesteter Mandantenisolation."],
    ],
    microcis: ["Senior Developer und technische Leitung des Entwicklungsteams.", "Implementierung, Code-Reviews und Aufgabenverteilung; Abstimmung mit der Produktseite.", "Ab 2021 remote."],
    moore: ["Erstes Jahr als Android-Entwickler (Kotlin/Java), danach vollständig im UX/UI-Design.", "Mobile und Web-Interfaces für Mobilität, Fintech und Marktplätze, inklusive sicherheitskritischer Zahlungsabläufe."],
    productsLabel: "Produkte",
    microcisProducts: "Maktab (Lernplattform) & Anar Store (E-Commerce)",
    mooreProducts: "Buber Taxi, Hesab Payment App, One.af",
    bsc: "Algorithmen, Datenstrukturen, Softwaredesign und -entwicklung. Abschlussarbeit: Augmented Reality in der Bildung.",
    cp: ["1. Platz – nationaler ICPC-Programmierwettbewerb, Afghanistan", "ICPC World Finals Moskau 2021 – Team-Coach"],
    volunteer: "Technisches Hilfswerk (THW), Trier – Bundesfreiwilligendienst Dez. 2024 – Nov. 2025, seit 2026 ehrenamtlich",
    languages: [["Deutsch", "C1"], ["Englisch", "Fließend"], ["Dari / Persisch", "Muttersprache"]],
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
  const n = exp("independent"), mi = exp("microcis"), mo = exp("moore");
  const bsc = edu("bsc"), era = edu("era"), mdh = edu("mdh"), ger = edu("german");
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
.sub { margin: 7px 0 2px; font-weight: 700; break-after: avoid; }
.prod { margin: 5px 0 1px; break-after: avoid; }
ul { margin: 2px 0 6px; padding-left: 26px; }
li { margin: 0 0 2px; }
.item { break-inside: avoid; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px; }
.muted { color: #333; }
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
  <div class="item">${role(t(n.title, l), t(n.org, l), "", range(n, l))}${ul(c.independent.map(esc))}</div>
  <p class="sub">${c.h.products}</p>
  ${c.productsList.map(([name, text]) => `<div class="item"><p class="prod indent">${esc(name)}</p>${ul([esc(text)])}</div>`).join("")}
  <div class="item">${role(t(mi.title, l), "Microcis", "Kabul", range(mi, l))}<p class="indent"><b>${c.productsLabel}:</b> ${esc(c.microcisProducts)}</p>${ul(c.microcis.map(esc))}</div>
  <div class="item">${role(t(mo.title, l), "Moore Afghanistan", "Kabul", range(mo, l))}<p class="indent"><b>${c.productsLabel}:</b> ${esc(c.mooreProducts)}</p>${ul(c.moore.map(esc))}</div>
</section>

<section class="item"><h2>${c.h.education}</h2>
  <p class="role"><b>${esc(t(bsc.title, l))}</b> – Avicenna University, Kabul · ${esc(range(bsc, l))}</p>
  <p class="indent">${esc(c.bsc)}</p>
  <p class="sub">${c.h.furtherEdu}</p>
  ${ul([era, mdh, ger].map((e) => `${esc(t(e.title, l).replace(/^(Continuing Education: |Weiterbildung )/, ""))} – ${esc(t(e.org, l))} (${esc(range(e, l).replace(/^(\d{4}) – \1$/, "$1"))})`))}
</section>

<section class="item cols">
  <div><h2>${c.h.certs}</h2>${ul(P.certifications.map((x) => `<b>${esc(t(x.title, l))}</b>`))}</div>
  <div><h2>${c.h.cp}</h2>${ul(c.cp.map((x) => `<b>${esc(x)}</b>`))}</div>
</section>

<section class="item"><h2>${c.h.volunteer}</h2><p class="indent">${esc(c.volunteer)}</p></section>

<section class="item cols">
  <div><h2>${c.h.languages}</h2><div class="indent">${c.languages.map(([k, v]) => `<p><b>${esc(k)}</b> — ${esc(v)}</p>`).join("")}</div></div>
  <div><h2>${c.h.strengths}</h2>${ul(P.strengths.map((x) => esc(t(x, l))))}</div>
</section>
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
