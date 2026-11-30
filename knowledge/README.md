# Assistant knowledge base

Everything the website assistant knows about Khaled. It is indexed by `npm run build` into `worker/knowledge.js`, split into retrieval chunks at every `## ` heading.

| File | Source | Edit? |
|---|---|---|
| `profile.md`, `experience.md`, `education.md`, `skills.md`, `achievements.md`, `projects/*.md` | **generated** from `src/content/` (same source as the website and CVs) | No. Edit `src/content/` |
| `story.md` | journey as one coherent story | Yes |
| `personality.md` | observed professional characteristics (not a formal assessment) | Yes |
| `philosophy.md` | working philosophy, project DNA, view on AI | Yes |
| `collaboration.md` | what he offers to employers and B2B clients | Yes |
| `faq.md` | answer directions for frequent questions | Yes |
| `public-contact.md` | public contact data only | Yes |

Rules: public, approved information only. Mark plans as plans. Nothing private (family, health, finances, address, immigration status). Keep each `## ` section self-contained (~100–900 characters), because it is retrieved on its own.
