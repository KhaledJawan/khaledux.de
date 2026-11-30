# khaledux-ai — Cloudflare Worker for the website assistant

The chat widget (`assets/js/chat.js`) sends the conversation to this worker, which calls OpenAI.

## Knowledge base

`knowledge.js` is **generated** by `npm run build` from `src/content/`. Edit the content files, never this file.

## Deploy

```bash
npm run build                      # regenerates worker/knowledge.js
cd worker
npx wrangler secret put OPENAI_API_KEY   # once; stores the key encrypted
npx wrangler deploy
```

## Security notes

- Store `OPENAI_API_KEY` as a **secret**, not as a plain-text variable. Plain-text variables are readable by anyone with dashboard/API access.
- The worker ignores system messages from the browser and only accepts the site's origins.
- Consider adding a Cloudflare rate-limiting rule for the worker route.
