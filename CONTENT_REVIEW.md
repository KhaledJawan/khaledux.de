# Content review: please confirm

Items below are published with careful wording but could not be fully verified from the code, the live sites or the previous website. Please confirm or correct each one. Then edit `src/content/*.mjs` (remove `review: true`), run `npm run build && npm run assets`, and delete the entry here.

Legend: ✅ verified · ⚠️ needs confirmation · ❌ contradicts the evidence

## Experience & education

| Item | Shown as | Evidence / question |
|---|---|---|
| Founder & Software and AI Engineer, Nefrin & B2B projects | since **10/2022** | ⚠️ You confirmed you are the founder of Nefrin and also work independently on B2B projects. The start date 10/2022 comes from the old site's freelance role. When was Nefrin founded? Should the site link to Nefrin's website (e.g. nefrin.dev / nefrin.de)? |
| THW volunteer | **2026 – present** (month unknown, shown as "2026") | ⚠️ Start month? |
| THW Bundesfreiwilligendienst | 12/2024 – 11/2025, Trier | ⚠️ Location "Trier" assumed. Correct? |
| ERA: Generative AI & Agentic AI | "2026" | ⚠️ Exact dates and full name of the provider ("ERA")? Is it completed or ongoing? The topics listed (LLM apps, prompt engineering, RAG, agents/tool calling, MCP, LangChain, workflow automation) come from your brief. Please confirm they match the curriculum. |
| mdh UX/UI Weiterbildung | 07/2025 – 12/2025 | ✅ from brief (old site said "continuing"; now marked completed). |
| TASI Academy, German up to C1 | 11/2023 – 07/2025 | ✅ from old site. Do you have the C1 certificate (telc/Goethe)? If yes, name it. |
| B.Sc. Computer Science, Avicenna University | 04/2016 – 02/2020, thesis "Augmented Reality in Education" | ✅ dates from old site, thesis from brief. |
| Microcis (UI/UX Designer & Team Lead) | 12/2020 – 08/2021 | ✅ from old site. Kept for a complete timeline. |
| Moore Afghanistan (UI/UX Designer) | 06/2018 – 12/2020 | ✅ from old site. |
| BlueSonic (Graphic & UI Designer) | 07/2015 – 05/2016 | ✅ from old site. On the website only, not in the CVs (space). |
| Google UX Design Certificate | Google – Foundations of UX Design (2025) | ✅ Confirmed by your own CV. |
| Meta Front-End Development Certificate | Meta – Front-End Development (2025) | ✅ Confirmed by your own CV; now shown. |
| Architecture studies | **not shown** | ⚠️ Where, when, and was it completed? |
| French A2 | **not shown** | Was on the old site. Your brief lists only DE/EN/Dari. |

## Achievements

| Item | Question |
|---|---|
| 1st place, national ICPC contest Afghanistan | ⚠️ Year, official contest name (e.g. "ICPC Afghanistan National Programming Contest"), and were you a contestant or a coach? |
| ICPC World Finals Moscow 2021, Team Coach | ✅ Old site: "Coached the first Afghanistan university team at the ICPC World Finals in Moscow, Oct 2021". Please confirm that "first Afghan university team" is accurate. |
| Founder of Avitech | ⚠️ What is/was Avitech (company, student club, startup)? Years? Website? Currently shown as "a technology and software development initiative". |

## Projects

| Project | Status shown | Evidence | Open questions |
|---|---|---|---|
| KIS | **MVP** | Live at kis.mizzz.net (login page); code: FastAPI/Next.js; autopilot, approval center, safety engine and AI copilot implemented; the channel manager is only a **sandbox simulator**; competitor data defaults to **test data**. | ❌ Your brief lists "Channel Manager integration" as a capability. It's shown under *planned*. The live login page is branded with a specific hotel's name. That name is **not** used on the portfolio; tell me if you want to name the hotel as a pilot partner. No public screenshot, so an architecture diagram is used instead. |
| Mizzz | **MVP** | mizzz.net live; Supabase + Next.js; Rust/Tauri local server (macOS stages 1–6 of 7 done). | ❌ **No MCP server exists in the code** (Supabase MCP was only used as a dev tool). "MCP server integration" and "AI-powered access to restaurant data" are shown as *planned*. Full inventory is not built yet (per-item stock counters are). Team/working hours exist as tables for the mobile app; that code wasn't reviewed. |
| Teksi1 | **MVP** | teksi1.com live; Android driver app v1.0 (Kotlin/Compose/Supabase); payments, wallet and driver approval are demo. | ❌ Your brief says "commission-free business model", but the project documentation describes a commission model. The portfolio doesn't mention commission. Which is correct? Is the rider app public (Play Store link)? |
| Open Map Afghanistan | **MVP** | oma.teksi1.com live ("live test environment"); README: "OpenStreetMap roads of Kabul, imported 2026-10-29 (34,396 segments)". | ✅ Segment count verified (34,396, OSM/ODbL). "Road segment classification" from your brief is not explicitly shown. Add it if implemented. |
| WordsMap | **Live** | Public repo github.com/KhaledJawan/words-map; README lists Google Play `com.merlinict.wordmap` and App Store `dev.nefrin.wordsmap`; Kotlin/Compose Multiplatform; "3,600+ words". | ⚠️ **wordsmap.nefrin.dev has no DNS record (site unreachable)**, so the website link is omitted and the GitHub link is shown instead. Please confirm the store listings are live and send the store URLs. Your brief says "native Android/Kotlin"; the repo is Kotlin Multiplatform (Android + iOS), and the old site said Flutter (earlier version). |
| iName | **Live** | iname.app live (DE landing, demo profile); repo log: "live on iname.app since 2026-11-28". | ⚠️ Production email (SMTP) is still pending, so sign-up verification may not work yet. "Social media integration" is shown as contact/social links only. |
| JobX | **Concept** | No repo or site found. | ⚠️ Is there any code? If so, which status? |
| KabulTehran | **Concept** | A domain for it seems to exist; no live site was checked. | ⚠️ Is it live or in development? |
| Awaza | **Concept** | No evidence found. | ⚠️ Any details (status, stack, link)? |

