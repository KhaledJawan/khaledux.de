// Static site generator for khaledux.de. No dependencies: `node src/build.mjs`.
// Reads src/content/*.mjs and writes HTML pages, sitemap, robots, redirects and
// the AI chat knowledge base into the repository root (served by GitHub Pages).

import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as P from "./content/profile.mjs";
import { projects, STATUS, experiments } from "./content/projects.mjs";
import { ui, routes, seo } from "./i18n.mjs";
import { buildKnowledge, PROJECT_ALIASES } from "./knowledge.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = P.SITE_URL;
const LANGS = ["de", "en"];
const ASSET_V = "20261202d";
const written = [];

// ---------- helpers ----------
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const t = (v, lang) => (v && typeof v === "object" && !Array.isArray(v) && (v.de !== undefined || v.en !== undefined) ? v[lang] : v);
const write = (rel, content) => {
  const file = join(ROOT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  written.push(rel);
};
const outPath = (url) => (url.endsWith("/") ? `${url.slice(1)}index.html` : url.slice(1));
const fmtMonth = (ym, lang) => {
  const [y, m] = ym.split("-").map(Number);
  return `${ui[lang].months[m - 1]} ${y}`;
};
const range = (item, lang) => {
  const start = item.startLabel ? t(item.startLabel, lang) : fmtMonth(item.start, lang);
  const end = item.endLabel ? t(item.endLabel, lang) : item.end ? fmtMonth(item.end, lang) : ui[lang].present;
  return start === end ? start : `${start} – ${end}`;
};
const other = (lang) => (lang === "de" ? "en" : "de");

const icon = {
  apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z"/></svg>',
  github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Zm0 .5 9 6 9-6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  external: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M14 4h6v6m0-6L10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg>',
  sun: '<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></g></svg>',
  moon: '<svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4V5.5Z"/><path fill="currentColor" d="M8.5 10.2h.01M12 10.2h.01M15.5 10.2h.01" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

const GROUPS = {
  ai: { de: "KI", en: "AI" },
  web: { de: "Web & SaaS", en: "Web & SaaS" },
  mobile: { de: "Mobile", en: "Mobile" },
  early: { de: "Prototyp & Konzept", en: "Prototype & Concept" },
};
const groupsOf = (p) => {
  const c = p.category.en.toLowerCase();
  const g = [];
  if (/\bai\b/.test(c)) g.push("ai");
  if (/saas|web|full-stack|e-commerce|community|education|api|geospatial/.test(c) || p.stack?.some((x) => /next\.js|astro|cloudflare workers/i.test(x))) g.push("web");
  if (/mobile/.test(c) || p.stack?.some((x) => /kotlin|flutter|android/i.test(x))) g.push("mobile");
  if (["prototype", "concept"].includes(p.status)) g.push("early");
  return g;
};
const STORE = {
  appStore: { icon: "apple", top: { de: "Laden im", en: "Download on the" }, name: "App Store", os: "iOS" },
  googlePlay: { icon: "play", top: { de: "Jetzt bei", en: "Get it on" }, name: "Google Play", os: "Android" },
  googlePlayTest: { icon: "play", top: { de: "Geschlossener Test", en: "Closed test" }, name: "Google Play", os: "Android", test: true },
};
// Official-style store buttons. compact = small text links for project cards.
function storeButtons(p, lang, compact = false) {
  const apps = p.apps || [];
  if (!apps.length) return "";
  const multi = apps.length > 1;
  const btn = (a, key) => {
    const S = STORE[key];
    const label = `${t(a.name, lang)} – ${S.top[lang]} ${S.name}`;
    return compact
      ? `<a class="store-mini${S.test ? " store-mini--test" : ""}" href="${a[key]}" target="_blank" rel="noopener" aria-label="${esc(label)}">${icon[S.icon]}<span>${S.name}${S.test ? ` <em>${lang === "de" ? "Test" : "test"}</em>` : ""}</span></a>`
      : `<a class="store-btn${S.test ? " store-btn--test" : ""}" href="${a[key]}" target="_blank" rel="noopener" aria-label="${esc(label)}">${icon[S.icon]}<span><small>${esc(S.top[lang])}</small>${S.name}</span></a>`;
  };
  if (compact) {
    const keys = Object.keys(STORE).filter((k) => apps.some((a) => a[k]));
    const first = (k) => apps.find((a) => a[k]);
    return `<p class="store-minis">${keys.map((k) => btn(first(k), k)).join("")}</p>`;
  }
  return `<div class="store-groups">${apps.map((a) => `<div class="store-group">${multi ? `<p class="store-app">${esc(t(a.name, lang))}</p>` : ""}<div class="store-row">${Object.keys(STORE).filter((k) => a[k]).map((k) => btn(a, k)).join("")}</div></div>`).join("")}</div>${apps.some((a) => a.googlePlayTest) ? `<p class="store-note small muted">${esc(lang === "de" ? "Google Play: geschlossener Test – der Link funktioniert, wenn du als Tester freigeschaltet bist." : "Google Play: closed testing – the link works if you're on the tester list.")}</p>` : ""}`;
}
const statusBadge = (p, lang) => `<span class="status status--${p.status}">${esc(t(STATUS[p.status], lang))}</span>`;
const list = (items, cls = "") => (items && items.length ? `<ul class="${cls}">${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : "");
const shot = (p, lang, sizes = "(min-width: 900px) 50vw, 100vw", eager = false) =>
  p.image
    ? `<img src="${p.image}"${p.imageKind === "diagram" ? ' class="is-diagram"' : ""} width="1280" height="800" alt="${esc(p.imageKind === "diagram" ? `${ui[lang].project.diagramAlt} ${p.name}` : `${ui[lang].project.shotAlt} ${p.name}`)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" sizes="${sizes}">`
    : `<div class="shot-placeholder" aria-hidden="true"><span>${esc(p.name)}</span><small>${esc(t(p.category, lang))}</small></div>`;

// ---------- layout ----------
function head({ lang, title, desc, path, alt, type = "website", jsonld = [], image = "/assets/img/og.jpg", noindex = false }) {
  const canonical = SITE + path;
  const altHref = alt ? SITE + alt : null;
  const dePath = lang === "de" ? path : alt;
  const enPath = lang === "en" ? path : alt;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${esc(P.person.shortName)}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow">'}
<link rel="canonical" href="${canonical}">
${altHref ? `<link rel="alternate" hreflang="de" href="${SITE + dePath}">
<link rel="alternate" hreflang="en" href="${SITE + enPath}">
<link rel="alternate" hreflang="x-default" href="${SITE + dePath}">` : ""}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Khaled Mohebi">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE + image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${lang === "de" ? "de_DE" : "en_US"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE + image}">
<meta name="theme-color" content="#f7f7f5" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c0d10" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<script>(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})();</script>
<link rel="preload" href="/assets/fonts/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${ASSET_V}">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>`;
}

function header(lang, current, alt) {
  const L = ui[lang];
  const home = routes[lang].home;
  const onHome = current === "home";
  const a = (hash) => (onHome ? `#${hash}` : `${home}#${hash}`);
  const items = [
    [routes[lang].projects, L.nav.projects, current === "projects"],
    [a("expertise"), L.nav.expertise],
    [a("about"), L.nav.about],
    [a("experience"), L.nav.experienceShort],
    [a("achievements"), L.nav.achievements],
    [a("cv"), L.nav.cv],
    [a("contact"), L.nav.contact],
  ];
  return `<a class="skip" href="#main">${esc(L.skip)}</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${home}" aria-label="Khaled Mohebi – ${esc(L.nav.home)}"><span class="brand-mark" aria-hidden="true">KM</span><span class="brand-text">Khaled Mohebi</span></a>
    <nav class="nav" id="site-nav" aria-label="${lang === "de" ? "Hauptnavigation" : "Main navigation"}">
      <ul>${items.map(([href, label, cur]) => `<li><a href="${href}"${cur ? ' aria-current="page"' : ""}>${esc(label)}</a></li>`).join("")}</ul>
    </nav>
    <div class="header-actions">
      <a class="lang-switch" href="${alt}" hreflang="${other(lang)}" lang="${other(lang)}" aria-label="${esc(L.switchLabel)}">${other(lang).toUpperCase()}</a>
      <button class="icon-btn theme-toggle" type="button" aria-label="${esc(L.themeToggle)}">${icon.sun}${icon.moon}</button>
      <button class="icon-btn nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="${esc(L.menu)}">${icon.menu}</button>
    </div>
  </div>
</header>`;
}

function footer(lang) {
  const L = ui[lang];
  return `<footer class="site-footer">
  <div class="wrap footer-inner">
    <p>© ${new Date().getFullYear()} ${esc(P.person.name)} · ${esc(t(P.person.title, lang))} · ${esc(t(P.person.location, lang))}</p>
    <ul class="social">
      <li><a href="${P.person.links.github}" rel="me noopener" target="_blank" aria-label="GitHub">${icon.github}</a></li>
      <li><a href="${P.person.links.linkedin}" rel="me noopener" target="_blank" aria-label="LinkedIn">${icon.linkedin}</a></li>
      <li><a href="mailto:${P.person.email}" aria-label="${esc(L.contact.email)}">${icon.mail}</a></li>
    </ul>
  </div>
</footer>
<div id="chat-root" data-lang="${lang}" data-i18n="${esc(JSON.stringify(L.chat))}"></div>
<script src="/assets/js/site.js?v=${ASSET_V}" defer></script>
<script src="/assets/js/chat-data.js?v=${ASSET_V}" defer></script>
<script src="/assets/js/chat.js?v=${ASSET_V}" defer></script>
</body>
</html>
`;
}

// ---------- structured data ----------
const personLd = (lang) => ({
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${SITE}/#person`,
  name: P.person.shortName,
  alternateName: [P.person.fullName, P.person.name, ...P.person.alternateNames],
  jobTitle: t(P.person.title, lang),
  description: t(P.person.intro, lang),
  url: SITE + routes[lang].home,
  image: SITE + P.person.photo,
  email: `mailto:${P.person.email}`,
  address: { "@type": "PostalAddress", addressLocality: "Trier", addressCountry: "DE" },
  sameAs: [P.person.links.github, P.person.links.linkedin],
  alumniOf: { "@type": "CollegeOrUniversity", name: "Avicenna University" },
  knowsLanguage: ["de", "en", "fa"],
  knowsAbout: ["Artificial Intelligence", "Agentic AI", "Large Language Models", "Retrieval-Augmented Generation", "Model Context Protocol", "Full-Stack Software Engineering", "Python", "FastAPI", "React", "Next.js", "TypeScript", "Android", "Kotlin", "Jetpack Compose", "PostgreSQL", "Supabase", "UX Design"],
});
const websiteLd = (lang) => ({
  "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE + "/", name: "Khaled Mohebi", inLanguage: lang, author: { "@id": `${SITE}/#person` },
});
const crumbs = (lang, items) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path })),
});

