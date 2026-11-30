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

const ALLOWED_ORIGINS = new Set(["https://www.khaledux.de", "https://khaledux.de"]);
const MODELS = [
  { id: "@cf/openai/gpt-oss-120b", extra: { reasoning_effort: "low" }, maxTokens: 1400 },
  { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", extra: {}, maxTokens: 900 },
];
const OPENAI_MODEL = "gpt-4.1-mini";
const EMBED_MODEL = "@cf/baai/bge-m3";
const MAX_MESSAGES = 16;
const MAX_USER_CHARS = 1200;
const MAX_ASSISTANT_CHARS = 1800;
const TOP_K = 7;
const CONTEXT_CHAR_BUDGET = 7500;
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
  const contacted = history.some((x) => x.role === "assistant" && /hey@khaledux\.de|kontaktformular|contact form/i.test(x.content));
  return [
    `- Visitor type (inferred, may be wrong): ${persona}. Adapt depth and angle accordingly.`,
    `- Projects already discussed: ${projects.length ? projects.join(", ") : "none yet"}. Don't re-introduce them from scratch.`,
    interests.length ? `- Visitor interests mentioned: ${interests.join(", ")}.` : "- Visitor interests: not stated yet.",
    `- This is question number ${turns} in this conversation.${turns > 1 ? " Do not introduce yourself again." : ""}`,
    contacted ? "- Contact details were already given in this conversation: do not repeat them unless asked." : "- Contact details have not been given yet.",
  ].join("\n");
}

// ---------------------------------------------------------------- generation
async function openStream(env, messages) {
  const errors = [];
  if (env.OPENAI_API_KEY) {
    try {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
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

// Answer without an LLM (quota exhausted / outage): show the best-matching knowledge passages.
const FALLBACK_TEXT = {
  German: ["Mein KI-Modell ist gerade nicht erreichbar (z. B. Tageslimit erreicht). Hier ist, was ich in Khaleds Wissensbasis dazu gefunden habe:", "Weitere Details findest du in den Case Studies unter https://www.khaledux.de/projekte/"],
  English: ["My AI model isn't available right now (for example, the daily limit was reached). Here's what I found in Khaled's knowledge base:", "You'll find more detail in the case studies at https://www.khaledux.de/en/projects/"],
  Persian: ["مدل هوش مصنوعی من در حال حاضر در دسترس نیست. این‌ها مرتبط‌ترین اطلاعاتی است که در پایگاه دانش خالد پیدا کردم:", "جزئیات بیشتر: https://www.khaledux.de/en/projects/"],
};
function fallbackAnswer(chunks, lang) {
  const [intro, outro] = FALLBACK_TEXT[lang] || FALLBACK_TEXT.English;
  // FAQ entries contain answer directions for the model; drop imperative sentences before showing them.
  const clean = (c) =>
    c.source.startsWith("faq") ? c.text.split(/(?<=[.!?])\s+/).filter((x) => !/^(Don't|Do not|Offer|Explain|Relate|Mention|Politely|Then|Depends)\b/.test(x)).join(" ") : c.text;
  const picked = chunks.slice(0, 2);
  const body = picked
    .map((c) => {
      const t = clean(c);
      return `**${c.title.split(" › ").pop()}**\n${t.length > 700 ? t.slice(0, 700).replace(/\s+\S*$/, "") + " …" : t}`;
    })
    .join("\n\n");
  return `${intro}\n\n${body}\n\n${outro}`;
}

function streamAnswer(env, messages, sources, fallback) {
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
      await send({ t: "done", sources, model });
    } catch (e) {
      console.error("generation failed", String(e));
      if (emitted === 0 && fallback) {
        await send({ t: "delta", text: fallback });
        await send({ t: "done", sources, model: "none", degraded: true, ...(env.DEBUG === "1" ? { detail: String(e).slice(0, 300) } : {}) });
      } else {
        await send({ t: "error" });
      }
    } finally {
      await writer.close();
    }
  })();
  return readable;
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

    const lang = body?.lang === "en" ? "English" : body?.lang === "fa" ? "Persian" : "German";
    const page = typeof body?.page === "string" ? body.page.replace(/[^\w/#.-]/g, "").slice(0, 120) : "/";
    const history = (Array.isArray(body?.messages) ? body.messages : [])
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-MAX_MESSAGES)
      .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS) }));
    if (!history.length || history[history.length - 1].role !== "user") return json({ error: "No user message" }, 400, origin);

    const userTurns = history.filter((m) => m.role === "user").map((m) => m.content);
    const focus = Array.isArray(body?.memory?.projects) ? body.memory.projects.filter((x) => typeof x === "string") : [];
    const query = [userTurns.at(-1), userTurns.at(-2) || "", focus.join(" ")].join("\n");
    const chunks = await retrieve(env, query, focus);
    const context = chunks.map((c) => `### ${c.title}\n${c.text}`).join("\n\n");

    const messages = [
      { role: "system", content: systemPrompt({ core: KNOWLEDGE.core, context, memory: memoryBlock(body?.memory, history), lang, page }) },
      ...history,
    ];
    const sources = chunks.map((c) => c.id);
    const fallback = fallbackAnswer(chunks, lang);

    if (body?.stream) {
      return new Response(streamAnswer(env, messages, sources, fallback), {
        headers: { ...corsHeaders(origin), "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform" },
      });
    }

    // Legacy / non-streaming clients: collect the stream into one reply.
    const reader = streamAnswer(env, messages, sources, fallback).getReader();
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
    for (const line of raw.split("\n")) {
      if (!line.startsWith("data: ")) continue;
      const ev = JSON.parse(line.slice(6));
      if (ev.t === "delta") reply += ev.text;
      else if (ev.t === "followups") followups = ev.items;
      else if (ev.t === "error") error = true;
    }
    if (error && !reply) return json({ error: "Generation failed" }, 502, origin);
    return json({ reply: reply.trim(), followups, sources }, 200, origin);
  },
};