## Projects added from GitHub (30 Nov 2026)

Reviewed all repositories in your GitHub account. **Added**: Miz AI, Mizzz Mini, Farsi Familie, Farsi Führerschein, ATAN PRO, the "Meta" creator page, Amozgar, NoLineCode, Pay3a, Paisa, Daily Diet and Moon Mood. **Updated**: Mizzz (full app ecosystem plus the live MCP server), Teksi1 (rider app, backend, admin dashboard), KabulTehran and Awaza (from Concept to In Development). **Small experiments listed**: Pocket Clipboard, German Sentence, Jarman.

| Question | Why |
|---|---|
| ⚠️ **ATAN PRO, Awaza, KabulTehran:** your own ventures or client work? | The docs mention an external "project owner" or "founder's brief". If they are client projects, do you have permission to show them? |
| ⚠️ **"Meta" creator page:** keep the name? | The product calls itself "Meta", which could be confused with Meta Platforms (trademark risk, also for Meta's app review). It is shown as "Meta (Creator Page)". |
| ⚠️ **Farsi Führerschein question content** | The repo marks the questions as draft, not licensed official material, and a tool imports them from a third-party site. The site describes it as a study app, not as official exam questions. Please check the licensing. |
| ⚠️ **Paisa** | Its demo uses real Afghan bank names. The portfolio doesn't name any bank or imply a partnership. |
| ⚠️ **Mizzz MCP server** | Shown as live (read tools; confirmed menu writes built but disabled; no assistant connected in production yet), based on the deployment at mcp.mizzz.net and its documentation dated 2026-11-06. Correct? |
| ⚠️ **Store status of the Android apps** | No Play Store listings were found for Teksi1, the Mizzz apps, Mizzz Mini, KabulTehran, Pay3a and others, so they are described as "built, not yet in a store". Send links for any that are published. |
| Not shown on purpose | sv_team (looks like client or employer work), vk-loop, ask (personal), almaan (empty template), zebrauni (mostly a purchased template), ShiftFlow (PRD only), driving-licence (merged into Farsi Führerschein), Menux (now Mizzz). |
| ⚠️ **Live sites for new projects** | The Farsi Führerschein web app couldn't be screenshotted from the sandbox (placeholder used). amozgar.org shows only a login, so no screenshot is used. |

## AI assistant knowledge (knowledge/*.md)

| Item | Question |
|---|---|
| Persian spelling of your name | ⚠️ The assistant writes **خالد محبی** in Persian answers. Is that correct? |
| Architecture studies | ⚠️ The assistant says you "studied architecture before switching to computer science" (from your brief), without place or dates. Should it add details? |
| Personality, philosophy, weakness | ✅ From your brief; framed as observations. Please read `knowledge/personality.md` and `knowledge/philosophy.md` once. |
| Mizzz + MCP | ✅ The MCP server exists and is live at mcp.mizzz.net (it was missing from the first review because it is deployed from a separate Vercel project). It is now described accurately. |
| ICPC national win, Avitech | ⚠️ Still without year or details (see above). The assistant mentions them without details. |

## Removed from the old site (kept in `profile.mjs` or git history)

- **Testimonials** (Saifuddin Sepehr, Sanzar Kakar, Said Jawad Saidi) are stored in `profile.mjs` with `verified: false` and **not shown**. Please confirm the wording and permission to publish. The fourth testimonial ("Natalie Luckner, THW") was **removed**: its text was template copy ("Her attention to detail… she designed…") and did not match the person.
- **Pricing** (€65/hour, €5,800/month) and the UI/UX "services" page were removed, since they don't fit the job-search positioning.
- **Template content** removed: ThemeForest links, "Eqanta app" fake reviews, lorem-ipsum blog, "Project X" process timings, the Montreal map embed, Behance/Dribbble/Discord links. Tell me if you want Dribbble/Behance back as "earlier design work".
- **Phone number**: it was commented out on the old site, so it is not on the website or in the CVs. Add it to the CVs?

## Security & infrastructure (action required)

1. ❌ **The chat Worker's OpenAI key was invalid** (OpenAI returned `invalid_api_key`), so the live chat answered every visitor with an error. The key was also stored as a **plain-text** variable (readable via dashboard/API). The Worker has been redeployed and now runs on **Cloudflare Workers AI** with no key needed. To use OpenAI again, create a new key and store it as a secret: `cd worker && npx wrangler secret put OPENAI_API_KEY`. **Revoke the old key** in the OpenAI dashboard if you haven't already.
2. The previous Worker version was `6df3c0cc-1e68-4602-a6c7-c927ecf0d81f` (rollback: `npx wrangler rollback`).
3. Consider adding a Cloudflare rate-limit rule to the Worker to cap AI usage.
4. Germany: an **Impressum** and a **privacy policy (Datenschutzerklärung)** are generally required for a professional site with a contact form and a chat. They aren't included because they need your legal address. Please provide the details or a generator text.

## Update – December 2026
Farsi Führerschein was removed from the portfolio and the assistant at Khaled's request (the app may be updated or unpublished). The old case-study URLs redirect to the project list.