// ---------- sections ----------
function projectCard(p, lang, big = false) {
  const L = ui[lang];
  const href = routes[lang].project(p.slug);
  return `<article class="project-card${big ? " project-card--big" : ""} reveal" data-groups="${groupsOf(p).join(" ")}">
  <a class="project-media" href="${href}" tabindex="-1" aria-hidden="true">${shot(p, lang, big ? "(min-width: 900px) 55vw, 100vw" : "(min-width: 900px) 33vw, 100vw")}</a>
  <div class="project-body">
    <div class="project-meta">${statusBadge(p, lang)}<span class="category">${esc(t(p.category, lang))}</span></div>
    <h3><a href="${href}">${esc(p.name)} <span class="tagline">— ${esc(t(p.tagline, lang))}</span></a></h3>
    <p>${esc(t(p.summary, lang))}</p>
    ${p.stack && p.stack.length ? `<ul class="tags" aria-label="${esc(L.project.stack)}">${p.stack.slice(0, big ? 7 : 5).map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
    <a class="text-link" href="${href}">${esc(L.cta.caseStudy)} ${icon.arrow}</a>
    ${storeButtons(p, lang, true)}
  </div>
</article>`;
}

function timelineItem(item, lang) {
  return `<li class="tl-item${item.compact ? " tl-item--compact" : ""}">
  <p class="tl-date">${esc(range(item, lang))}</p>
  <div><h4>${esc(t(item.title, lang))}</h4><p class="tl-org">${item.url ? `<a href="${item.url}" target="_blank" rel="noopener">${esc(t(item.org, lang))}</a>` : esc(t(item.org, lang))}${item.place ? ` · ${esc(t(item.place, lang))}` : ""}</p>
  ${item.summary ? `<p>${esc(t(item.summary, lang))}</p>` : ""}</div>
</li>`;
}

function homePage(lang) {
  const L = ui[lang];
  const S = L.sections;
  const path = routes[lang].home;
  const alt = routes[other(lang)].home;
  const featured = projects.filter((p) => p.featured).sort((a, b) => a.featured - b.featured);
  const cvMain = P.cvFiles.find((c) => c.lang === lang);
  const cvOrdered = [cvMain, ...P.cvFiles.filter((c) => c !== cvMain)];
  const cvCard = `<div class="cv-card cv-card--single reveal">
        <div class="cv-meta"><h3>${esc(S.cvCardTitle)}</h3><p>${esc(S.cvCardText)}</p></div>
        <ul class="cv-actions">${cvOrdered
          .map((c, i) => `<li><a class="btn ${i === 0 ? "btn--primary" : "btn--ghost"}" href="${c.file}" download hreflang="${c.lang}">${icon.download} ${c.lang === "de" ? "Deutsch" : "English"} <span class="cv-pdf">PDF</span></a></li>`)
          .join("")}</ul>
      </div>`;

  const body = `<body>
${header(lang, "home", alt)}
<main id="main">
  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">${esc(t(P.person.title, lang))}</p>
        <h1 id="hero-title">${esc(t(P.person.headline, lang))}</h1>
        <p class="lead">${esc(t(P.person.intro, lang))}</p>
        <ul class="focus" aria-label="${lang === "de" ? "Schwerpunkte" : "Focus areas"}">${P.person.focusAreas.map((f) => `<li>${esc(t(f, lang))}</li>`).join("")}</ul>
        <div class="actions">
          <a class="btn btn--primary" href="#projects">${esc(L.cta.projects)} ${icon.arrow}</a>
          <a class="btn btn--ghost" href="${cvMain.file}" download>${icon.download} ${esc(L.cta.cv)}</a>
        </div>
        <ul class="social social--hero">
          <li><a href="${P.person.links.github}" rel="me noopener" target="_blank">${icon.github}<span>GitHub</span></a></li>
          <li><a href="${P.person.links.linkedin}" rel="me noopener" target="_blank">${icon.linkedin}<span>LinkedIn</span></a></li>
          <li><a href="mailto:${P.person.email}">${icon.mail}<span>${P.person.email}</span></a></li>
        </ul>
      </div>
      <figure class="hero-photo">
        <picture><source srcset="/assets/img/khaled-mohebi.webp" type="image/webp"><img src="${P.person.photo}" width="640" height="640" alt="${esc(P.person.shortName)}" fetchpriority="high"></picture>
        <figcaption><span class="dot" aria-hidden="true"></span>${esc(L.hero.location)}</figcaption>
      </figure>
    </div>
  </section>

  <section id="projects" class="section" aria-labelledby="projects-title">
    <div class="wrap">
      <div class="section-head"><h2 id="projects-title">${esc(S.featured)}</h2><p>${esc(S.featuredLead)}</p></div>
      <div class="featured-grid">${featured.map((p, i) => projectCard(p, lang, i === 0)).join("")}</div>
      <p class="section-foot"><a class="btn btn--ghost" href="${routes[lang].projects}">${esc(L.cta.allProjects)} (${projects.length}) ${icon.arrow}</a></p>
    </div>
  </section>

  <section id="expertise" class="section section--alt" aria-labelledby="expertise-title">
    <div class="wrap">
      <div class="section-head"><h2 id="expertise-title">${esc(S.expertise)}</h2><p>${esc(S.expertiseLead)}</p></div>
      <div class="skills-grid">${P.skills.map((g) => `<div class="skill-group reveal"><h3>${esc(t(g.title, lang))}</h3>${list(g.items, "tags")}</div>`).join("")}</div>
    </div>
  </section>

  <section id="about" class="section" aria-labelledby="about-title">
    <div class="wrap about-grid">
      <div class="section-head section-head--side">
        <h2 id="about-title">${esc(S.about)}</h2>
        <figure class="about-photo reveal">
          <picture><source srcset="/assets/img/khaled-mohebi-koeln.webp" type="image/webp"><img src="/assets/img/khaled-mohebi-koeln.jpg" width="800" height="1000" loading="lazy" decoding="async" alt="${lang === "de" ? "Khaled Mohebi am Rheinufer in Köln, im Hintergrund der Kölner Dom" : "Khaled Mohebi on the Rhine in Cologne, with Cologne Cathedral in the background"}"></picture>
        </figure>
      </div>
      <div class="about-copy">
        ${t(P.person.about, lang).map((p) => `<p>${esc(p)}</p>`).join("")}
        <h3 class="h-small">${esc(S.languages)}</h3>
        <ul class="lang-list">${P.languages.map((l) => `<li><strong>${esc(t(l.name, lang))}</strong><span>${esc(t(l.level, lang))}</span></li>`).join("")}</ul>
      </div>
    </div>
  </section>

  <section id="experience" class="section section--alt" aria-labelledby="experience-title">
    <div class="wrap">
      <div class="section-head"><h2 id="experience-title">${esc(S.experience)}</h2></div>
      <div class="timeline-grid">
        <div><h3 class="h-small">${esc(S.work)}</h3><ol class="timeline">${P.experience.map((e) => timelineItem(e, lang)).join("")}</ol></div>
        <div><h3 class="h-small">${esc(S.education)}</h3><ol class="timeline">${P.education.map((e) => timelineItem(e, lang)).join("")}</ol>
          <h3 class="h-small">${esc(S.certifications)}</h3>${list(P.certifications.map((c) => t(c.title, lang)), "plain-list")}</div>
      </div>
    </div>
  </section>

  <section id="achievements" class="section" aria-labelledby="achievements-title">
    <div class="wrap">
      <div class="section-head"><h2 id="achievements-title">${esc(S.achievements)}</h2></div>
      <ul class="achievements">${P.achievements.map((a) => `<li class="reveal"><h3>${esc(t(a.title, lang))}</h3><p>${esc(t(a.text, lang))}</p></li>`).join("")}</ul>
    </div>
  </section>

  <section id="cv" class="section section--alt" aria-labelledby="cv-title">
    <div class="wrap">
      <div class="section-head"><h2 id="cv-title">${esc(S.cv)}</h2><p>${esc(S.cvLead)}</p></div>
      ${cvCard}
    </div>
  </section>

  <section id="contact" class="section" aria-labelledby="contact-title">
    <div class="wrap contact-grid">
      <div>
        <h2 id="contact-title">${esc(S.contact)}</h2>
        <p class="lead">${esc(S.contactLead)}</p>
        <ul class="contact-list">
          <li><a href="mailto:${P.person.email}">${icon.mail}<span>${P.person.email}</span></a></li>
          <li><a href="${P.person.links.linkedin}" rel="me noopener" target="_blank">${icon.linkedin}<span>linkedin.com/in/khaled-jawan</span></a></li>
          <li><a href="${P.person.links.github}" rel="me noopener" target="_blank">${icon.github}<span>github.com/KhaledJawan</span></a></li>
        </ul>
      </div>
      <form class="contact-form" action="https://formspree.io/f/xvgvklka" method="POST" novalidate data-msg="${esc(JSON.stringify(L.contact))}">
        <input type="text" name="_gotcha" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label>${esc(L.contact.name)}<input type="text" name="name" autocomplete="name" required></label>
        <label>${esc(L.contact.emailField)}<input type="email" name="email" autocomplete="email" required></label>
        <label>${esc(L.contact.message)}<textarea name="message" rows="5" required></textarea></label>
        <label class="check"><input type="checkbox" name="consent" value="yes" required><span>${esc(L.contact.consent)}</span></label>
        <button class="btn btn--primary" type="submit">${esc(L.contact.submit)}</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
    </div>
  </section>
</main>
${footer(lang)}`;

  return head({ lang, title: seo[lang].homeTitle, desc: seo[lang].homeDesc, path, alt, type: "profile", jsonld: [personLd(lang), websiteLd(lang)] }) + "\n" + body;
}

function projectsPage(lang) {
  const L = ui[lang];
  const path = routes[lang].projects;
  const alt = routes[other(lang)].projects;
  const order = ["live", "mvp", "development", "prototype", "concept"];
  const sorted = [...projects].sort((a, b) => (a.featured || 99) - (b.featured || 99) || order.indexOf(a.status) - order.indexOf(b.status));
  const body = `<body>
${header(lang, "projects", alt)}
<main id="main">
  <section class="page-hero"><div class="wrap">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${routes[lang].home}">${esc(L.nav.home)}</a><span aria-hidden="true">/</span><span>${esc(L.nav.projects)}</span></nav>
    <h1>${esc(L.sections.allProjects)}</h1><p class="lead">${esc(L.sections.allProjectsLead)}</p>
  </div></section>
  <section class="section section--tight"><div class="wrap">
    <div class="filters" role="group" aria-label="${lang === "de" ? "Projekte filtern" : "Filter projects"}">
      <button type="button" class="chip" aria-pressed="true" data-filter="all">${lang === "de" ? "Alle" : "All"} <span>${sorted.length}</span></button>
      ${Object.entries(GROUPS).map(([k, v]) => `<button type="button" class="chip" aria-pressed="false" data-filter="${k}">${esc(t(v, lang))} <span>${sorted.filter((p) => groupsOf(p).includes(k)).length}</span></button>`).join("")}
    </div>
    <div class="projects-grid" id="project-list">${sorted.map((p) => projectCard(p, lang)).join("")}</div>
    <div class="experiments">
      <h2 class="h-small">${lang === "de" ? "Kleinere Tools & Experimente" : "Smaller tools & experiments"}</h2>
      <ul>${experiments.map((x) => `<li><strong>${esc(x.name)}</strong> – ${esc(t(x.text, lang))}</li>`).join("")}</ul>
    </div>
  </div></section>
</main>
${footer(lang)}`;
  const ld = [
    crumbs(lang, [[L.nav.home, routes[lang].home], [L.nav.projects, path]]),
    { "@context": "https://schema.org", "@type": "CollectionPage", name: seo[lang].projectsTitle, url: SITE + path, inLanguage: lang,
      mainEntity: { "@type": "ItemList", itemListElement: sorted.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + routes[lang].project(p.slug), name: p.name })) } },
  ];
  return head({ lang, title: seo[lang].projectsTitle, desc: seo[lang].projectsDesc, path, alt, jsonld: ld }) + "\n" + body;
}

function projectPage(p, lang) {
  const L = ui[lang];
  const LP = L.project;
  const path = routes[lang].project(p.slug);
  const alt = routes[other(lang)].project(p.slug);
  const block = (title, html) => (html ? `<section class="cs-block reveal"><h2>${esc(title)}</h2>${html}</section>` : "");
  const para = (v) => (v ? `<p>${esc(t(v, lang))}</p>` : "");
  const built = t(p.features?.built, lang) || [];
  const planned = t(p.features?.planned, lang) || [];
  const others = projects.filter((x) => x.slug !== p.slug && (x.featured || x.status !== "concept")).slice(0, 3);
  const links = [
    p.url ? `<li><a class="btn btn--primary btn--sm" href="${p.url}" target="_blank" rel="noopener">${esc(L.cta.visit)} ${icon.external}</a></li>` : "",
    p.github ? `<li><a class="btn btn--ghost btn--sm" href="${p.github}" target="_blank" rel="noopener">${icon.github} ${esc(L.cta.github)}</a></li>` : "",
    !p.github && p.status !== "concept" ? `<li class="muted small">${esc(LP.privateRepo)}</li>` : "",
  ].join("");

  const features =
    built.length || planned.length
      ? `<div class="feature-cols">${built.length ? `<div><h3 class="h-small">${esc(LP.built)}</h3>${list(built, "check-list")}</div>` : ""}${
          planned.length ? `<div><h3 class="h-small">${esc(LP.planned)}</h3>${list(planned, "todo-list")}</div>` : ""
        }</div>`
      : "";

  const body = `<body>
${header(lang, "projects", alt)}
<main id="main">
  <article>
    <header class="page-hero cs-hero"><div class="wrap">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${routes[lang].home}">${esc(L.nav.home)}</a><span aria-hidden="true">/</span><a href="${routes[lang].projects}">${esc(L.nav.projects)}</a><span aria-hidden="true">/</span><span>${esc(p.name)}</span></nav>
      <div class="project-meta">${statusBadge(p, lang)}<span class="category">${esc(t(p.category, lang))}</span></div>
      <h1>${esc(p.name)} <span class="tagline">— ${esc(t(p.tagline, lang))}</span></h1>
      <p class="lead">${esc(t(p.summary, lang))}</p>
      ${p.apps?.length ? `<section class="cs-download" aria-label="${esc(LP.download)}"><h2 class="h-small">${esc(LP.download)}</h2>${storeButtons(p, lang)}</section>` : ""}
      <ul class="cs-links">${links}</ul>
    </div></header>

    <div class="wrap cs-layout">
      <aside class="cs-aside" aria-label="${esc(LP.overview)}">
        <dl>
          <dt>${esc(LP.status)}</dt><dd>${statusBadge(p, lang)}${p.statusNote ? `<p class="small">${esc(t(p.statusNote, lang))}</p>` : ""}</dd>
          <dt>${esc(LP.category)}</dt><dd>${esc(t(p.category, lang))}</dd>
          ${p.role ? `<dt>${esc(LP.role)}</dt><dd>${esc(t(p.role, lang))}</dd>` : ""}
          ${p.stack?.length ? `<dt>${esc(LP.stack)}</dt><dd>${list(p.stack, "tags")}</dd>` : ""}
        </dl>
      </aside>
      <div class="cs-main">
        ${p.status === "concept" ? `<p class="notice">${esc(LP.conceptNote)}</p>` : ""}
        <figure class="cs-shot reveal">${shot(p, lang, "(min-width: 1100px) 760px, 100vw", true)}${p.image ? `<figcaption>${p.imageKind === "diagram" ? esc(LP.diagram) : `${esc(LP.screenshots)}: ${esc(p.url ? new URL(p.url).host : p.name)}`}</figcaption>` : `<figcaption>${esc(LP.noScreenshot)}</figcaption>`}</figure>
        ${block(LP.problem, para(p.problem))}
        ${block(LP.solution, para(p.solution))}
        ${block(LP.architecture, list(t(p.architecture, lang), "bullets"))}
        ${block(LP.features, features)}
        ${block(LP.challenges, list(t(p.challenges, lang), "bullets"))}
        ${block(LP.roadmap, list(t(p.roadmap, lang), "bullets"))}
      </div>
    </div>
  </article>
  <section class="section section--alt"><div class="wrap">
    <div class="section-head"><h2>${esc(LP.more)}</h2></div>
    <div class="projects-grid">${others.map((x) => projectCard(x, lang)).join("")}</div>
    <p class="section-foot"><a class="btn btn--ghost" href="${routes[lang].projects}">${esc(L.cta.back)} ${icon.arrow}</a></p>
  </div></section>
</main>
${footer(lang)}`;

  const ld = [
    crumbs(lang, [[L.nav.home, routes[lang].home], [L.nav.projects, routes[lang].projects], [p.name, path]]),
    {
      "@context": "https://schema.org",
      "@type": p.status === "concept" ? "CreativeWork" : "SoftwareApplication",
      name: p.name,
      description: t(p.summary, lang),
      ...(p.status !== "concept" ? { applicationCategory: t(p.category, lang) } : {}),
      ...(p.url ? { url: p.url } : {}),
      ...(p.apps?.length ? { downloadUrl: p.apps.flatMap((a) => [a.appStore, a.googlePlay].filter(Boolean)) } : {}),
      ...(p.github ? { codeRepository: p.github } : {}),
      ...(p.image ? { image: SITE + p.image } : {}),
      creator: { "@id": `${SITE}/#person` },
      inLanguage: lang,
      keywords: (p.stack || []).join(", "),
    },
  ];
  const title = `${p.name} – ${t(p.tagline, lang)} | Khaled Mohebi`;
  return head({ lang, title, desc: t(p.summary, lang).slice(0, 300), path, alt, type: "article", jsonld: ld, image: p.image ? p.image.replace(/\.(webp|png)$/, "-og.jpg") : "/assets/img/og.jpg" }) + "\n" + body;
}

