# Content review: please confirm

Items below are published with careful wording but could not be fully verified from the code, the live sites or the previous website. Please confirm or correct each one. Then edit `src/content/*.mjs` (remove `review: true`), run `npm run build && npm run assets`, and delete the entry here.

Legend: ✅ verified · ⚠️ needs confirmation · ❌ contradicts the evidence

## Experience & education

| Item | Shown as | Evidence / question |
|---|---|---|
| Self-employed Software & AI Engineer, own products & B2B projects | since **04/2023** | ✅ Resolved 2026-12-06: Khaled confirmed independent (not "Nefrin"); all mentions of Nefrin as an employer/studio/company removed site-wide (about text, CV, hero line, chat knowledge). Start date corrected 10/2022 → 04/2023. |
| THW volunteer | **2026 – present** (month unknown, shown as "2026") | ⚠️ Start month? (still unconfirmed) |
| THW Bundesfreiwilligendienst | 12/2024 – 11/2025, Trier | ✅ Resolved 2026-12-06: Khaled confirmed "THW Trier" directly. |
| ERA: Generative AI & Agentic AI | "2026" | ⚠️ Exact dates and full name of the provider ("ERA")? Is it completed or ongoing? The topics listed (LLM apps, prompt engineering, RAG, agents/tool calling, MCP, LangChain, workflow automation) come from your brief. Please confirm they match the curriculum. |
| mdh UX/UI Weiterbildung | 07/2025 – 12/2025 | ✅ from brief (old site said "continuing"; now marked completed). |
| TASI Academy, German up to C1 | 11/2023 – 07/2025 | ✅ from old site. Do you have the C1 certificate (telc/Goethe)? If yes, name it. |
| B.Sc. Computer Science, Avicenna University | 04/2016 – 02/2020, thesis "Augmented Reality in Education" | ✅ dates from old site, thesis from brief. |
| Microcis (Senior Software Developer & Team Lead) | 12/2020 – 03/2023, remote from 2021 | ✅ Resolved 2026-12-06: Khaled corrected the role (was shown as UI/UX Designer & Team Lead) and the end date (was 08/2021). This closes the gap between Microcis and the self-employed role — no gaps, no overlaps in the timeline. Products: Maktab, Anar Store. |
| Moore Afghanistan (Android Developer, later UI/UX Designer) | 06/2018 – 12/2020 | ✅ Resolved 2026-12-06: Khaled confirmed the first year was as an Android developer, then fully UI/UX design — this is now stated explicitly (Android experience is continuous since 2018). |
| Web Developer (working student), Avicenna University | 06/2016 – 05/2018 | ✅ New, added 2026-12-06 from Khaled's brief: WordPress and system administration, alongside his degree. Website only, not in the CVs (space), same convention as BlueSonic. |
| BlueSonic (Graphic & UI Designer) | 07/2015 – 05/2016 | ✅ from old site. On the website only, not in the CVs (space). |
| Google UX Design Certificate | Google – Foundations of UX Design (2025) | ✅ Confirmed by your own CV. |
| Meta Front-End Development Certificate | Meta – Front-End Development (2025) | ✅ Confirmed by your own CV; now shown. |
| Architecture studies | **not shown** | ⚠️ Where, when, and was it completed? |
| French A2 | **not shown** | Was on the old site. Your brief lists only DE/EN/Dari. |

## Achievements

| Item | Question |
|---|---|
| 1st place, national ICPC contest Afghanistan | ⚠️ Year, official contest name (e.g. "ICPC Afghanistan National Programming Contest"), and were you a contestant or a coach? |
| ICPC World Finals Moscow 2021, Team Coach | ✅ Confirmed 2026-12-06 by Khaled: "the first Afghan university team to reach the finals." |
| Founder of Avitech | ⚠️ What is/was Avitech (company, student club, startup)? Years? Website? Currently shown as "a technology and software development initiative". |

## Projects

| Project | Status shown | Evidence | Open questions |
|---|---|---|---|
| KIS | **MVP** | Live at kis.mizzz.net (login page); code: FastAPI/Next.js; autopilot, approval center, safety engine and AI copilot implemented; the channel manager is only a **sandbox simulator**; competitor data defaults to **test data**. | ✅ Resolved 2026-12-06: Khaled confirmed the pilot partner is **Hotel Karlsmühle** (near Trier) and authorized naming it on the site. Start date added: since September 2026. Channel-manager integration remains *planned* (unchanged). |
| Mizzz | **Live** (was MVP) | mizzz.net live; Supabase + Next.js; Rust/Tauri local server (macOS stages 1–6 of 7 done). MCP server confirmed live at mcp.mizzz.net (see below). | ✅ Resolved 2026-12-06: Khaled confirmed production facts: in use since December 2024, in production in two restaurants with ~35 users, and the core apps (Mizzz, Timz, Orderz) are now **live** on the Apple App Store and Google Play. **Open question:** this reverses the 30 Nov 2026 finding that Google Play was in closed testing — please send the current production Play Store listing URLs so the site's download links (currently pointing at `/apps/testing/dev.nefrin.*` internal test-track URLs) can be updated. |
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

