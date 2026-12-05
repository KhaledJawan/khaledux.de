// Normalisation for duplicate detection (same rules as jobx/worker/jobx_worker/normalize.py).
const FOLD = { "ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss" };
export const fold = (s) => String(s ?? "").toLowerCase().replace(/[äöüß]/g, (c) => FOLD[c]).normalize("NFKD").replace(/[̀-ͯ]/g, "");

const GENDER = /\(\s*(?:[mwfdxhi]\s*[/|,]\s*)+[mwfdxhi]\s*\)|\b(?:[mwfdx]\s*\/\s*){1,3}[mwfdx]\b|\(\s*(?:all genders?|alle geschlechter|gn\*?|w\*?m\*?d\*?)\s*\)|\b(?:all genders?|alle geschlechter)\b|\*(?:innen|in)\b|:innen\b|_innen\b/gi;
const TITLE_NOISE = /\b(?:job|stellenangebot|stelle|ref\.?\s*nr\.?\s*\S+|kennziffer\s*\S+)\b/gi;

export function normTitle(t) {
  let s = String(t ?? "").replace(GENDER, " ").replace(/\(\s*\d{5,}\s*\)/g, " ");
  s = fold(s).replace(TITLE_NOISE, " ").replace(/[^a-z0-9+#]+/g, " ");
  return s.split(/\s+/).filter(Boolean).join(" ");
}

const LEGAL = /\b(?:gmbh|mbh|ag|se|kg|kgaa|ohg|gbr|ug|e\s?v|ev|eg|inc|llc|ltd|limited|plc|corp|co|sarl|sa|bv|nv|ab|oy|as|haftungsbeschraenkt|holding|gruppe|group|deutschland|germany|und|and)\b/g;
export function normCompany(c) {
  return fold(c).replace(/[^a-z0-9]+/g, " ").replace(LEGAL, " ").split(/\s+/).filter(Boolean).join(" ");
}

export function normLocation(loc) {
  if (!loc) return "";
  const out = new Set();
  for (let p of String(loc).split(/[,;/|]| oder | und | or /)) {
    p = p.split(" - ")[0].replace(/\b\d{4,5}\b/g, " ").replace(/\(.*?\)/g, " ");
    p = fold(p).replace(/\b(?:bundesweit|deutschlandweit|germany|deutschland|homeoffice|home office|remote)\b/g, " ");
    p = p.replace(/[^a-z0-9 -]+/g, " ").split(/\s+/).filter(Boolean).join(" ");
    if (p) out.add(p);
  }
  return [...out].sort().join("|");
}

export function canonicalUrl(u) {
  const x = new URL(String(u).trim());
  const path = x.pathname.replace(/\/+$/, "") || "/";
  return `https://${x.host.toLowerCase().replace(/^m\./, "")}${path}`;
}

export async function descriptionFingerprint(text) {
  const t = fold(text).replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean).join(" ");
  if (t.length < 200) return null;
  const d = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(t));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
