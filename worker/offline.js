// Deterministic answer engine for the khaledux.de assistant.
// Used (a) for simple factual questions (project list, contact, CV) to save AI quota and give exact
// answers, and (b) for every question when no language model is available (quota/outage).
// All answers are built from DATA (generated from src/content) in the visitor's language.
import { DATA } from "./knowledge.js";

// ---------------------------------------------------------------- language
export function detectLang(text, fallback = "en") {
  if (/[؀-ۿ]/.test(text)) return "fa";
  const t = ` ${text.toLowerCase()} `;
  const de = (t.match(/\b(der|die|das|und|ist|nicht|was|wie|wer|welche[nrs]?|hat|er|sein|seine[mnr]?|mit|für|über|ich|du|sie|kann|gibt|es|ein|eine|zu|auf|projekte|erfahrung|lebenslauf|kontakt)\b/g) || []).length;
  const en = (t.match(/\b(the|and|is|not|what|how|who|which|has|he|his|with|for|about|i|you|can|does|do|a|an|to|on|projects|experience|resume|contact|name|of|tell|me)\b/g) || []).length;
  if (de > en) return "de";
  if (en > de) return "en";
  return fallback === "de" ? "de" : "en";
}
const L = (lang) => (lang === "de" ? "de" : "en"); // content is DE/EN; Persian visitors get English content

// ---------------------------------------------------------------- intents
const INTENTS = [
  ["cv", /\b(cv|resume|résumé|lebenslauf)\b|رزومه/i],
  ["contact", /\b(contact|kontakt\w*|e-?mail|reach|erreich\w*|linkedin|get in touch|interview|meeting|termin|call)\b|تماس|ایمیل/i],
  ["projects", /\b(projects?|projekte?n?|portfolio|apps?|products?|produkte?|built|gebaut|entwickelt|made|works?)\b|پروژه|اپلیکیشن/i],
  ["ai", /\b(ai|ki|llm|agent\w*|agentic|mcp|rag|gpt|chatgpt|claude|gemini|machine learning|künstliche intelligenz|artificial intelligence)\b|هوش مصنوعی/i],
  ["skills", /\b(skills?|stack|tech\w*|kenntnis\w*|fähigkeit\w*|tools?|frameworks?|programming|programmier\w*|sprachen? programm\w*|kotlin|python|react)\b|مهارت|تکنولوژی|برنامه/i],
  ["experience", /\b(experience|erfahrung|work(ed)? (at|for|as)|career|karriere|beruf\w*|jobs?|employ\w*|nefrin|company|firma|unternehmen)\b|تجربه|سابقه|کار/i],
  ["education", /\b(education|stud(y|ied|ium)|studier\w*|degree|universit\w*|bachelor|ausbildung|weiterbildung|certificat\w*|zertifikat\w*|icpc)\b|تحصیل|دانشگاه/i],
  ["languages", /\b(speak|spricht|sprechen|languages?|sprachen?|german|deutsch|english|englisch|persian|farsi|dari)\b|زبان/i],
  ["rates", /\b(rate|price|pricing|cost|kosten|preis\w*|salary|gehalt|available|availability|verfügbar\w*|start date|freelance|hire|hiring|einstellen)\b|قیمت|حقوق/i],
  ["person", /\b(who|wer|about him|über ihn|person|mensch|character|charakter|personality|persönlichkeit|kind of person)\b|کیست|کی است|چه کسی/i],
  ["greeting", /^\s*(hi|hello|hey|hallo|moin|servus|salam|salaam|good (morning|evening))\b|^\s*سلام/i],
];
export function detectIntent(text) {
  for (const [name, re] of INTENTS) if (re.test(text)) return name;
  return null;
}
export function mentionedProjects(text) {
  const t = ` ${text.toLowerCase()} `;
  return DATA.projects.filter((p) => p.aliases.some((a) => new RegExp(`[^\\p{L}\\p{N}]${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^\\p{L}\\p{N}]`, "u").test(t)));
}