## Update – 2026-12-06: seniority, timeline and identity correction
Khaled sent a full ground-truth brief to keep the website, both CVs and LinkedIn consistent for recruiters. Applied:
- Removed every mention of "Nefrin" as an employer/studio/company (about text, CV title and profile line, hero tagline, footer-adjacent chat knowledge, FAQ, story, personal values). He is self-employed, not a founder of a named company.
- Timeline corrected to be gap-free and overlap-free: self-employed since **04/2023** (was 10/2022); Microcis recast as **Senior Software Developer & Team Lead**, **12/2020–03/2023** remote from 2021 (was "UI/UX Designer & Team Lead", ending 08/2021); Moore Afghanistan now states the first year was as an **Android developer** before UX/UI design; added a new **Web Developer (working student), Avicenna University, 06/2016–05/2018** entry (website only, per the BlueSonic convention).
- Removed the "15+ / more than 15 products" claim everywhere (about text, achievements, FAQ, story) — replaced with the three named projects plus "several/many" where a list is still useful, no count.
- Added **+49 162 7934711** to both CV PDFs only (not the public website — see DNA.md §5.9), per Khaled's explicit instruction.
- **Still residual, not fixed (flagging, not a content decision):** the Google Play test-track URLs in `projects.mjs` (`dev.nefrin.mizzz`, `dev.nefrin.timz`, `dev.nefrin.orderz`, `dev.nefrin.teksi`, `dev.nefrin.teksi1`) and the Creator Page project's live domain (`meta.nefrin.dev`) still contain "nefrin" — these are real Android package IDs and a real hosting domain, not editable from site content without changing the actual published app/domain.
- Mizzz status bumped MVP → Live given confirmed production use; see the open question above about the Play Store URLs.

## Update – 2026-12-06 (later same day): matched content to Khaled's actual CV PDF
Khaled uploaded his real CV PDF (EN), which differed from the above pass in several places. Reconciled `profile.mjs`/`cv.mjs` to it exactly:
- **Reversed the event-planning exclusion above.** His own CV lists "Event Planning (part-time), Hotel Nells Park, Mar 2026 – Present" directly in the experience timeline (not a separate "beyond code" section). Since the whole point is site/CV/LinkedIn consistency, it is now included the same way everywhere (site timeline, both CVs, chat knowledge) — see the amended DNA §5.7. Marked `compact` on the site, same visual treatment as the THW entry.
- **THW entries consolidated.** The two separate `thw-volunteer`/`thw-bfd` entries are now one `thw` entry, Dec 2024 – Nov 2025, with "continued as a volunteer since 2026" folded into the summary — matching the CV's single combined entry, including the "started building Mizzz in the same month" note.
- **Self-employed experience bullets rewritten** to match the CV's 4 bullets (ownership, Mizzz, KIS, Teksi1, "LLMs in production") exactly; dropped the Miz AI / Farsi Familie / iName / OMA / ATAN PRO mentions from this specific entry (those products are unaffected elsewhere, e.g. the projects pages).
- **Microcis and Moore Afghanistan bullets corrected** to the CV's exact wording ("task allocation within the team, and requirements alignment with the product side"; "interface work had been a growing part of the role before that"; "working directly with the development teams").
- **Avicenna web-dev and BlueSonic entries now included in the CV** (`cv: true`, were `false`) — the real CV lists both.
- **Education dates corrected to exact months**: ERA 2026 (no change), mdh Jul–Dec 2025 (no change), TASI German Nov 2023–Jul 2025 (no change) — these already matched; ERA's summary text trimmed to drop "Prompt Engineering" per the CV's exact wording.
- **Awards section**: added a `cv: true` flag to the 3 items the real CV's "Awards & Community" section actually lists (ICPC national, ICPC World Finals coach, Avitech founder) — `ar-research`, `products` and `thw` achievement entries stay on the website's fuller Achievements section but are no longer duplicated in the 2-page CV.
- **Driving licence (category B)** added as a new CV-only field (`person.drivingLicence`), per the CV's "Languages & Additional" section. Not published on the public site, consistent with the phone-number precedent (DNA §5.9).
- **cv.mjs restructured**: previously it had its own hardcoded, stale duplicate of experience bullets (unrelated to `profile.mjs`'s `bullets`/`summary` fields) — that's why the actual rendered PDF no longer matched the site. It now reads experience/education/award content directly from `profile.mjs`, so they cannot drift apart again. The "Selected Products" subsection and separate "Certificates"/"Competitive Programming"/"Strengths" sections were removed to match the real CV's leaner structure (products inline in the Experience bullets, certificates folded into the mdh education line, one unified "Awards & Community" list).
- **German (DE) CV text is Claude's own translation** of the uploaded English CV — only the English PDF was provided, so the German wording has not been confirmed by Khaled against his own German CV. Please check it before sending.
