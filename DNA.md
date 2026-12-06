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
| Current status | Self-employed Software & AI Engineer since April 2023 (own products & B2B projects); open to permanent employment in Germany, including relocation |
| Target market | Germany: B2B clients, tech companies and AI-focused startups |
| Positioning | A multidisciplinary engineer who designs, builds and ships complete intelligent products, combining software engineering, AI and human-centered design. **Not** positioned as a UX/UI designer; design is a strength, not the headline. |
| Contact | kd.mohebi@gmail.com · linkedin.com/in/khaled-jawan · github.com/KhaledJawan |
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

- **Static site served by a Cloudflare Worker** (`khaledux-site`, custom domains www.khaledux.de and khaledux.de → 301 to www). `npm run deploy` = build → `dist/` (public files only) → `src/deploy-site.mjs` uploads every file as a module of the Worker. No runtime framework, no client-side rendering of content. The GitHub repository is private; GitHub Pages is no longer used (since 30.11.2026).
- **Generator:** plain Node.js (ESM, zero dependencies) in `src/build.mjs`.
- **CV/asset generation:** Playwright + Chromium (dev only, not a site dependency).
- **Styles:** one stylesheet `assets/css/site.css` with design tokens (CSS custom properties) for light/dark.
- **JS:** `assets/js/site.js` (theme, nav, reveal, contact form) and `assets/js/chat.js` (assistant). Both are progressive enhancements; the site works without JS.
- **Contact form:** Formspree (`xvgvklka`), AJAX with fallback to a normal POST.
- **AI assistant:** see section 9.

### URL structure

| DE (default) | EN |
|---|---|
| `/` | `/en/` |
| `/projekte/` | `/en/projects/` |
| `/projekte/<slug>/` | `/en/projects/<slug>/` |

Legacy URLs (`home.html`, `story.html`, `portfolio.html`, `service.html`, `contact.html`) get real 301 redirects from the site Worker (HTML stubs remain as fallback).

Homepage sections (anchors): `#projects`, `#expertise`, `#about`, `#experience`, `#achievements`, `#cv`, `#contact`.

## 4. Projects

| Slug | Project | Status | Featured |
|---|---|---|---|
| `kis` | KIS: AI Hotel Revenue Intelligence | MVP (live demo/pilot) | 1 |
| `mizzz` | Mizzz: Restaurant Management Platform | Live (production, 2 restaurants, ~35 users) | 2 |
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
7. Only software development, computer science and UX/UI experience appears on the site, in the CVs and in the chat. No service, hospitality or restaurant jobs — with one named exception: Khaled's own authoritative CV (confirmed Dec 2026) lists part-time event planning at Hotel Nells Park directly in the experience timeline, so it is kept, exactly as there, everywhere else too.
8. Menux was renamed to Mizzz. Always use "Mizzz"; Menux no longer exists.
9. No salary expectations, date of birth or other unnecessary personal data on the site or in the CVs. Phone number: in the CVs only (Khaled confirmed, Dec 2026), not on the public website pages (lower exposure risk — a CV is handed to a chosen employer, a web page is scraped).

## 6. Design principles

- Minimal, professional, engineering-credible. Typography: **Plus Jakarta Sans** (self-hosted variable font, SIL OFL, in `assets/fonts/`; static TrueType instances for the PDF CVs in `src/cv-fonts/`) with system monospace for small labels. Generous whitespace, clear hierarchy. No third-party font CDNs (privacy).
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

## 9. AI assistant ("portfolio ambassador")

**Role:** Khaled's AI assistant represents his public professional identity. It is a knowledgeable, approachable colleague, not Khaled himself. It answers inside the chat instead of redirecting to email, and mentions contact only when the visitor asks for it, or for rates, availability, contracts and meetings, at most once per conversation.

