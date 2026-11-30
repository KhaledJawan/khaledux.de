# khaledux.de

Portfolio and CV of **Ab. Khaled Mohebi**, AI & Full-Stack Software Engineer, Trier, Germany.
Live at https://www.khaledux.de (served by the Cloudflare Worker `khaledux-site`).

- **DNA.md**: identity, architecture, design and content rules (start here)
- **CONTENT_REVIEW.md**: facts awaiting confirmation

## Structure

```
src/content/     single content source (profile, projects) – DE + EN
src/i18n.mjs     UI strings, routes, SEO titles
src/build.mjs    static site generator (no dependencies)
src/cv.mjs       CV PDFs + social images (Playwright)
src/check.mjs    validation (links, SEO, parity, integrity)
assets/          css, js, images, generated CVs
worker/          Cloudflare Worker for the AI assistant
index.html, en/, projekte/, en/projects/, sitemap.xml …   generated output (committed)
```

## Commands

```bash
npm run build     # regenerate pages, sitemap, chat knowledge
npm run assets    # regenerate CV PDFs + OG images (requires Playwright/Chromium)
npm test          # lint + build + checks
npm run serve     # local preview on http://localhost:8080
npm run deploy    # build + publish the website to Cloudflare (needs CLOUDFLARE_API_TOKEN)
```

Edit content in `src/content/*.mjs`, run `npm run build` (and `npm run assets` if CVs are affected), commit, then `npm run deploy` to publish. Pushing to GitHub alone no longer publishes the site.

## AI assistant

See `worker/README.md`. The knowledge base is generated from `src/content`, so the assistant always matches the website.