// Questions we answer deterministically even when the model is available (exact + saves quota).
export function isDirectQuestion(text) {
  const intent = detectIntent(text);
  const t = text.toLowerCase();
  if (intent === "cv") return true;
  if (intent === "contact" && !/(why|warum|how does|wie)/.test(t)) return true;
  if (intent === "projects" && /(name|list|liste|all|alle|which|welche|what are|was sind|how many|wie viele|overview|übersicht|نام|لیست|کدام)/.test(t) && !mentionedProjects(text).length) return true;
  return false;
}

// ---------------------------------------------------------------- answers
const statusOrder = ["live", "mvp", "development", "prototype", "concept"];
const bullet = (arr) => arr.map((x) => `- ${x}`).join("\n");

function projectsAnswer(l, q = "") {
  const t = q.toLowerCase();
  const filters = [
    [/mobile|android|ios|app\b|apps\b|smartphone|اپ|موبایل/, (p) => p.stack.some((x) => /kotlin|flutter|android|compose/i.test(x)), { de: "Mobile-Apps", en: "mobile apps" }],
    [/\bai\b|\bki\b|llm|agent|هوش/, (p) => /\bAI\b/.test(p.category.en), { de: "KI-Projekte", en: "AI projects" }],
    [/\blive\b|launched|online|veröffentlicht|published/, (p) => p.statusKey === "live" || (p.statusKey === "mvp" && p.url), { de: "Live-Projekte", en: "live projects" }],
    [/web|saas|website/, (p) => p.stack.some((x) => /next\.js|astro|cloudflare workers/i.test(x)), { de: "Web- und SaaS-Projekte", en: "web & SaaS projects" }],
  ];
  const f = filters.find(([re]) => re.test(t));
  if (f) {
    const sel = DATA.projects.filter(f[1]).sort((a, b) => statusOrder.indexOf(a.statusKey) - statusOrder.indexOf(b.statusKey));
    const line = (p) => `- **${p.name}** – ${p.tagline[l]} (${p.status[l]}; ${p.stack.slice(0, 3).join(", ")})`;
    return l === "de"
      ? `${sel.length} ${f[2].de} aus Khaleds Portfolio:\n\n${sel.map(line).join("\n")}\n\nDetails in den Case Studies: ${DATA.pages.projects.de}`
      : `${sel.length} ${f[2].en} from Khaled's portfolio:\n\n${sel.map(line).join("\n")}\n\nDetails in the case studies: ${DATA.pages.projects.en}`;
  }
  const ps = [...DATA.projects].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || statusOrder.indexOf(a.statusKey) - statusOrder.indexOf(b.statusKey));
  const featured = ps.filter((p) => p.featured).sort((a, b) => a.featured - b.featured);
  const rest = ps.filter((p) => !p.featured);
  const line = (p) => `- **${p.name}** – ${p.tagline[l]} (${p.status[l]})`;
  return l === "de"
    ? `Khaled hat ${ps.length} Projekte im Portfolio. Die drei wichtigsten:\n\n${featured.map(line).join("\n")}\n\nAußerdem:\n\n${rest.map(line).join("\n")}\n\nAlle Case Studies mit Architektur und Status: ${DATA.pages.projects.de}`
    : `Khaled has ${ps.length} projects in his portfolio. The three main ones:\n\n${featured.map(line).join("\n")}\n\nAlso:\n\n${rest.map(line).join("\n")}\n\nAll case studies with architecture and status: ${DATA.pages.projects.en}`;
}

function projectAnswer(p, l) {
  const built = (p.built[l] || []).slice(0, 5);
  const planned = (p.planned[l] || []).slice(0, 3);
  const parts = [`**${p.name}** – ${p.tagline[l]}. ${p.summary[l]}`];
  parts.push(l === "de" ? `**Status:** ${p.status[l]}${p.statusNote ? ` – ${p.statusNote[l]}` : ""}` : `**Status:** ${p.status[l]}${p.statusNote ? ` – ${p.statusNote[l]}` : ""}`);
  if (p.stack.length) parts.push(`**${l === "de" ? "Technologien" : "Stack"}:** ${p.stack.slice(0, 10).join(", ")}`);
  if (built.length) parts.push(`**${l === "de" ? "Umgesetzt" : "Built"}:**\n${bullet(built)}`);
  if (planned.length) parts.push(`**${l === "de" ? "Geplant" : "Planned"}:** ${planned.join("; ")}`);
  parts.push(`${l === "de" ? "Case Study" : "Case study"}: ${p.page[l]}${p.url ? ` · ${l === "de" ? "Website" : "Website"}: ${p.url}` : ""}`);
  return parts.join("\n\n");
}