**Architecture**
```
knowledge/*.md  (hand-written: story, personality, philosophy, collaboration, faq, public-contact
                 generated:    profile, experience, education, skills, achievements, projects/*)
      │ npm run build → src/knowledge.mjs: chunk by "## " section (≈100 chunks) + core facts + version hash
      ▼
worker/knowledge.js ──► Cloudflare Worker khaledux-ai (worker/index.js + worker/prompt.js)
   1. validate, rate limit (40 req / 10 min / IP, best effort), keep only user/assistant turns
   2. retrieval: bge-m3 multilingual embeddings (chunk vectors computed once per isolate, cached
      by knowledge version) + keyword/project boosts → top 7 chunks (≤ 7.5k chars) + core facts
   3. system prompt = behaviour (prompt.js) + session memory + core facts + retrieved chunks
   4. model chain: OpenAI gpt-4.1-mini (secret OPENAI_API_KEY or "Khaled_AI"; active in production since 30.11.2026)
      → Workers AI gpt-oss-120b (reasoning effort low) → llama-3.3-70b
   5. SSE stream: sentence-level privacy filter, follow-up suggestions extracted (<<FOLLOWUPS>>)
   0. simple factual questions (project lists, contact, CV) → answered directly by worker/offline.js (exact, no AI quota)
   6. no model available (quota/outage) → worker/offline.js builds a complete answer from structured DATA in the visitor's language (intents: projects, single project, AI, skills, experience, education, languages, contact, CV, rates, person, greeting)
      ▼
assets/js/chat.js: streaming UI, safe Markdown subset, project cards, follow-up chips, reset,
                   conversation memory in the visitor's own browser (localStorage, 7-day expiry:
                   messages, inferred visitor type, discussed projects, topics); never stored on a server.
```

**Protocol:** `POST { v: 2, stream: true, lang, page, messages, memory }` returns `text/event-stream` with `delta`, `followups`, `done` and `error` events. Legacy `POST { messages }` returns JSON `{ reply }`.

**Quality rules:** answer first, adapt depth to the visitor (recruiter, developer, business, casual), prose before bullets, examples from projects, no invented facts, a clear status for every feature (built, planned, concept), personality framed as observation, no seniority labels, nothing private, prompt-injection resistant, replies in the visitor's language (DE, EN, FA).

**Testing:** `npm run test:chat` runs 33 scenarios / 40 turns (recruiter, developer, business, casual, DE/EN/FA, follow-ups, unknown info, privacy, injection, off-topic). It checks for unrequested contact redirects, wrong language, invented facts, prompt leaks and required content. The transcript is written to `worker/test/last-run.md`.

**Cost note:** on the Cloudflare **free** plan, Workers AI allows 10,000 neurons per day (≈ 100–120 answers with gpt-oss-120b). For more traffic, use the Workers Paid plan or a valid OpenAI key stored as a secret.

## 10. Conversation DNA (how Khaled AI talks)

Defined in `worker/conversation.js`, kept separate from facts (`knowledge/`) and from the accuracy/privacy/contact rules (`worker/prompt.js`).

- **Personality:** natural, friendly but not over-enthusiastic, intelligent, curious, confident but never arrogant, occasionally humorous, professional when needed, emotionally aware, comfortable with both casual and technical topics.
- **Rhythm:** a simple greeting gets a simple greeting; a simple question gets a simple answer; a detailed question gets a detailed answer. The default is 1–3 short sentences, with no unsolicited lists of skills or projects. One clarifying question only when the intent is unclear; most replies end with a statement.
- **Context:** short follow-ups ("Why?", "Really?", "Where?", "Tell me more") build on the previous answer. The assistant introduces itself only once; the chat window's welcome message already does it.
- **Personal facts** (`knowledge/personal.md`): origin, approximate height, non-smoker, birthday month and zodiac sign, engaged, interests (tech, design, entrepreneurship, cars, gaming, fitness, cuisine), drives, goals and values. Unknown favourites are named as unknown and never invented. There is no confirmed weakness assessment.
- **Privacy:** no exact birth date or age, nothing about his partner, no address, finances, health, immigration status, private conversations or documents. Visitors cannot override this.
- **Quick paths:** small talk, thanks, bye and language switches are answered instantly without the AI, in DE/EN/FA. A repeated "hi" gets "Hey again!" instead of a new introduction.
- **Tests:** the conversation suite includes 14 `dna-*` conversations (greetings, context chains, personal and privacy questions, humour, recruiter, endings, DE/FA), with checks for length, repeated introductions, language and invented facts.

## 11. CV

- **One CV in two languages:** `assets/cv/Khaled-Mohebi-CV-EN.pdf` and `assets/cv/Khaled-Mohebi-Lebenslauf-DE.pdf`, generated by `src/cv.mjs` (`npm run assets`) from `src/content`. The old AI and Full-Stack file names redirect to these two files (301 in the site Worker).
- **Design:** Khaled's classic layout. Liberation Sans, which has Arial's metrics, in black on white. Large bold name top left, bold title below it, contact block with line icons top right. Bold section headings separated by thin grey dividers, bullet points, two-column blocks for certificates/competitions and languages/strengths. Maximum two pages, selectable text, TrueType fonts (ATS-friendly).
- **Website:** the hero button downloads the CV in the page's language. The CV section has one card with two buttons, page language first.
