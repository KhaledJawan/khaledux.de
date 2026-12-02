// Cloudflare Worker: khaledux.de AI assistant ("portfolio ambassador").
//
// Pipeline per request:
//   1. validate + rate-limit, keep only user/assistant turns (browser system prompts are ignored)
//   2. retrieval: embed the question (+ previous question + discussed projects) with bge-m3 and
//      rank knowledge chunks (cosine similarity + keyword/project boosts); chunk embeddings are
//      computed once per isolate and cached in memory, keyed by the knowledge version
//   3. build the system prompt (behaviour from prompt.js, core facts + top chunks + session memory)
//   4. generate with the first available model (OpenAI if a valid key secret exists →
//      Workers AI gpt-oss-120b → Workers AI llama-3.3-70b) and stream the answer as SSE
//   5. post-process the stream: sentence-level privacy filter, extract suggested follow-ups
//
// Protocol (v2): POST { v: 2, stream: true, lang, page, messages, memory }
//   → text/event-stream with data: {"t":"delta","text"} … {"t":"followups","items"} {"t":"done","sources"}
// Legacy: POST { messages } (without stream) → JSON { reply }.
import { KNOWLEDGE } from "./knowledge.js";
import { systemPrompt, FOLLOWUP_MARKER } from "./prompt.js";
import { answerOffline, isDirectQuestion, resolveLang } from "./offline.js";

const ALLOWED_ORIGINS = new Set(["https://www.khaledux.de", "https://khaledux.de"]);
const MODELS = [
  { id: "@cf/openai/gpt-oss-120b", extra: { reasoning_effort: "low" }, maxTokens: 1000 },
  { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", extra: {}, maxTokens: 900 },
];
const OPENAI_MODEL = "gpt-4.1-mini";
const EMBED_MODEL = "@cf/baai/bge-m3";
const MAX_MESSAGES = 10;
const MAX_USER_CHARS = 1200;
const MAX_ASSISTANT_CHARS = 1800;
const TOP_K = 5;
const CONTEXT_CHAR_BUDGET = 5500;
const RATE = { windowMs: 10 * 60 * 1000, max: 40 };

// ---------------------------------------------------------------- utilities
function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://www.khaledux.de",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}
const json = (body, status, origin) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });

const hits = new Map(); // best-effort, per isolate
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < RATE.windowMs);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > RATE.max;
}

// Removes sentences that confirm or deny non-tech employment (out of scope by design).
export function sanitize(text) {
  const parts = text.split(/(?<=[.!?。])(\s+)/);
  const out = [];
  for (let i = 0; i < parts.length; i += 2) {
    const x = parts[i];
    const sep = parts[i + 1] || "";
    const place = /(hotel|restaurant|gastronom|hospitality|service staff|kellner|servicekraft|هتل|رستوران)/i.test(x);
    const neg = /(\bnot\b|n't|\bnicht\b|\bkein|نمی|نیست)/i.test(x);
    const job = /(work|employ|\bjob\b|arbeit|tätig|besch[äa]ftigt|کار)/i.test(x);
    const aboutProduct = /(platform|plattform|project|projekt|kis|mizzz|software|app\b|پروژه|پلتفرم)/i.test(x);
    if (!(place && neg && job && !aboutProduct)) out.push(x + sep);
  }
  return out.join("");
}

// ---------------------------------------------------------------- retrieval
let embCache = null; // { version, vectors }
const norm = (v) => {
  let s = 0;
  for (const x of v) s += x * x;
  const n = Math.sqrt(s) || 1;
  return v.map((x) => x / n);
};
const dot = (a, b) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

async function chunkVectors(env) {
  if (embCache?.version === KNOWLEDGE.version) return embCache.vectors;
  const texts = KNOWLEDGE.chunks.map((c) => `${c.title}\n${c.text}`.slice(0, 2000));
  const vectors = [];
  for (let i = 0; i < texts.length; i += 50) {
    const out = await env.AI.run(EMBED_MODEL, { text: texts.slice(i, i + 50) });
    vectors.push(...out.data.map(norm));
  }
  embCache = { version: KNOWLEDGE.version, vectors };
  return vectors;
}

const tokenize = (s) => s.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}]{3,}/gu) || [];
const PROJECT_WORDS = {
  kis: ["kis", "hotel", "revenue", "pricing", "preis", "هتل"],
  mizzz: ["mizzz", "restaurant", "gastro", "timz", "orderz", "رستوران", "mcp", "wear"],
  teksi1: ["teksi", "teksi1", "taxi", "ride", "mobility", "mobilität", "تاکسی"],
  "open-map-afghanistan": ["oma", "map", "karte", "kabul", "address", "adresse", "نقشه"],
  wordsmap: ["wordsmap", "wordmap", "vocabulary", "vokabel", "language", "sprachlern"],
  iname: ["iname", "booking", "buchung", "termin", "barber", "salon"],
  "miz-ai": ["miz", "gemini"],
  "mizzz-mini": ["mini", "pos", "kasse"],
  "farsi-familie": ["familie", "community", "verein", "association"],
  "farsi-fuehrerschein": ["führerschein", "fuhrerschein", "driving", "theorie"],
  "atan-pro": ["atan", "fashion", "mode", "marketplace", "marktplatz"],
  "creator-page": ["creator", "instagram", "influencer"],
  amozgar: ["amozgar", "lesson", "lektion", "school", "schule"],
  nolinecode: ["nolinecode", "vscode", "extension", "codex"],
  pay3a: ["pay3a", "shopping"],
  paisa: ["paisa", "bank", "fintech"],
  "daily-diet": ["diet", "nutrition", "ernährung"],
  "moon-mood": ["moon", "mood"],
  jobx: ["jobx"],
  kabultehran: ["kabultehran", "food"],
  awaza: ["awaza", "wedding", "hochzeit", "event"],
};