function skillsAnswer(l) {
  const lines = DATA.skills.map((g) => `- **${g.title[l]}:** ${g.items.join(", ")}`).join("\n");
  return l === "de"
    ? `Khaled arbeitet über den ganzen Produkt-Stack – vom Datenmodell bis zur KI-Schicht:\n\n${lines}\n\nAm stärksten sichtbar in seinen Projekten: Python/FastAPI und Next.js/TypeScript im Web, Kotlin/Jetpack Compose und Flutter mobil, Supabase/PostgreSQL als Backend und LLM-Integration mit Tool Calling und MCP.`
    : `Khaled works across the whole product stack – from the data model to the AI layer:\n\n${lines}\n\nMost visible in his projects: Python/FastAPI and Next.js/TypeScript on the web, Kotlin/Jetpack Compose and Flutter on mobile, Supabase/PostgreSQL as backend, and LLM integration with tool calling and MCP.`;
}

function aiAnswer(l) {
  const by = (s) => DATA.projects.find((p) => p.slug === s);
  const kis = by("kis"), mizzz = by("mizzz"), miz = by("miz-ai"), nlc = by("nolinecode"), oma = by("open-map-afghanistan");
  return l === "de"
    ? `Khaled baut KI in echte Software ein, nicht nur als Chat:\n\n- **KIS** – ein KI-Copilot, der das Produkt über ein Tool-Registry mit strikten Schemas bedient; ein Grounding-Validator verhindert erfundene Zahlen, und Preisänderungen brauchen menschliche Freigabe. ${kis.page.de}\n- **Mizzz MCP-Server** – live unter mcp.mizzz.net: ChatGPT oder Claude lesen Speisekarte, Bestand, Umsätze und Teamzeiten eines Restaurants mit den Rechten des Inhabers (eigener OAuth-2.1-Server). ${mizzz.page.de}\n- **Miz AI** – ein Gemini-Tool-Calling-Assistent, der Speisekarten-Fotos analysiert (${miz.status.de}). ${miz.page.de}\n- **NoLineCode** – VS-Code-Erweiterung, die einen Coding-Agenten steuert (${nlc.status.de}). ${nlc.page.de}\n- **OMA** – KI-Vorschläge mit strukturierten JSON-Ausgaben, Budget und Cache. ${oma.page.de}\n\nDazu kommt 2026 eine Weiterbildung in Generative & Agentic AI (ERA).`
    : `Khaled builds AI into real software, not just chat:\n\n- **KIS** – an AI copilot that operates the product through a tool registry with strict schemas; a grounding validator blocks invented numbers, and price changes need human approval. ${kis.page.en}\n- **Mizzz MCP server** – live at mcp.mizzz.net: ChatGPT or Claude can read a restaurant's menus, stock, sales and staff hours with the owner's permissions (its own OAuth 2.1 server). ${mizzz.page.en}\n- **Miz AI** – a Gemini tool-calling assistant that analyses menu photos (${miz.status.en}). ${miz.page.en}\n- **NoLineCode** – a VS Code extension that drives a coding agent (${nlc.status.en}). ${nlc.page.en}\n- **OMA** – AI suggestions with structured JSON output, a budget and caching. ${oma.page.en}\n\nPlus a 2026 continuing education in generative & agentic AI (ERA).`;
}

function experienceAnswer(l) {
  const lines = DATA.experience.map((e) => `- **${e.title[l]}**, ${e.org[l]} (${e.range[l]})`).join("\n");
  return l === "de"
    ? `${lines}\n\nAktuell arbeitet Khaled selbstständig (B2B) mit seinem Unternehmen Nefrin (${DATA.person.links.website ? "https://nefrin.dev" : ""}) und hat seit 2022 über 15 eigene Produkte gebaut. Davor war er mehrere Jahre UI/UX-Designer, zuletzt als Team Lead.`
    : `${lines}\n\nToday Khaled is self-employed (B2B) with his company Nefrin (https://nefrin.dev) and has built more than 15 products of his own since 2022. Before that he spent several years as a UI/UX designer, most recently as team lead.`;
}