function redirectPage(target, lang = "de") {
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><title>Khaled Mohebi</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${SITE + target}">
<meta http-equiv="refresh" content="0; url=${target}">
<script>location.replace(${JSON.stringify(target)} + (location.hash && ${JSON.stringify(!target.includes("#"))} ? location.hash : ""));</script>
</head><body><p>${esc(ui[lang].redirect)} <a href="${target}">${SITE + target}</a></p></body></html>
`;
}

function notFoundPage() {
  const lang = "de";
  const L = ui[lang];
  return head({ lang, title: `404 – ${L.notFound.title} | Khaled Mohebi`, desc: L.notFound.text, path: "/404.html", noindex: true }).replace(
    /<link rel="canonical"[^>]+>\n/,
    "",
  ) + `
<body>
${header(lang, "", "/en/")}
<main id="main"><section class="page-hero"><div class="wrap">
  <p class="eyebrow">404</p><h1>${esc(L.notFound.title)} <span class="tagline" lang="en">/ Page not found</span></h1>
  <p class="lead">${esc(L.notFound.text)}</p>
  <div class="actions"><a class="btn btn--primary" href="/">${esc(L.notFound.home)}</a><a class="btn btn--ghost" href="/projekte/">${esc(L.nav.projects)}</a><a class="btn btn--ghost" href="/en/" lang="en">English</a></div>
</div></section></main>
${footer(lang)}`;
}

// ---------- build ----------
for (const lang of LANGS) {
  write(outPath(routes[lang].home), homePage(lang));
  write(outPath(routes[lang].projects), projectsPage(lang));
  for (const p of projects) write(outPath(routes[lang].project(p.slug)), projectPage(p, lang));
}
write("404.html", notFoundPage());

// Legacy URLs from the previous site (GitHub Pages has no server-side redirects).
const legacy = { "home.html": "/", "story.html": "/#about", "portfolio.html": "/projekte/", "service.html": "/#expertise", "contact.html": "/#contact" };
for (const [file, target] of Object.entries(legacy)) write(file, redirectPage(target));

// Sitemap & robots
const today = new Date().toISOString().slice(0, 10);
const urls = [];
const pair = (de, en, prio) => urls.push({ de, en, prio });
pair(routes.de.home, routes.en.home, "1.0");
pair(routes.de.projects, routes.en.projects, "0.8");
for (const p of projects) pair(routes.de.project(p.slug), routes.en.project(p.slug), p.featured ? "0.8" : p.status === "concept" ? "0.4" : "0.6");
const sm = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls
  .flatMap(({ de, en, prio }) =>
    [de, en].map(
      (loc) => `  <url><loc>${SITE + loc}</loc><lastmod>${today}</lastmod><priority>${prio}</priority>
    <xhtml:link rel="alternate" hreflang="de" href="${SITE + de}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE + en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE + de}"/>
  </url>`,
    ),
  )
  .join("\n")}
</urlset>
`;
write("sitemap.xml", sm);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /src/\nDisallow: /worker/\nDisallow: /jobs\n\nSitemap: ${SITE}/sitemap.xml\n`);

const CARD_ALIASES = { teksi1: ["teksi"], "open-map-afghanistan": ["oma"], wordsmap: ["words map"], "creator-page": ["creator page", "meta.nefrin.dev"], "atan-pro": ["atan"], "daily-diet": ["dailydiet"] };
// AI assistant: knowledge files + retrieval index for the Worker, card data for the browser.
const knowledge = buildKnowledge();
// Structured bilingual data for the Worker's no-LLM answer engine (worker/offline.js).
const range2 = (e, lang) => range(e, lang);
const DATA = {
  person: { name: P.person.name, email: P.person.email, links: P.person.links, title: P.person.title, location: P.person.location, intro: P.person.intro, about: P.person.about },
  projects: projects.map((p) => ({
    slug: p.slug, name: p.name, tagline: p.tagline, category: p.category, status: STATUS[p.status], statusKey: p.status, statusNote: p.statusNote || null,
    summary: p.summary, url: p.url, github: p.github, apps: p.apps || [], stack: p.stack || [], built: p.features?.built || { de: [], en: [] }, planned: p.features?.planned || { de: [], en: [] },
    page: { de: SITE + routes.de.project(p.slug), en: SITE + routes.en.project(p.slug) }, featured: p.featured || 0,
    aliases: PROJECT_ALIASES[p.slug] || [p.name.toLowerCase()],
  })),
  skills: P.skills.map((g) => ({ title: g.title, items: g.items })),
  experience: P.experience.map((e) => ({ title: e.title, org: e.org, range: { de: range2(e, "de"), en: range2(e, "en") }, summary: e.summary })),
  education: P.education.map((e) => ({ title: e.title, org: e.org, range: { de: range2(e, "de"), en: range2(e, "en") } })),
  certifications: P.certifications.map((c) => c.title),
  languages: P.languages,
  achievements: P.achievements.map((a) => ({ title: a.title })),
  cv: P.cvFiles.map((c) => ({ ...c, file: SITE + c.file })),
  pages: { projects: { de: SITE + routes.de.projects, en: SITE + routes.en.projects }, cv: { de: SITE + "/#cv", en: SITE + "/en/#cv" }, contact: { de: SITE + "/#contact", en: SITE + "/en/#contact" } },
};
write("worker/knowledge.js", `// Generated by src/build.mjs from knowledge/ and src/content. Do not edit by hand.\nexport const KNOWLEDGE = ${JSON.stringify(knowledge)};\nexport const DATA = ${JSON.stringify(DATA)};\n`);
const chatData = Object.fromEntries(
  LANGS.map((lang) => [
    lang,
    {
      projects: projects.map((p) => ({
        slug: p.slug, name: p.name, tagline: t(p.tagline, lang), status: t(STATUS[p.status], lang), statusKey: p.status,
        url: routes[lang].project(p.slug), aliases: [...(p.slug === "creator-page" ? [] : [p.name.toLowerCase()]), ...(CARD_ALIASES[p.slug] || [])],
      })),
    },
  ]),
);
write("assets/js/chat-data.js", `// Generated by src/build.mjs. Do not edit by hand.\nwindow.KHALED_CHAT_DATA = ${JSON.stringify(chatData)};\n`);
console.log(`Knowledge: ${knowledge.chunks.length} chunks, version ${knowledge.version}`);

if (!existsSync(join(ROOT, "assets/img/og.jpg"))) console.warn("! assets/img/og.jpg missing – run `npm run assets`");
console.log(`Built ${written.length} files.`);
