# DNA — khaledux.de

Central source of truth for the portfolio of **Ab. Khaled Mohebi**. Read this before changing content, design or code.

---

## 1. Professional identity

| | |
|---|---|
| Name | Ab. Khaled Mohebi (Abdul Khaled Mohebi; online handle *KhaledJawan*) |
| Title | **AI & Full-Stack Software Engineer** |
| Headline | *From ideas to intelligent products.* / *Von der Idee zum intelligenten Produkt.* |
| Location | Trier, Germany |
| Target roles | AI Software Engineer · Agentic AI Engineer · Full-Stack Software Engineer · Forward Deployed Engineer · Product Engineer · Mobile Software Engineer |
| Current status | Self-employed (B2B) through his own company **Nefrin** |
| Target market | Germany: B2B clients, tech companies and AI-focused startups |
| Positioning | A multidisciplinary engineer who designs, builds and ships complete intelligent products, combining software engineering, AI and human-centered design. **Not** positioned as a UX/UI designer; design is a strength, not the headline. |
| Contact | hey@khaledux.de · linkedin.com/in/khaled-jawan · github.com/KhaledJawan |
| Languages | German C1 · English fluent · Dari/Persian native |

## 2. Content source & data flow

```
src/content/profile.mjs   person, skills, experience, education, achievements, CV files
src/content/projects.mjs  projects + case studies (status, features built vs planned)
src/i18n.mjs              UI strings, routes, SEO titles (DE + EN)
        │
        ├── src/build.mjs      → HTML pages (DE + EN), sitemap.xml, robots.txt, legacy redirects
        ├── src/knowledge.mjs  → assets/js/chat-knowledge.js + worker/knowledge.js (AI assistant)
        └── src/cv.mjs         → assets/cv/*.pdf (4 CVs), OG images, KIS diagram, apple-touch-icon
```

**Rule:** never edit generated HTML, `chat-knowledge.js` or `worker/knowledge.js` by hand. Edit `src/content/*` and rebuild.

## 3. Architecture

- **Static site** on GitHub Pages (`CNAME` → www.khaledux.de). No runtime framework, no client-side rendering of content. That's good for SEO, performance and longevity.
- **Generator:** plain Node.js (ESM, zero dependencies) in `src/build.mjs`.
- **CV/asset generation:** Playwright + Chromium (dev only, not a site dependency).
- **Styles:** one stylesheet `assets/css/site.css` with design tokens (CSS custom properties) for light/dark.
- **JS:** `assets/js/site.js` (theme, nav, reveal, contact form) and `assets/js/chat.js` (assistant). Both are progressive enhancements; the site works without JS.
- **Contact form:** Formspree (`xvgvklka`), AJAX with fallback to a normal POST.
- **AI assistant:** `worker/`, a Cloudflare Worker `khaledux-ai`. It uses a server-side knowledge base and ignores system prompts sent by the browser. It uses OpenAI when a valid `OPENAI_API_KEY` secret is set, and otherwise Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`). CORS is limited to khaledux.de.

### URL structure

| DE (default) | EN |
|---|---|
| `/` | `/en/` |
| `/projekte/` | `/en/projects/` |
| `/projekte/<slug>/` | `/en/projects/<slug>/` |

Legacy URLs (`home.html`, `story.html`, `portfolio.html`, `service.html`, `contact.html`) are kept as `noindex` redirect stubs (meta refresh + JS + canonical). GitHub Pages has no server-side redirects.

Homepage sections (anchors): `#projects`, `#expertise`, `#about`, `#experience`, `#achievements`, `#cv`, `#contact`.

## 4. Projects

| Slug | Project | Status | Featured |
|---|---|---|---|
| `kis` | KIS: AI Hotel Revenue Intelligence | MVP (live demo/pilot) | 1 |
| `mizzz` | Mizzz: Restaurant Management Platform | MVP | 2 |
| `teksi1` | Teksi1: Mobility Platform | MVP | 3 |
| `open-map-afghanistan` | Open Map Afghanistan | MVP (live test) | – |
| `wordsmap` | WordsMap | Live (per repo; confirm) | – |
| `iname` | iName: Business Identity & Booking | Live | – |
| `jobx` | JobX | Concept | – |
| `kabultehran` | KabulTehran | Concept | – |
| `awaza` | Awaza | Concept | – |

Status labels: **Live · MVP · In Development · Prototype · Concept**. These are determined from evidence (live site and code), and the evidence is noted in `CONTENT_REVIEW.md`.

Private repositories are **never** linked or named. Only `words-map` is public.

## 5. Content integrity rules

1. Never invent experience, dates, certifications, customer/revenue numbers, performance improvements, testimonials or capabilities.
2. `features.built` contains only functionality verified in code or on the live product. Everything else goes into `features.planned` / `roadmap`.
3. Concept projects have no "built" features and no live URL (`npm run check` enforces this).
4. Anything unverified gets `review: true` in content and an entry in `CONTENT_REVIEW.md`.
5. Testimonials stay hidden (`verified: false`) until Khaled confirms them.
6. No skill percentages or self-rated levels.
7. Only software development, computer science and UX/UI experience appears on the site, in the CVs and in the chat. No service, hospitality or restaurant jobs.
8. Menux was renamed to Mizzz. Always use "Mizzz"; Menux no longer exists.
9. No salary expectations, date of birth, phone number or other unnecessary personal data on the site or in the CVs.

## 6. Design principles

- Minimal, professional, engineering-credible. Strong typography (system sans + monospace labels), generous whitespace, clear hierarchy.
- Neutral palette with one accent (teal `#0f6b5f` light / `#4fd1b5` dark). No decorative gradients, no stock illustrations, no glassmorphism heroes.
- Light and dark mode follow the OS by default; a toggle persists the choice in `localStorage`.
- Cards: 1px borders, 14px radius, subtle shadow on hover only.
- Motion: a single subtle reveal-on-scroll, disabled under `prefers-reduced-motion`.
- Accessibility: WCAG 2.1 AA contrast in both themes (verified with axe-core), skip link, visible focus, semantic landmarks, one `h1` per page, alt text on all images.
- Responsive from 320px; no horizontal overflow; the mobile nav is a toggled sheet.

## 7. SEO

- Per page: unique title and description, canonical, `hreflang` (de, en, x-default), Open Graph and Twitter card (1200×630 images generated per project).
- JSON-LD: `Person` + `WebSite` (home), `CollectionPage` + `BreadcrumbList` (projects), `SoftwareApplication`/`CreativeWork` + `BreadcrumbList` (case studies).
- `sitemap.xml` with hreflang alternates; `robots.txt`.
- Target terms (used naturally): AI Software Engineer Germany, Agentic AI Engineer, Full-Stack Software Engineer, Android Developer, Kotlin Developer, Product Engineer, Khaled Mohebi.

## 8. Development rules

- `npm run build` after any content change; `npm run assets` after content that affects CVs or images (needs Playwright).
- `npm test` = syntax lint + build + `src/check.mjs` (structure, SEO tags, internal links/anchors, JSON-LD, DE/EN parity, integrity rules).
- Keep DE and EN in sync: every bilingual field is `{ de, en }`, and the check script flags mismatched list lengths.
- No new dependencies without a clear reason. No secrets in the repo; the Worker key is a Cloudflare **secret**.
- Bump `ASSET_V` in `src/build.mjs` when CSS/JS changes, for cache busting.
