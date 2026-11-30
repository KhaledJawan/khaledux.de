# khaledux-ai: Cloudflare Worker for the website assistant

Architecture and rules: see **DNA.md §9**. Knowledge: see **knowledge/README.md**.

- `index.js`: request handling, retrieval (bge-m3), model chain, SSE streaming, fallback
- `prompt.js`: behaviour and tone (no facts)
- `knowledge.js`: **generated** by `npm run build`. Do not edit
- `test/conversations.mjs`: conversation test suite

## Deploy

```bash
npm run build                 # regenerate knowledge files + worker/knowledge.js
cd worker && npx wrangler deploy
# OpenAI (preferred model when set; Workers AI is the fallback). Store it as a SECRET named OPENAI_API_KEY
# (the production secret is currently named "Khaled_AI" – both names work), never as a plain variable:
npx wrangler secret put OPENAI_API_KEY
# or: Cloudflare dashboard → Workers & Pages → khaledux-ai → Settings → Variables and Secrets → Add → Type "Secret"
```

## Test

```bash
CHAT_ENDPOINT=https://khaledux-ai.<subdomain>.workers.dev npm run test:chat
```
Each full run uses ~40 model calls (≈ 3–4k of the 10k free daily neurons). Use `--only=id1,id2` for small runs.

When deploying through the Cloudflare API instead of wrangler, include `"keep_bindings": ["secret_text"]` in the upload metadata so the OpenAI secret is not removed.