// IDF over chunk vocabulary, so rare, specific words count more than "what", "his", "project".
let IDF = null;
function idf() {
  if (IDF) return IDF;
  const df = new Map();
  for (const c of KNOWLEDGE.chunks) for (const w of new Set(tokenize(`${c.title} ${c.text}`))) df.set(w, (df.get(w) || 0) + 1);
  const n = KNOWLEDGE.chunks.length;
  IDF = new Map([...df].map(([w, d]) => [w, Math.log((n + 1) / (d + 0.5))]));
  return IDF;
}

async function retrieve(env, query, focusProjects) {
  const q = tokenize(query);
  const qset = new Set(q);
  const mentioned = new Set(
    Object.entries(PROJECT_WORDS).filter(([, w]) => w.some((x) => qset.has(x) || query.toLowerCase().includes(x))).map(([s]) => s),
  );
  let qv = null;
  let vectors = null;
  try {
    vectors = await chunkVectors(env);
    qv = norm((await env.AI.run(EMBED_MODEL, { text: [query.slice(0, 2000)] })).data[0]);
  } catch (e) {
    console.error("embedding failed, using keyword retrieval", String(e));
  }
  const scored = KNOWLEDGE.chunks.map((c, i) => {
    let s = qv && vectors ? dot(qv, vectors[i]) : 0;
    const words = new Set(tokenize(`${c.title} ${c.text}`));
    const titleWords = new Set(tokenize(c.title));
    const weights = idf();
    let kw = 0;
    for (const w of qset) if (words.has(w)) kw += (weights.get(w) || 0) * (titleWords.has(w) ? 2 : 1);
    s += qv ? Math.min(kw, 12) * 0.004 : kw;
    const boost = qv ? 1 : 8;
    if (c.projects.some((p) => mentioned.has(p))) s += 0.12 * boost;
    else if (c.projects.some((p) => focusProjects.includes(p))) s += 0.04 * boost;
    return { c, s };
  });
  scored.sort((a, b) => b.s - a.s);
  const picked = [];
  let budget = CONTEXT_CHAR_BUDGET;
  for (const { c } of scored) {
    if (picked.length >= TOP_K) break;
    if (c.text.length > budget) continue;
    picked.push(c);
    budget -= c.text.length;
  }
  return picked;
}

