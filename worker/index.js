// Cloudflare Worker: AI assistant for khaledux.de
// Deploy: see worker/README.md. The OpenAI key must be stored as a *secret*:
//   npx wrangler secret put OPENAI_API_KEY
//
// Differences to the previous worker:
// - The system prompt / knowledge base lives here (worker/knowledge.js, generated
//   from src/content by `npm run build`). System messages sent by browsers are ignored,
//   so the endpoint cannot be used as a general-purpose OpenAI proxy.
// - Input is validated and capped (history length, message length).
// - CORS is limited to the site's own origins.
import { KNOWLEDGE } from "./knowledge.js";

const ALLOWED_ORIGINS = new Set(["https://www.khaledux.de", "https://khaledux.de"]);
const OPENAI_MODEL = "gpt-4.1-mini";
// Fallback when no (valid) OpenAI key is configured: Cloudflare Workers AI (binding "AI").
const CF_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MAX_MESSAGES = 12;
const MAX_CHARS = 1200;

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

// Returns the reply, or null if OpenAI is not configured / not usable (then Workers AI is used).
async function callOpenAI(env, messages) {
  if (!env.OPENAI_API_KEY) return null;
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: OPENAI_MODEL, messages, temperature: 0.3, max_tokens: 450 }),
  });
  if (!r.ok) {
    console.error("OpenAI error", r.status, (await r.text()).slice(0, 300));
    return null;
  }
  const data = await r.json();
  return data?.choices?.[0]?.message?.content?.trim() || null;
}

async function callWorkersAI(env, messages) {
  if (!env.AI) return null;
  const out = await env.AI.run(CF_MODEL, { messages, temperature: 0.3, max_tokens: 450 });
  return (typeof out?.response === "string" ? out.response.trim() : "") || null;
}

// Drops sentences that confirm or deny non-tech employment (out of scope by design).
function sanitize(text) {
  // Split keeping the original whitespace (newlines, bullets) between sentences.
  const parts = text.split(/(?<=[.!?])(\s+)/);
  const out = [];
  for (let i = 0; i < parts.length; i += 2) {
    const x = parts[i];
    const sep = parts[i + 1] || "";
    const place = /(hotel|restaurant|gastronom|hospitality|service staff|kellner|servicekraft)/i.test(x);
    const neg = /(\bnot\b|n't|\bnicht\b|\bkein)/i.test(x);
    const job = /(work|employ|\bjob\b|arbeit|tätig|besch[äa]ftigt)/i.test(x);
    if (!(place && neg && job)) out.push(x + sep);
  }
  return out.join("").trim();
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders(origin) });
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
    if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Forbidden" }, 403, origin);

    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400, origin);
    }

    const lang = body?.lang === "en" ? "English" : "German";
    const page = typeof body?.page === "string" ? body.page.slice(0, 120) : "/";
    const history = (Array.isArray(body?.messages) ? body.messages : [])
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-MAX_MESSAGES)
      .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));

    if (!history.length || history[history.length - 1].role !== "user") {
      return json({ error: "No user message" }, 400, origin);
    }

    const messages = [
      { role: "system", content: `${KNOWLEDGE}\n\nWebsite language: ${lang}. Current page: ${page}` },
      ...history,
    ];

    try {
      const reply = (await callOpenAI(env, messages)) ?? (await callWorkersAI(env, messages));
      if (!reply) return json({ error: "No model available" }, 502, origin);
      return json({ reply: sanitize(reply) || reply }, 200, origin);
    } catch (err) {
      console.error("Worker error", String(err));
      return json({ error: "Worker error" }, 500, origin);
    }
  },
};
