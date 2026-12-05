// Single-user authentication for /jobs: PBKDF2 password hash, HMAC-signed session cookie,
// login rate limiting and a separate bearer token for the crawler worker.

const enc = new TextEncoder();
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

export const COOKIE = "jobx_session";
export const SESSION_DAYS = 30;
export const PBKDF2_ITERATIONS = 100000; // the maximum Workers' WebCrypto allows
const MAX_FAILED = 5; // per IP and 15 minutes

/** Constant-time comparison of two strings. */
export function safeEqual(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

export async function hashPassword(password, iterations = PBKDF2_ITERATIONS, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return `pbkdf2$${iterations}$${toB64(salt)}$${toB64(bits)}`;
}

export async function verifyPassword(password, stored) {
  const [kind, it, salt, hash] = String(stored || "").split("$");
  if (kind !== "pbkdf2" || !it || !salt || !hash) return false;
  const again = await hashPassword(password, Number(it), fromB64(salt));
  return safeEqual(again, stored);
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

export async function createSession(env, version) {
  const payload = b64url(enc.encode(JSON.stringify({ v: version, exp: Date.now() + SESSION_DAYS * 86400000 })));
  return `${payload}.${await hmac(env.JOBX_SESSION_SECRET, payload)}`;
}

/** Returns the session payload when the cookie is valid (signature, expiry, session version). */
export async function readSession(env, request, currentVersion) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m || !env.JOBX_SESSION_SECRET) return null;
  const [payload, sig] = m[1].split(".");
  if (!payload || !sig || !safeEqual(sig, await hmac(env.JOBX_SESSION_SECRET, payload))) return null;
  let data;
  try { data = JSON.parse(new TextDecoder().decode(fromB64url(payload))); } catch { return null; }
  if (!data.exp || data.exp < Date.now()) return null;
  if (currentVersion !== undefined && data.v !== currentVersion) return null;
  return data;
}

export function sessionCookie(value, maxAge = SESSION_DAYS * 86400) {
  return `${COOKIE}=${value}; Path=/jobs; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

export function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

export async function tooManyAttempts(store, ip) {
  const since = new Date(Date.now() - 15 * 60000).toISOString();
  const rows = await store.select("auth_attempts", `select=id&ip=eq.${encodeURIComponent(ip)}&ok=eq.false&at=gte.${since}`);
  return rows.length >= MAX_FAILED;
}

/** Worker (crawler) requests carry `Authorization: Bearer <JOBX_WORKER_TOKEN>`. */
export function isWorker(env, request) {
  const h = request.headers.get("Authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  return Boolean(env.JOBX_WORKER_TOKEN && token && safeEqual(token, env.JOBX_WORKER_TOKEN));
}

/** CSRF protection for browser requests: same origin and a custom header (cannot be sent cross-site without CORS). */
export function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  const url = new URL(request.url);
  return request.headers.get("X-JobX") === "1" && (!origin || origin === url.origin);
}