// ---------------------------------------------------------------- memory
function memoryBlock(memory, history) {
  const m = memory && typeof memory === "object" ? memory : {};
  const persona = ["recruiter", "developer", "business", "collaborator", "visitor"].includes(m.persona) ? m.persona : "unknown";
  const projects = Array.isArray(m.projects) ? m.projects.filter((p) => typeof p === "string").slice(0, 9) : [];
  const interests = Array.isArray(m.interests) ? m.interests.filter((p) => typeof p === "string").map((x) => x.slice(0, 40)).slice(0, 8) : [];
  const turns = history.filter((x) => x.role === "user").length;
  const contacted = history.some((x) => x.role === "assistant" && /kd\.mohebi@gmail\.com|kontaktformular|contact form/i.test(x.content));
  return [
    `- Visitor type (inferred, may be wrong): ${persona}. Adapt depth and angle accordingly.`,
    `- Projects already discussed: ${projects.length ? projects.join(", ") : "none yet"}. Don't re-introduce them from scratch.`,
    typeof m.focus === "string" ? `- Project currently in focus: ${m.focus.slice(0, 40)} – "it", "that", "the stack" etc. refer to this project.` : "- No single project in focus.",
    interests.length ? `- Visitor interests mentioned: ${interests.join(", ")}.` : "- Visitor interests: not stated yet.",
    `- This is message number ${turns} from the visitor. The chat window already showed a welcome message introducing you, so do NOT introduce yourself again – just reply naturally.`,
    contacted ? "- Contact details were already given in this conversation: do not repeat them unless asked." : "- Contact details have not been given yet.",
  ].join("\n");
}

// ---------------------------------------------------------------- generation
// The OpenAI key may be stored under either name (the dashboard secret is called "Khaled_AI").
const openaiKey = (env) => env.OPENAI_API_KEY || env.Khaled_AI || null;

async function openStream(env, messages) {
  const errors = [];
  if (openaiKey(env)) {
    try {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${openaiKey(env)}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: OPENAI_MODEL, messages, temperature: 0.5, max_tokens: 900, stream: true }),
      });
      if (r.ok) return { stream: r.body, model: OPENAI_MODEL };
      errors.push(`openai ${r.status}`);
    } catch (e) {
      errors.push(`openai ${e}`);
    }
  }
  for (const m of MODELS) {
    try {
      const stream = await env.AI.run(m.id, { messages, max_tokens: m.maxTokens, temperature: 0.5, stream: true, ...m.extra });
      return { stream, model: m.id };
    } catch (e) {
      errors.push(`${m.id} ${e}`);
    }
  }
  throw new Error(errors.join("; "));
}

async function completeOnce(env, messages, modelIndex = 1) {
  const m = MODELS[modelIndex];
  const out = await env.AI.run(m.id, { messages, max_tokens: m.maxTokens, temperature: 0.5, ...m.extra });
  return out?.choices?.[0]?.message?.content || out?.response || "";
}

// Reads OpenAI-style SSE chunks and yields content deltas.
async function* contentDeltas(stream) {
  const reader = stream.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      try {
        const j = JSON.parse(data);
        const d = j?.choices?.[0]?.delta?.content ?? (typeof j?.response === "string" && !j?.choices ? j.response : null);
        if (d) yield d;
      } catch {}
    }
  }
}

const MARKER_RE = /<<\s*FOLLOW-?UPS?\s*>>|^\s*\**\s*FOLLOW-?UPS?\s*:?\**\s*:?/im;
function splitFollowups(text) {
  const m = text.match(MARKER_RE);
  if (!m) return { answer: text, followups: [] };
  const answer = text.slice(0, m.index).replace(/\s+$/, "");
  const rest = text.slice(m.index + m[0].length);
  const followups = rest
    .split(/\||\n/)
    .map((x) => x.replace(/^[\s\-*\d.)]+/, "").replace(/\*\*/g, "").trim())
    .filter((x) => x.length > 3 && x.length < 140)
    .slice(0, 3);
  return { answer, followups };
}