function educationAnswer(l) {
  const lines = DATA.education.map((e) => `- **${e.title[l]}** – ${e.org[l]} (${e.range[l]})`).join("\n");
  const certs = DATA.certifications.map((c) => c[l]).join(", ");
  return l === "de"
    ? `${lines}\n\nZertifikat: ${certs}. Vor der Informatik hat Khaled Architektur studiert. Er hat den nationalen ICPC-Programmierwettbewerb in Afghanistan gewonnen und 2021 ein Team bei den ICPC World Finals in Moskau gecoacht.`
    : `${lines}\n\nCertification: ${certs}. Before computer science, Khaled studied architecture. He won the national ICPC programming contest in Afghanistan and coached a team at the ICPC World Finals in Moscow in 2021.`;
}

function languagesAnswer(l) {
  const ls = DATA.languages.map((x) => `${x.name[l]} (${x.level[l]})`).join(", ");
  return l === "de" ? `Khaled spricht ${ls}. Er lebt in Trier und arbeitet problemlos in deutschsprachigen Teams.` : `Khaled speaks ${ls}. He lives in Trier, Germany, and works comfortably in German-speaking teams.`;
}

function contactAnswer(l) {
  const p = DATA.person;
  return l === "de"
    ? `So erreichst du Khaled:\n\n- E-Mail: ${p.email}\n- LinkedIn: ${p.links.linkedin}\n- GitHub: ${p.links.github}\n- Kontaktformular: ${DATA.pages.contact.de}\n\nEr lebt in Trier und arbeitet selbstständig (B2B) mit seinem Unternehmen Nefrin.`
    : `Here's how to reach Khaled:\n\n- Email: ${p.email}\n- LinkedIn: ${p.links.linkedin}\n- GitHub: ${p.links.github}\n- Contact form: ${DATA.pages.contact.en}\n\nHe's based in Trier, Germany, and works self-employed (B2B) through his company Nefrin.`;
}

function cvAnswer(l) {
  const de = DATA.cv.map((c) => `- ${c.label.de}: ${c.file}`).join("\n");
  const en = DATA.cv.map((c) => `- ${c.label.en}: ${c.file}`).join("\n");
  return l === "de"
    ? `Es gibt zwei Lebenslauf-Versionen (je max. 2 Seiten, ATS-freundlich), jeweils auf Deutsch und Englisch:\n\n${de}`
    : `There are two CV versions (max. 2 pages each, ATS-friendly), each in English and German:\n\n${en}`;
}

function ratesAnswer(l) {
  return l === "de"
    ? `Stundensätze, Verfügbarkeit und Starttermin sind nicht veröffentlicht – das klärt Khaled direkt (${DATA.person.email}). Was ich sagen kann: Er arbeitet selbstständig (B2B) mit seinem Unternehmen Nefrin und ist offen für Projekte und Zusammenarbeit als AI- oder Full-Stack-Engineer sowie für passende Rollen in Deutschland.`
    : `Rates, availability and start dates aren't published – Khaled agrees those directly (${DATA.person.email}). What I can tell you: he works self-employed (B2B) through his company Nefrin and is open to projects and collaboration as an AI or full-stack engineer, as well as suitable roles in Germany.`;
}

