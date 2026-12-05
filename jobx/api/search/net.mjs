// Polite fetching from the Worker: robots.txt compliance (RFC 9309 matching), identifying user agent,
// timeouts, and detection of CAPTCHAs / bot challenges / login walls / rate limits (reported, never bypassed).
export const USER_AGENT = "Mozilla/5.0 (compatible; JobX/1.0; private job search; +https://www.khaledux.de)";

export class Blocked extends Error {
  constructor(platform, kind, message) { super(message); this.platform = platform; this.kind = kind; }
}

const MARKERS = [
  [/captcha|g-recaptcha|hcaptcha|px-captcha|perimeterx|datadome|geo\.captcha-delivery/i, "captcha"],
  [/cf-chl|challenge-platform|just a moment\.\.\.|checking your browser|cf_chl_opt/i, "bot challenge"],
  [/<title>\s*(?:authenticating|security check|access denied|attention required|verify you are human)/i, "bot challenge"],
  [/\/authwall|\/checkpoint\/|uas\/login|please (?:log ?in|sign ?in) to continue/i, "login required"],
];

export function detectBlock(status, url, text) {
  if (status === 429) return ["rate limited", "HTTP 429 Too Many Requests"];
  const head = text.slice(0, 20000);
  for (const [rx, kind] of MARKERS) {
    if (rx.test(url) || ((status === 401 || status === 403 || status === 503 || text.length < 30000) && rx.test(head))) return [kind, `HTTP ${status}: ${kind} detected`];
  }
  if (status === 401 || status === 403) return ["access denied", `HTTP ${status}: access denied`];
  return null;
}

export function parseRobots(text, agent = "jobx") {
  const groups = new Map();
  let current = [], inRules = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.split("#")[0].trim();
    const i = line.indexOf(":");
    if (i < 0) continue;
    const key = line.slice(0, i).trim().toLowerCase(), val = line.slice(i + 1).trim();
    if (key === "user-agent") {
      if (inRules) { current = []; inRules = false; }
      current.push(val.toLowerCase());
      for (const a of current) if (!groups.has(a)) groups.set(a, []);
    } else if (key === "allow" || key === "disallow") {
      inRules = true;
      for (const a of current) groups.get(a).push([key === "allow", val]);
    }
  }
  const own = [...groups.keys()].find((a) => a !== "*" && agent.includes(a));
  const rules = (own ? groups.get(own) : groups.get("*") || []).filter(([, p]) => p).map(([allow, p]) => {
    let rx = p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    if (rx.endsWith("\\$")) rx = rx.slice(0, -2) + "$";
    return [allow, new RegExp("^" + rx), p.length];
  });
  return {
    allowed(url) {
      const u = new URL(url);
      const path = u.pathname + u.search;
      let best = null;
      for (const [allow, rx, len] of rules) if (rx.test(path) && (!best || len > best[1] || (len === best[1] && allow))) best = [allow, len];
      return best ? best[0] : true;
    },
  };
}

const robotsCache = new Map(); // per Worker isolate, 6 hours

async function robotsFor(origin) {
  const c = robotsCache.get(origin);
  if (c && c.at > Date.now() - 6 * 3600000) return c.rules;
  let rules = null;
  try {
    const r = await fetch(origin + "/robots.txt", { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(8000) });
    if (r.ok) rules = parseRobots(await r.text());
  } catch { /* unreachable robots.txt: no rules */ }
  robotsCache.set(origin, { at: Date.now(), rules });
  return rules;
}

export async function politeFetch(platform, url, { timeout = 15000, headers = {} } = {}) {
  const u = new URL(url);
  const rules = await robotsFor(u.origin);
  if (rules && !rules.allowed(url)) throw new Blocked(platform, "not permitted", `robots.txt of ${u.host} does not allow ${u.pathname}${u.search}`);
  const get = () => fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8", "Accept-Language": "de-DE,de;q=0.9,en;q=0.7", ...headers },
    redirect: "follow", signal: AbortSignal.timeout(timeout),
  });
  let r = await get();
  // at most two retries (after 1 s and 2 s) for temporary server errors (e.g. HTTP 520/502/503); never on 403/429
  for (let n = 1; r.status >= 500 && n <= 2; n++) { await r.body?.cancel(); await new Promise((ok) => setTimeout(ok, 1000 * n)); r = await get(); }
  if (r.status >= 500) throw new Error(`${u.host} answered HTTP ${r.status} (temporary server error, try again)`);
  const text = await r.text();
  const block = detectBlock(r.status, r.url || url, text);
  if (block) throw new Blocked(platform, block[0], `${block[1]} (${u.host})`);
  return { status: r.status, url: r.url || url, text };
}
