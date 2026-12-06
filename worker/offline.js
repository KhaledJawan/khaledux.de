// Deterministic answer engine for the khaledux.de assistant ("Khaled AI").
// Used (a) for small talk, language switches and simple factual questions (project list, contact,
// CV) – exact, human and without spending AI quota – and (b) for every question when no language
// model is available. Answers are short, built from DATA (generated from src/content), in the
// visitor's language.
import { DATA } from "./knowledge.js";

// ---------------------------------------------------------------- language
const GREET = { en: /^(hi|hello|hey|yo|good (morning|afternoon|evening)|thanks|thank you|ok|okay|bye)\b/i, de: /^(hallo|moin|servus|guten (morgen|tag|abend)|danke|tschüss|ciao)\b/i };

/** Returns "fa" | "de" | "en" | null (null = can't tell from this message alone). */
export function detectLangStrict(text) {
  const t0 = text.trim();
  if (/[؀-ۿ]/.test(t0)) return "fa";
  if (/^(salam|salaam)\b/i.test(t0)) return "fa";
  if (GREET.de.test(t0)) return "de";
  if (GREET.en.test(t0)) return "en";
  if (/[äöüß]/i.test(t0)) return "de";
  const t = ` ${t0.toLowerCase()} `;
  const de = (t.match(/\b(der|die|das|und|ist|nicht|was|wie|wer|welche[nrs]?|hat|er|sein|seine[mnr]?|mit|für|über|ich|du|sie|kann|gibt|es|ein|eine|zu|auf|bitte|projekte|erfahrung|lebenslauf|kontakt)\b/g) || []).length;
  const en = (t.match(/\b(the|and|is|not|what|how|who|which|has|he|his|with|for|about|i|you|can|does|do|a|an|to|on|please|projects|experience|resume|contact|name|of|tell|me|are)\b/g) || []).length;
  if (de > en) return "de";
  if (en > de) return "en";
  return null;
}
export function resolveLang(question, preferred, pageLang) {
  const sw = languageSwitch(question);
  if (sw) return sw;
  return detectLangStrict(question) || (["de", "en", "fa"].includes(preferred) ? preferred : null) || (pageLang === "de" ? "de" : "en");
}
const C = (lang) => (lang === "de" ? "de" : "en"); // content language (Persian visitors get English content)

/** "English", "in English please", "auf Deutsch", "فارسی" … → requested language or null. */
export function languageSwitch(text) {
  const t = text.trim().toLowerCase().replace(/[.!?،]+$/g, "");
  if (t.length > 40) return null;
  if (/^((please|pls|can you|could you)?\s*(answer|reply|speak|write|talk)?\s*(in )?english( please| pls)?|en)$/.test(t)) return "en";
  if (/^((bitte|kannst du)?\s*(antworte|sprich|schreib)?\s*(auf |in )?(deutsch|german)( bitte)?|de)$/.test(t)) return "de";
  if (/^((please )?(in )?(farsi|persian|dari)( please)?|فارسی( لطفا)?|به فارسی( لطفا)?|دری)$/.test(t)) return "fa";
  return null;
}