function personAnswer(l) {
  return l === "de"
    ? `Khaled ist AI & Full-Stack Software Engineer in Trier: Er baut intelligente digitale Produkte und verbindet dabei KI, Full-Stack-Entwicklung, Mobile und menschzentriertes Design.\n\nEr hat erst Architektur, dann Informatik studiert (B.Sc., Avicenna University), war mehrere Jahre UI/UX-Designer und baut seit 2022 eigene Produkte – heute mit seinem Unternehmen Nefrin in Trier. Aus seinen Projekten sieht man vor allem Neugier und Macher-Mentalität: Er erkennt reale Probleme (Taxipreise in Kabul, Straßen ohne Namen, Hotels, die Preise von Hand prüfen) und baut dafür funktionierende Lösungen – mit viel Liebe zum Detail bei UX und Technik.`
    : `Khaled is an AI & full-stack software engineer in Trier, Germany: he builds intelligent digital products by combining AI, full-stack engineering, mobile development and human-centred design.\n\nHe first studied architecture, then computer science (B.Sc., Avicenna University), worked several years as a UI/UX designer and has been building his own products since 2022 – today with his company Nefrin in Trier. His projects show curiosity and a builder mindset: he spots real problems (taxi fares in Kabul, streets without names, hotels checking prices by hand) and builds working solutions for them – with real care for UX and technical detail.`;
}

function greetingAnswer(l) {
  return l === "de"
    ? "Hallo! Ich bin Khaleds KI-Assistent. Frag mich zu seinen Projekten, seiner KI- und Full-Stack-Erfahrung, seinem Werdegang oder wie du ihn erreichst."
    : "Hi! I'm Khaled's AI assistant. Ask me about his projects, his AI and full-stack experience, his background, or how to reach him.";
}

const FOLLOWUPS = {
  de: { projects: ["Was ist KIS?", "Was macht der Mizzz MCP-Server?", "Welche Mobile-Apps hat er gebaut?"], project: ["Welche anderen Projekte gibt es?", "Welche KI-Erfahrung hat Khaled?", "Wie erreiche ich Khaled?"], default: ["Welche Projekte hat Khaled gebaut?", "Welche KI-Erfahrung hat er?", "Was für ein Mensch ist er?"] },
  en: { projects: ["What is KIS?", "What does the Mizzz MCP server do?", "Which mobile apps has he built?"], project: ["What other projects are there?", "What AI experience does Khaled have?", "How can I contact Khaled?"], default: ["Which projects has Khaled built?", "What AI experience does he have?", "What kind of person is he?"] },
};

const FA_LEAD = "این پاسخ فعلاً به انگلیسی است:\n\n";

/**
 * @returns {{ text: string, followups: string[], intent: string }}
 */
export function answerOffline(question, pageLang = "en", chunks = []) {
  const lang = detectLang(question, pageLang);
  const l = L(lang);
  const lead = lang === "fa" ? FA_LEAD : "";
  const projects = mentionedProjects(question);
  const intent = detectIntent(question);
  let text, fk = "default";

  if (projects.length === 1 && intent !== "projects") { text = projectAnswer(projects[0], l); fk = "project"; }
  else if (projects.length > 1) { text = projects.slice(0, 3).map((p) => projectAnswer(p, l)).join("\n\n---\n\n"); fk = "project"; }
  else if (intent === "projects") { text = projectsAnswer(l, question); fk = "projects"; }
  else if (intent === "cv") text = cvAnswer(l);
  else if (intent === "contact") text = contactAnswer(l);
  else if (intent === "ai") text = aiAnswer(l);
  else if (intent === "skills") text = skillsAnswer(l);
  else if (intent === "experience") text = experienceAnswer(l);
  else if (intent === "education") text = educationAnswer(l);
  else if (intent === "languages") text = languagesAnswer(l);
  else if (intent === "rates") text = ratesAnswer(l);
  else if (intent === "person") text = personAnswer(l);
  else if (intent === "greeting") text = greetingAnswer(l);
  else {
    // Unknown topic: best retrieved project if any, otherwise a short honest menu.
    const p = null;
    text = p
      ? projectAnswer(p, l)
      : l === "de"
        ? "Dazu habe ich gerade keine genaue Antwort. Ich kann dir aber genau sagen, welche Projekte Khaled gebaut hat, welche Technologien er nutzt, welche KI-Erfahrung er hat, wie sein Werdegang aussieht oder wie du ihn erreichst."
        : "I don't have a precise answer to that right now. But I can tell you exactly which projects Khaled has built, which technologies he uses, what AI experience he has, what his background looks like, or how to reach him.";
    fk = p ? "project" : "default";
  }
  return { text: lead + text, followups: FOLLOWUPS[l][fk], intent: intent || (projects.length ? "project" : "unknown") };
}