function streamAnswer(env, messages, sources, fallback, replyLangFor) {
  const enc = new TextEncoder();
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const send = (obj) => writer.write(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));

  (async () => {
    let full = "";
    let emitted = 0; // chars of `full` already processed
    let markerAt = -1;
    let model = "";
    const flush = async (final) => {
      if (markerAt >= 0 && emitted >= markerAt) return;
      const limit = markerAt >= 0 ? markerAt : full.length;
      let end = limit;
      if (!final && markerAt < 0) {
        // emit only up to the last sentence/line boundary; keep a possible partial marker back
        const window = full.slice(emitted, limit);
        const b = Math.max(window.lastIndexOf("\n"), ...[". ", "! ", "? ", ": ", "。"].map((s) => window.lastIndexOf(s)));
        if (b < 0) return;
        end = emitted + b + 1;
        const lt = full.lastIndexOf("<", limit);
        if (lt >= emitted && lt < end) end = lt;
      }
      if (end <= emitted) return;
      const seg = sanitize(full.slice(emitted, end));
      emitted = end;
      if (seg) await send({ t: "delta", text: seg });
    };
    try {
      const opened = await openStream(env, messages);
      model = opened.model;
      for await (const d of contentDeltas(opened.stream)) {
        full += d;
        if (markerAt < 0) {
          const m = full.match(MARKER_RE);
          if (m) markerAt = m.index;
        }
        await flush(false);
      }
      if (!full.trim()) {
        // reasoning model spent its budget without an answer: fall back once, non-streaming
        full = await completeOnce(env, messages, 1);
        model = MODELS[1].id;
        const m = full.match(MARKER_RE);
        markerAt = m ? m.index : -1;
      }
      await flush(true);
      const { followups } = splitFollowups(full);
      if (followups.length) await send({ t: "followups", items: followups });
      await send({ t: "done", sources, model, lang: replyLangFor });
    } catch (e) {
      console.error("generation failed", String(e));
      if (emitted === 0 && fallback) {
        await send({ t: "delta", text: fallback.text });
        await send({ t: "followups", items: fallback.followups });
        await send({ t: "done", sources, model: "none", degraded: true, lang: fallback.lang, ...(env.DEBUG === "1" ? { detail: String(e).slice(0, 300) } : {}) });
      } else {
        await send({ t: "error" });
      }
    } finally {
      await writer.close();
    }
  })();
  return readable;
}