// ---------------------------------------------------------------- intents
const SMALLTALK = [
  ["howareyou", /\b(how are you|how's it going|how are things|wie geht'?s|wie geht es dir)\b|چطوری|حالت چطوره|خوبی/i],
  ["whoareyou", /\b(who are you|what are you|are you (a )?(bot|ai|human|real)|wer bist du|was bist du|bist du ein)\b|تو کی هستی|شما کی هستید/i],
  ["praise", /\b(you'?re (so )?(helpful|great|awesome|nice)|du bist (toll|super|hilfreich)|helpful)\b|خیلی خوبی|ممنون که کمک/i],
  ["thanks", /^\s*(thanks|thank you|thx|danke|vielen dank|merci|مرسی|ممنون|تشکر)\b/i],
  ["morning", /^\s*(good morning|guten morgen|صبح بخیر)\s*[!.]*\s*$/i],
  ["bye", /^\s*(bye|goodbye|see you|tschüss|ciao|auf wiedersehen|خداحافظ)\b/i],
  ["ack", /^\s*(ok|okay|cool|nice|great|super|alles klar|gut|perfekt|perfect|wow|👍|باشه|خوب)\s*[.!]*\s*$/i],
  ["greeting", /^\s*(hi|hello|hey|yo|hallo|moin|servus|salam|salaam|good (afternoon|evening)|guten (tag|abend))\b[\s!.,👋]*$|^\s*سلام[\s!.]*$/i],
];
const INTENTS = [
  ["origin", /\b(where (is|does) (he|khaled) (come )?from|where'?s he from|woher kommt|wo kommt (er|khaled) her|herkunft|nationality)\b|اهل کجا|از کجا(ست| است)|کجایی است/i],
  ["birthday", /\b(birthday|born|age|how old|zodiac|star ?sign|sternzeichen|geburtstag|geboren|wie alt)\b|تولد|متولد|چند سال|سن(ش)?\b|برج/i],
  ["relationship", /\b(married|single|girlfriend|wife|fianc[ée]e?|engaged|relationship|partner|verheiratet|ledig|freundin|verlobt|beziehung)\b|ازدواج|مجرد|نامزد|همسر|دوست ?دختر/i],
  ["values", /\b(values?|goals?|dreams?|ambitions?|motivat\w*|drives? him|werte|ziele|träume|antrieb|motiviert)\b|ارزش|هدف|اهداف|انگیزه|آرزو/i],
  ["hobbies", /\b(hobb(y|ies|ys)|free time|freizeit|interests?|interessen|for fun|spare time)\b|سرگرمی|اوقات فراغت|علاقه/i],
  ["whatdoes", /\b(what does (he|khaled) do|what is (he|khaled) doing|was macht (er|khaled)|was arbeitet)\b|چه کار(ی)? (می ?کند|انجام می ?دهد)|کارش چیست/i],
  ["diff", /\b(different|besonders|unterscheidet|unique|special|why (should we )?hire|warum (sollten wir )?(ihn|khaled))\b|چه فرقی|متفاوت/i],
  ["stores", /\b(app ?store|play ?store|google play|download\w*|herunterladen|installier\w*)\b|اپ ?استور|پلی ?استور|دانلود/i],
  ["cv", /\b(cv|resume|résumé|lebenslauf)\b|رزومه/i],
  ["contact", /\b(contact|kontakt\w*|e-?mail|reach|erreich\w*|linkedin|get in touch|interview|meeting|termin)\b|تماس|ایمیل/i],
  ["projects", /\b(projects?|projekte?n?|portfolio|apps?|products?|produkte?|built|gebaut|entwickelt|works?)\b|پروژه|اپلیکیشن/i],
  ["ai", /\b(ai|ki|llm|agent\w*|agentic|mcp|rag|gpt|chatgpt|claude|gemini|machine learning|künstliche intelligenz|artificial intelligence)\b|هوش مصنوعی/i],
  ["skills", /\b(skills?|stack|tech\w*|kenntnis\w*|fähigkeit\w*|tools?|frameworks?|programming|programmier\w*|kotlin|python|react|features?|funktionen)\b|مهارت|تکنولوژی|برنامه نویسی/i],
  ["experience", /\b(experience|erfahrung|work(ed)? (at|for|as)|career|karriere|beruf\w*|jobs?|employ\w*|company|firma|unternehmen)\b|تجربه|سابقه/i],
  ["education", /\b(education|stud(y|ied|ium)|studier\w*|degree|universit\w*|bachelor|ausbildung|weiterbildung|certificat\w*|zertifikat\w*|icpc)\b|تحصیل|دانشگاه/i],
  ["languages", /\b(does he speak|spricht er|which languages|welche sprachen|german level|deutschkenntnisse)\b|چه زبان/i],
  ["rates", /\b(rate|price|pricing|cost|kosten|preis\w*|salary|gehalt|available|availability|verfügbar\w*|start date|freelance|hire|hiring|einstellen)\b|قیمت|حقوق/i],
  ["person", /\b(who is|wer ist|about him|über ihn|kind of person|was für ein mensch|character|charakter|personality|persönlichkeit)\b|کیست|چه کسی/i],
];
export function detectIntent(text) {
  if (languageSwitch(text)) return "langswitch";
  for (const [name, re] of SMALLTALK) if (re.test(text)) return name;
  for (const [name, re] of INTENTS) if (re.test(text)) return name;
  return null;
}
export function mentionedProjects(text) {
  const t = ` ${text.toLowerCase()} `;
  return DATA.projects.filter((p) => p.aliases.some((a) => new RegExp(`[^\\p{L}\\p{N}]${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^\\p{L}\\p{N}]`, "u").test(t)));
}

/** Answered without the language model even when it's available (exact, human, saves quota). */
export function isDirectQuestion(text) {
  const intent = detectIntent(text);
  if (["langswitch", "howareyou", "thanks", "bye", "ack", "praise", "morning", "greeting", "cv", "stores"].includes(intent)) return true;
  const t = text.toLowerCase();
  if (intent === "contact" && !/(why|warum|how does|wie)/.test(t)) return true;
  if (intent === "projects" && /(name|list|liste|all|alle|which|welche|what are|was sind|how many|wie viele|overview|übersicht|نام|لیست|کدام)/.test(t) && !mentionedProjects(text).length) return true;
  return false;
}

// ---------------------------------------------------------------- texts
const SMALL = {
  greeting: { en: "Hey! I'm Khaled's AI assistant. How can I help?", de: "Hey! Ich bin Khaleds KI-Assistent. Wie kann ich dir helfen?", fa: "سلام! من دستیار هوش مصنوعی خالد هستم. چه کمکی می‌تونم بکنم؟" },
  greetingShort: { en: "Hey! How can I help?", de: "Hey! Wie kann ich dir helfen?", fa: "سلام! چه کمکی از دستم برمیاد؟" },
  greetingAgain: { en: "Hey again! 😊 What else would you like to know?", de: "Hey nochmal! 😊 Was möchtest du noch wissen?", fa: "سلام دوباره! 😊 دیگه چی می‌خوای بدونی؟" },
  morning: { en: "Good morning! 😊", de: "Guten Morgen! 😊", fa: "صبح بخیر! 😊" },
  howareyou: { en: "Pretty good! How about you?", de: "Ganz gut! Und dir?", fa: "خوبم، ممنون! تو چطوری؟" },
  whoareyou: { en: "I'm Khaled's AI assistant – ask me anything about him, from his projects to what he's like as a person.", de: "Ich bin Khaleds KI-Assistent – frag mich alles über ihn, von seinen Projekten bis dazu, wie er so ist.", fa: "من دستیار هوش مصنوعی خالد هستم – هر سؤالی درباره‌اش داری بپرس، از پروژه‌هاش تا اینکه چه جور آدمیه." },
  thanks: { en: "You're welcome!", de: "Gern geschehen!", fa: "خواهش می‌کنم!" },
  bye: { en: "See you! Have a good one.", de: "Bis dann! Mach's gut.", fa: "خداحافظ! روز خوبی داشته باشی." },
  ack: { en: "Sounds good.", de: "Alles klar.", fa: "باشه." },
  praise: { en: "Glad I could help! 😊", de: "Freut mich, dass ich helfen konnte! 😊", fa: "خوشحالم که کمک کردم! 😊" },
  langswitch: { en: "Sure, English it is.", de: "Klar, gern auf Deutsch.", fa: "حتماً، فارسی صحبت می‌کنیم." },
  unknown: {
    en: "Hmm, I'm not sure about that one. Ask me anything about Khaled – his work, background or what he's like.",
    de: "Hmm, da bin ich mir nicht sicher. Frag mich gern alles über Khaled – seine Arbeit, seinen Werdegang oder wie er so ist.",
    fa: "مطمئن نیستم. هر چیزی درباره خالد بخوای بپرس – کارش، مسیرش یا اینکه چه جور آدمیه.",
  },
};
const NO_FOLLOWUPS = new Set(["thanks", "bye", "ack", "praise", "howareyou", "morning", "langswitch", "greeting", "greetingShort", "greetingAgain"]);

const FOLLOWUPS = {
  en: { start: ["What projects has Khaled built?", "What does he do?", "How can I contact him?"], projects: ["Tell me about KIS", "Which mobile apps has he built?", "What AI work has he done?"], project: ["What's the tech stack?", "Which other projects are there?"], more: ["Which projects has he built?", "What AI work has he done?"] },
  de: { start: ["Welche Projekte hat Khaled gebaut?", "Was macht er beruflich?", "Wie erreiche ich ihn?"], projects: ["Erzähl mir von KIS", "Welche Mobile-Apps hat er gebaut?", "Was hat er mit KI gemacht?"], project: ["Welche Technologien stecken dahinter?", "Welche anderen Projekte gibt es?"], more: ["Welche Projekte hat er gebaut?", "Was hat er mit KI gemacht?"] },
  fa: { start: ["خالد چه پروژه‌هایی ساخته است؟", "خالد چه کاری انجام می‌دهد؟", "چطور با او تماس بگیرم؟"], projects: ["What is KIS?", "Which mobile apps has he built?"], project: ["What's the tech stack?", "Which other projects are there?"], more: ["Which projects has he built?", "How can I contact him?"] },
};

// ---------------------------------------------------------------- short factual answers
const statusOrder = ["live", "mvp", "development", "prototype", "concept"];
const by = (s) => DATA.projects.find((p) => p.slug === s);

function projectsAnswer(l, q) {
  const t = q.toLowerCase();
  const filters = [
    [/mobile|android|ios|\bapps?\b|smartphone|اپ|موبایل/, (p) => p.stack.some((x) => /kotlin|flutter|android|compose/i.test(x)), { de: "Mobile-Apps", en: "mobile apps" }],
    [/\bai\b|\bki\b|llm|agent|هوش/, (p) => /\bAI\b/.test(p.category.en), { de: "KI-Projekte", en: "AI projects" }],
    [/\blive\b|launched|online|veröffentlicht|published/, (p) => p.statusKey === "live" || (p.statusKey === "mvp" && p.url), { de: "Live-Projekte", en: "live projects" }],
    [/\bweb\b|saas|website/, (p) => p.stack.some((x) => /next\.js|astro|cloudflare workers/i.test(x)), { de: "Web-/SaaS-Projekte", en: "web & SaaS projects" }],
  ];
  const f = filters.find(([re]) => re.test(t));
  if (f) {
    const sel = DATA.projects.filter(f[1]).sort((a, b) => statusOrder.indexOf(a.statusKey) - statusOrder.indexOf(b.statusKey));
    const names = sel.map((p) => `**${p.name}**`).join(", ");
    return l === "de"
      ? `Khaled hat ${sel.length} ${f[2].de} gebaut: ${names}.${/mobile/i.test(f[2].en) ? " Meist nativ mit Kotlin/Jetpack Compose oder mit Flutter." : ""} Zu welchem möchtest du mehr wissen?`
      : `Khaled has built ${sel.length} ${f[2].en}: ${names}.${/mobile/i.test(f[2].en) ? " Most are native Android in Kotlin/Jetpack Compose, the rest Flutter." : ""} Want details on one of them?`;
  }
  const others = DATA.projects.filter((p) => !p.featured && p.statusKey !== "concept").map((p) => p.name);
  return l === "de"
    ? `Khaled hat ${DATA.projects.length} Projekte gebaut. Die wichtigsten:\n\n- **KIS** – KI-gestützte Preisentscheidungen für Hotels\n- **Mizzz** – Restaurant-Plattform mit Apps und MCP-Server für KI-Assistenten\n- **Teksi1** – Mobilitätsplattform für Afghanistan\n\nAußerdem u. a. ${others.slice(0, 7).join(", ")}. Alle Projekte: ${DATA.pages.projects.de}`
    : `Khaled has built ${DATA.projects.length} projects. The main ones:\n\n- **KIS** – AI-assisted pricing decisions for hotels\n- **Mizzz** – restaurant platform with apps and an MCP server for AI assistants\n- **Teksi1** – mobility platform for Afghanistan\n\nOthers include ${others.slice(0, 7).join(", ")}. All projects: ${DATA.pages.projects.en}`;
}

function projectAnswer(p, l) {
  const first = p.summary[l].split(/(?<=[.!?])\s/)[0];
  return l === "de"
    ? `**${p.name}** – ${first} Status: ${p.status[l]}. Mehr dazu: ${p.page[l]}`
    : `**${p.name}** – ${first} Status: ${p.status[l]}. More: ${p.page[l]}`;
}
const tx = (v, l) => (v && typeof v === "object" ? v[l] : v);
function storeLines(p, l) {
  return (p.apps || []).map((a) => `- ${tx(a.name, l)}: ${[a.appStore && `[App Store](${a.appStore})`, a.googlePlay && `[Google Play](${a.googlePlay})`, a.googlePlayTest && `[Google Play – ${l === "de" ? "geschlossener Test" : "closed test"}](${a.googlePlayTest})`].filter(Boolean).join(" · ")}`);
}
function storesAnswer(l, only) {
  const ps = DATA.projects.filter((p) => p.apps?.length && (!only?.length || only.includes(p)));
  if (!ps.length) return l === "de" ? "Diese App ist noch in keinem Store veröffentlicht." : "That app isn't published in a store yet.";
  const lines = ps.flatMap((p) => storeLines(p, l)).join("\n");
  const testNote = ps.some((p) => p.apps.some((a) => a.googlePlayTest)) ? (l === "de" ? "\n\n(Die Google-Play-Links sind ein geschlossener Test – sie funktionieren, wenn du als Tester eingetragen bist.)" : "\n\n(The Google Play links are a closed test – they work if you're on the tester list.)") : "";
  return l === "de" ? `Klar, hier kannst du sie laden:\n${lines}${testNote}` : `Sure, here${ps.flatMap((p) => p.apps).length > 1 ? "'s where to get them" : "'s the download link"}:\n${lines}${testNote}`;
}
function projectDetails(p, l) {
  const built = (p.built[l] || []).slice(0, 4).join("; ");
  const st = storeLines(p, l);
  const dl = st.length ? (l === "de" ? `\n\nDownload:\n${st.join("\n")}` : `\n\nDownload:\n${st.join("\n")}`) : "";
  return (l === "de"
    ? `**${p.name}** nutzt ${p.stack.slice(0, 8).join(", ")}.${built ? ` Umgesetzt sind u. a.: ${built}.` : ""} Details: ${p.page[l]}`
    : `**${p.name}** uses ${p.stack.slice(0, 8).join(", ")}.${built ? ` Built so far: ${built}.` : ""} Details: ${p.page[l]}`) + dl;
}

const ANSWERS = {
  birthday: (l) => l === "de" ? "Er ist ein August-Kind – also Löwe, falls du an Sternzeichen glaubst." : "He's an August baby – a Leo, if you're into zodiac signs.",
  relationship: (l) => l === "de" ? "Noch nicht – er ist verlobt." : "Not yet – he's engaged.",
  origin: (l) => l === "de" ? "Er kommt ursprünglich aus Afghanistan und lebt heute in Deutschland, in Trier." : "He's originally from Afghanistan and now lives in Germany, in Trier.",
  values: (l) => l === "de"
    ? "Ihm sind Unabhängigkeit, ständiges Lernen und Produkte mit echtem Nutzen wichtig. Er will sein eigenes unabhängiges Tech-Unternehmen aufbauen und dabei eine stabile Zukunft für seine Familie schaffen, ohne die Balance zwischen Arbeit und Privatleben zu verlieren."
    : "He cares about independence, continuous learning and products that bring real value. He wants to build his own independent tech company and a stable future for his family, without losing the balance between work and personal life.",
  hobbies: (l) => l === "de"
    ? "Technik und KI, modernes Design, Unternehmertum, Autos und Gaming – und er hält sich mit Fitness in Form."
    : "Technology, AI, modern design, entrepreneurship, cars and gaming – and he stays active with fitness.",
  whatdoes: (l) => l === "de"
    ? "Khaled ist AI- & Full-Stack-Software-Engineer in Trier. Er arbeitet selbstständig an eigenen Produkten und B2B-Projekten und baut digitale Produkte mit KI – von Web-Plattformen bis zu Android-Apps. Soll ich dir ein paar Projekte zeigen?"
    : "Khaled is an AI & full-stack software engineer in Trier, Germany. He works independently on his own products and B2B projects, and builds digital products with AI – from web platforms to Android apps. Want to see a few projects?",
  diff: (l) => l === "de"
    ? "Er verbindet drei Dinge, die sonst oft getrennt sind: Softwareentwicklung, Produktdesign und KI. Dadurch baut er Produkte komplett selbst – von der Idee über die Architektur bis zur fertigen App, wie bei KIS oder Mizzz."
    : "He combines three things that are usually separate: software engineering, product design and AI. That lets him build complete products on his own – from idea to architecture to the finished app, like KIS or Mizzz.",
  cv: (l) => l === "de"
    ? `Klar! Hier ist sein Lebenslauf: ${DATA.cv.find((c) => c.lang === "de").file} (Englisch: ${DATA.cv.find((c) => c.lang === "en").file})`
    : `Sure! Here's his CV: ${DATA.cv.find((c) => c.lang === "en").file} (German version: ${DATA.cv.find((c) => c.lang === "de").file})`,
  contact: (l) => l === "de"
    ? `Am besten per E-Mail an ${DATA.person.email} oder über LinkedIn: ${DATA.person.links.linkedin}`
    : `Easiest is email: ${DATA.person.email} – or LinkedIn: ${DATA.person.links.linkedin}`,
  ai: (l) => l === "de"
    ? `Khaled baut KI in echte Produkte ein: Bei **KIS** bedient ein KI-Copilot das System über Werkzeuge mit Sicherheitsregeln und menschlicher Freigabe, und bei **Mizzz** läuft ein MCP-Server, über den ChatGPT oder Claude sicher auf Restaurantdaten zugreifen. Soll ich eins davon genauer erklären?`
    : `Khaled builds AI into real products: in **KIS** an AI copilot operates the system through tools with safety rules and human approval, and **Mizzz** has a live MCP server that lets ChatGPT or Claude access restaurant data safely. Want me to explain one of them?`,
  skills: (l) => l === "de"
    ? "Vor allem Python/FastAPI und Next.js/TypeScript im Web, Kotlin/Jetpack Compose und Flutter für Mobile, Supabase/PostgreSQL als Backend – und LLM-Integration mit Tool Calling, MCP und RAG. Dazu kommt UX/UI-Design."
    : "Mainly Python/FastAPI and Next.js/TypeScript on the web, Kotlin/Jetpack Compose and Flutter for mobile, Supabase/PostgreSQL as backend – plus LLM integration with tool calling, MCP and RAG. He's also a UX/UI designer.",
  experience: (l) => l === "de"
    ? "Khaled arbeitet seit April 2023 selbstständig an eigenen Software- und KI-Produkten sowie B2B-Projekten. Davor war er über zwei Jahre Senior Developer und Teamleiter bei Microcis, und begann seine Karriere als Android-Entwickler, bevor er mehrere Jahre als UI/UX-Designer arbeitete."
    : "Khaled has been self-employed since April 2023, building his own software and AI products and working on B2B projects. Before that he spent over two years as a senior developer and team lead at Microcis, and started his career as an Android developer before spending several years as a UI/UX designer.",
  education: (l) => l === "de"
    ? "Er hat einen B.Sc. in Informatik (Avicenna University, 2016–2020) und hat davor Architektur studiert. 2025 folgte eine UX/UI-Weiterbildung an der mdh, 2026 eine Weiterbildung in Generative & Agentic AI."
    : "He has a B.Sc. in Computer Science (Avicenna University, 2016–2020) and studied architecture before that. In 2025 he did a UX/UI course at mdh, and in 2026 a course in generative & agentic AI.",
  languages: (l) => l === "de" ? "Deutsch (C1), Englisch fließend und Dari/Persisch als Muttersprache." : "German (C1), fluent English and native Dari/Persian.",
  rates: (l) => l === "de"
    ? `Preise und Verfügbarkeit sind nicht veröffentlicht – das klärt Khaled am besten direkt (${DATA.person.email}). Er arbeitet selbstständig an eigenen Produkten und B2B-Projekten und ist offen für eine Festanstellung in Deutschland.`
    : `Rates and availability aren't published – best to ask Khaled directly (${DATA.person.email}). He works independently on his own products and B2B projects, and is open to permanent employment in Germany.`,
  person: (l) => l === "de"
    ? "Khaled ist AI- & Full-Stack-Engineer in Trier. Er ist neugierig, baut lieber, als lange zu reden, und achtet auf Details – von der Architektur bis zur Bedienung."
    : "Khaled is an AI & full-stack engineer based in Trier, Germany. He's curious, prefers building over talking, and cares about details – from architecture to user experience.",
};

/**
 * @param {string} question latest user message
 * @param {{pageLang?: string, preferred?: string, lastProject?: string}} ctx
 * @returns {{ text: string, followups: string[], intent: string, lang: string }}
 */
export function answerOffline(question, ctx = {}) {
  const lang = resolveLang(question, ctx.preferred, ctx.pageLang);
  const l = C(lang);
  const intent = detectIntent(question);
  const projects = mentionedProjects(question);
  const pre = lang === "fa" && !SMALL[intent] ? "این پاسخ فعلاً به انگلیسی است:\n\n" : "";
  let text, fk = "more";

  if (SMALL[intent]) {
    const key = intent === "greeting" ? (ctx.greeted ? "greetingAgain" : ctx.introduced ? "greetingShort" : "greeting") : intent;
    text = SMALL[key][lang];
    fk = NO_FOLLOWUPS.has(key) ? null : "start";
  }
  else if (intent === "stores") { const lp = ctx.lastProject && by(ctx.lastProject); text = storesAnswer(l, projects.length ? projects : (lp && /\b(it|its|that|this|es|sie|die app)\b/i.test(question) ? [lp] : null)); fk = "projects"; }
  else if (projects.length && intent === "skills") { text = projectDetails(projects[0], l); fk = "project"; }
  else if (projects.length === 1 && intent !== "projects") { text = projectAnswer(projects[0], l); fk = "project"; }
  else if (projects.length > 1) { text = projects.slice(0, 3).map((p) => projectAnswer(p, l)).join("\n\n"); fk = "project"; }
  else if (intent === "skills" && ctx.lastProject && by(ctx.lastProject) && /(it|its|that|this|there|dahinter|dafür|davon|dabei|stack)/i.test(question)) { text = projectDetails(by(ctx.lastProject), l); fk = "project"; }
  else if (intent === "projects") { text = projectsAnswer(l, question); fk = "projects"; }
  else if (ANSWERS[intent]) text = ANSWERS[intent](l);
  else text = SMALL.unknown[lang];

  return { text: pre + text, followups: fk ? FOLLOWUPS[lang][fk] : [], intent: intent || (projects.length ? "project" : "unknown"), lang };
}