// ---------------------------------------------------------------- personal greetings
// Optional private greetings, configured ONLY via the encrypted Cloudflare secret
// SECRET_GREETINGS (never in this public repository). Format:
// [{ "names": ["…"], "replies": { "en": "…", "de": "…", "fa": "…" } }]
// A greeting fires when a visitor says one of the names AND asks whether the assistant knows them
// (in the same message or one of their previous three messages).
const KNOW_ME = /\b(do you know (me|who i am)|you know me|know who i am|kennst du mich|weißt du,? wer ich bin|wei(ß|ss)t du wer ich bin)\b|(من|منو|مرا|من را)\s*(رو\s*)?(می[\s\u200c]*)?شناسی|میشناسیم|می[\s\u200c]*شناسیم/i;
function personalGreeting(env, userTurns) {
  if (!env.SECRET_GREETINGS) return null;
  let list;
  try { list = JSON.parse(env.SECRET_GREETINGS); } catch { return null; }
  const last = (userTurns.at(-1) || "").normalize("NFC");
  const recent = userTurns.slice(-4).join("\n");
  if (!KNOW_ME.test(recent)) return null;
  const norm = (x) => x.normalize("NFC").replace(/\u200c/g, "").toLowerCase();
  for (const g of Array.isArray(list) ? list : []) {
    if (!Array.isArray(g.names) || !g.replies) continue;
    if (g.names.some((n) => norm(last).includes(norm(n)))) {
      const lang = /[\u0600-\u06FF]/.test(last) ? "fa" : /\b(ich|bin|du|mich|hallo)\b/i.test(last) ? "de" : /\b(i|i'm|am|me|my|hi|hello)\b/i.test(last) ? "en" : "fa";
      return { text: g.replies[lang] || g.replies.en, lang };
    }
  }
  return null;
}

// ---------------------------------------------------------------- handler
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders(origin) });
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
    if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Forbidden" }, 403, origin);
    const ip = req.headers.get("CF-Connecting-IP") || "unknown";
    if (rateLimited(ip)) return json({ error: "Too many requests" }, 429, origin);

    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400, origin);
    }

    const lang = body?.lang === "en" ? "English" : "German"; // page language (overridden below by the visitor's language)
    const page = typeof body?.page === "string" ? body.page.replace(/[^\w/#.-]/g, "").slice(0, 120) : "/";
    const history = (Array.isArray(body?.messages) ? body.messages : [])
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-MAX_MESSAGES)
      .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS) }));
    if (!history.length || history[history.length - 1].role !== "user") return json({ error: "No user message" }, 400, origin);

    const userTurns = history.filter((m) => m.role === "user").map((m) => m.content);
    const pageLang = body?.lang === "de" ? "de" : "en";
    const mem = body?.memory && typeof body.memory === "object" ? body.memory : {};
    const ctx = {
      pageLang,
      preferred: ["de", "en", "fa"].includes(mem.lang) ? mem.lang : null,
      lastProject: typeof mem.focus === "string" ? mem.focus.slice(0, 40) : null,
      greeted: history.some((m) => m.role === "assistant"),
      introduced: body?.v === 2, // the chat widget already shows a welcome message with the introduction
    };
    const replyLang = resolveLang(userTurns.at(-1), ctx.preferred, pageLang);

    const greeting = personalGreeting(env, userTurns);
    if (greeting) {
      if (!body?.stream) return json({ reply: greeting.text, followups: [], sources: [], direct: true, lang: greeting.lang }, 200, origin);
      const ev = (o) => `data: ${JSON.stringify(o)}\n\n`;
      return new Response(ev({ t: "delta", text: greeting.text }) + ev({ t: "done", sources: [], model: "direct", lang: greeting.lang }), {
        headers: { ...corsHeaders(origin), "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" },
      });
    }

    // Simple factual questions (project list, contact, CV): exact answer without spending AI quota.
    if (isDirectQuestion(userTurns.at(-1))) {
      const direct = answerOffline(userTurns.at(-1), ctx);
      if (!body?.stream) return json({ reply: direct.text, followups: direct.followups, sources: [], direct: true, lang: direct.lang }, 200, origin);
      const ev = (o) => `data: ${JSON.stringify(o)}\n\n`;
      return new Response(ev({ t: "delta", text: direct.text }) + (direct.followups.length ? ev({ t: "followups", items: direct.followups }) : "") + ev({ t: "done", sources: [], model: "direct", lang: direct.lang }), {
        headers: { ...corsHeaders(origin), "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" },
      });
    }
    const focus = Array.isArray(body?.memory?.projects) ? body.memory.projects.filter((x) => typeof x === "string") : [];
    const query = [userTurns.at(-1), userTurns.at(-2) || "", focus.join(" ")].join("\n");
    const chunks = await retrieve(env, query, focus);
    const context = chunks.map((c) => `### ${c.title}\n${c.text}`).join("\n\n");

    const messages = [
      { role: "system", content: systemPrompt({ core: KNOWLEDGE.core, context, memory: memoryBlock(body?.memory, history), lang: { en: "English", de: "German", fa: "Persian (Dari/Farsi)" }[replyLang], page }) },
      ...history,
    ];
    const sources = chunks.map((c) => c.id);
    const fallback = answerOffline(userTurns.at(-1), ctx);

    if (body?.stream) {
      return new Response(streamAnswer(env, messages, sources, fallback, replyLang), {
        headers: { ...corsHeaders(origin), "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform" },
      });
    }

    // Legacy / non-streaming clients: collect the stream into one reply.
    const reader = streamAnswer(env, messages, sources, fallback, replyLang).getReader();
    const dec = new TextDecoder();
    let raw = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      raw += dec.decode(value, { stream: true });
    }
    let reply = "";
    let followups = [];
    let error = false;
    let replyLangOut = replyLang;
    for (const line of raw.split("\n")) {
      if (!line.startsWith("data: ")) continue;
      const ev = JSON.parse(line.slice(6));
      if (ev.t === "delta") reply += ev.text;
      else if (ev.t === "followups") followups = ev.items;
      else if (ev.t === "error") error = true;
      else if (ev.t === "done" && ev.lang) replyLangOut = ev.lang;
    }
    if (error && !reply) return json({ error: "Generation failed" }, 502, origin);
    return json({ reply: reply.trim(), followups, sources, lang: replyLangOut }, 200, origin);
  },
};
