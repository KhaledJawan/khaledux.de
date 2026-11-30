// Single source of truth for personal and professional content.
// Used by the website build (src/build.mjs), the CV generator (src/cv.mjs)
// and the AI chat knowledge base (assets/js/chat-knowledge.js, worker/knowledge.js).
//
// Every bilingual field is { de, en }. Keep both languages in sync.
// Items marked `review: true` are documented in CONTENT_REVIEW.md and still need
// confirmation by Khaled before they are treated as verified.

export const SITE_URL = "https://www.khaledux.de";

export const person = {
  name: "Ab. Khaled Mohebi",
  fullName: "Abdul Khaled Mohebi",
  shortName: "Khaled Mohebi",
  alternateNames: ["Khaled Jawan", "KhaledJawan"],
  title: { de: "AI & Full-Stack Software Engineer", en: "AI & Full-Stack Software Engineer" },
  location: { de: "Trier, Deutschland", en: "Trier, Germany" },
  email: "hey@khaledux.de",
  links: {
    github: "https://github.com/KhaledJawan",
    linkedin: "https://www.linkedin.com/in/khaled-jawan/",
    website: "https://www.khaledux.de",
  },
  photo: "/assets/img/khaled-mohebi.jpg",
  headline: {
    de: "Von der Idee zum intelligenten Produkt.",
    en: "From ideas to intelligent products.",
  },
  intro: {
    de: "Ich entwickle intelligente digitale Produkte und verbinde dabei künstliche Intelligenz, Full-Stack-Softwareentwicklung, mobile Entwicklung und menschzentriertes Design. Mein Fokus liegt auf praktischen, skalierbaren Lösungen für reale Probleme.",
    en: "I build intelligent digital products by combining artificial intelligence, full-stack software engineering, mobile development, and human-centered design. My focus is on creating practical, scalable solutions that solve real-world problems.",
  },
  focusAreas: [
    { de: "Künstliche Intelligenz", en: "Artificial Intelligence" },
    { de: "Agentic AI", en: "Agentic AI" },
    { de: "Full-Stack Engineering", en: "Full-Stack Engineering" },
    { de: "Mobile Entwicklung", en: "Mobile Development" },
    { de: "Produktdesign", en: "Product Design" },
  ],
  targetRoles: [
    "AI Software Engineer",
    "Agentic AI Engineer",
    "Full-Stack Software Engineer",
    "Forward Deployed Engineer",
    "Product Engineer",
    "Mobile Software Engineer",
  ],
  about: {
    de: [
      "Ich bin Software Engineer mit einem B.Sc. in Informatik und einem Hintergrund im Produktdesign. Ich baue Produkte gern vollständig: vom Problemverständnis über Datenmodell und Backend bis zur Web- oder Android-App und der KI-Schicht darüber.",
      "Seit 2022 entwickle ich eigenständig Software- und KI-Produkte: eine KI-gestützte Revenue-Intelligence-Plattform für Hotels, eine Restaurant-Plattform mit Offline-fähigem lokalem Server, eine Mobilitäts-App für Afghanistan, eine offene Adress- und Kartenplattform für Kabul und eine Buchungsplattform für lokale Unternehmen.",
      "Meine Jahre als UX/UI-Designer prägen, wie ich entwickle: Ich beginne beim Menschen, der das Produkt benutzt, und achte darauf, dass KI-Funktionen nachvollziehbar, sicher und kontrollierbar bleiben. Ich lebe in Trier, spreche Deutsch auf C1-Niveau und suche eine Rolle als AI- oder Full-Stack-Engineer in Deutschland.",
    ],
    en: [
      "I'm a software engineer with a B.Sc. in Computer Science and a background in product design. I like building products end to end: from understanding the problem through the data model and backend to the web or Android app and the AI layer on top.",
      "Since 2022 I have been building software and AI products independently: an AI-assisted revenue intelligence platform for hotels, a restaurant platform with an offline-capable local server, a mobility app for Afghanistan, an open address and mapping platform for Kabul, and a booking platform for local businesses.",
      "My years as a UX/UI designer shape how I engineer: I start with the people who use the product, and I make sure AI features stay transparent, safe and under human control. I live in Trier, speak German at C1 level, and I'm looking for an AI or full-stack engineering role in Germany.",
    ],
  },
};

export const languages = [
  { name: { de: "Deutsch", en: "German" }, level: { de: "C1", en: "C1" } },
  { name: { de: "Englisch", en: "English" }, level: { de: "Fließend", en: "Fluent" } },
  { name: { de: "Dari / Persisch", en: "Dari / Persian" }, level: { de: "Muttersprache", en: "Native" } },
];

// No percentages or self-rated levels by design (see DNA.md).
export const skills = [
  {
    id: "ai",
    title: { de: "Künstliche Intelligenz", en: "Artificial Intelligence" },
    items: [
      "Generative AI", "Agentic AI", "LLM Integration (OpenAI, Anthropic)",
      "Retrieval-Augmented Generation (RAG)", "Model Context Protocol (MCP)", "LangChain",
      "AI Agents", "Tool Calling", "AI Workflow Automation",
    ],
  },
  {
    id: "frontend",
    title: { de: "Frontend Engineering", en: "Frontend Engineering" },
    items: ["React", "Next.js", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind CSS", "Responsive Web Applications"],
  },
  {
    id: "backend",
    title: { de: "Backend Engineering", en: "Backend Engineering" },
    items: ["Python", "FastAPI", "Node.js", "REST APIs", "API Integration", "Authentication & Authorization"],
  },
  {
    id: "mobile",
    title: { de: "Mobile Engineering", en: "Mobile Engineering" },
    items: ["Android Development", "Kotlin", "Java", "Jetpack Compose", "Compose Multiplatform", "Flutter", "Dart"],
  },
  {
    id: "data",
    title: { de: "Datenbanken & Infrastruktur", en: "Database & Infrastructure" },
    items: ["PostgreSQL", "PostGIS", "Supabase", "Firebase", "MySQL", "SQLite", "Redis", "Docker", "CI/CD", "Vercel", "Cloudflare"],
  },
  {
    id: "design",
    title: { de: "Produktdesign", en: "Product Design" },
    items: ["UX/UI Design", "Figma", "Adobe Creative Suite", "Design Systems", "Prototyping", "UX Research", "Human-Centered Design"],
  },
];

// Reverse chronological. `cv` controls inclusion in the PDF CVs.
export const experience = [
  {
    id: "independent",
    title: { de: "Selbstständiger Software- & KI-Entwickler", en: "Independent Software & AI Developer" },
    org: { de: "Eigene Produkte", en: "Independent product development" },
    place: { de: "Trier, Deutschland", en: "Trier, Germany" },
    start: "2022-10", end: null, review: true,
    summary: {
      de: "Konzeption, Entwicklung und Betrieb eigener SaaS-, KI- und Mobile-Produkte – von der Produktidee über Architektur und Datenmodell bis zu Deployment und Weiterentwicklung.",
      en: "Concept, development and operation of my own SaaS, AI and mobile products – from product idea through architecture and data model to deployment and iteration.",
    },
    bullets: {
      de: [
        "KIS: KI-gestützte Revenue-Intelligence-Plattform für Hotels (Next.js, FastAPI, PostgreSQL, Celery/Redis) mit KI-Copilot über ein Tool-Registry, Freigabe-Workflows und Pricing-Safety-Engine.",
        "Mizzz: Restaurant-Plattform auf Supabase mit Web-App und lokalem On-Premise-Server (Rust/Tauri, SQLite) für den Offline-Betrieb.",
        "Teksi1: native Android-Fahrer-App (Kotlin, Jetpack Compose, Supabase) mit Live-Standort, Fahrpreisverhandlung und Vermietungs-Dashboard.",
        "OMA und iName: Next.js-/Supabase-Plattformen mit PostGIS, Row-Level-Security, versionierter API und kollisionsfreier Terminbuchung.",
      ],
      en: [
        "KIS: AI-assisted hotel revenue intelligence platform (Next.js, FastAPI, PostgreSQL, Celery/Redis) with an AI copilot built on a tool registry, approval workflows and a pricing safety engine.",
        "Mizzz: restaurant platform on Supabase with a web app and an on-premise local server (Rust/Tauri, SQLite) for offline operation.",
        "Teksi1: native Android driver app (Kotlin, Jetpack Compose, Supabase) with live location, fare negotiation and a rental dashboard.",
        "OMA and iName: Next.js/Supabase platforms with PostGIS, row-level security, a versioned API and conflict-free appointment booking.",
      ],
    },
    cv: true,
  },
  {
    id: "nells",
    title: { de: "Mitarbeiter Hotellerie", en: "Hospitality Staff" },
    org: { de: "Nells Park Hotel", en: "Nells Park Hotel" },
    place: { de: "Trier", en: "Trier" },
    start: "2026-04", end: null, review: true,
    summary: {
      de: "Tätigkeit im Hotelbetrieb parallel zur Softwareentwicklung; direkter Einblick in Hotelprozesse, der in die Arbeit an KIS einfließt.",
      en: "Hotel operations role alongside software development; first-hand insight into hotel processes that informs my work on KIS.",
    },
    cv: true, compact: true,
  },
  {
    id: "thw-volunteer",
    title: { de: "Ehrenamtliches Engagement", en: "Volunteer" },
    org: { de: "Technisches Hilfswerk (THW)", en: "Technisches Hilfswerk (THW, German Federal Agency for Technical Relief)" },
    place: { de: "Trier", en: "Trier" },
    start: "2026-01", startLabel: { de: "2026", en: "2026" }, end: null, review: true,
    summary: {
      de: "Ehrenamtliche Mitarbeit im Bevölkerungsschutz.",
      en: "Voluntary engagement in civil protection.",
    },
    cv: true, compact: true,
  },
  {
    id: "thw-bfd",
    title: { de: "Bundesfreiwilligendienst", en: "Federal Volunteer Service (Bundesfreiwilligendienst)" },
    org: { de: "Technisches Hilfswerk (THW)", en: "Technisches Hilfswerk (THW)" },
    place: { de: "Trier", en: "Trier" },
    start: "2024-12", end: "2025-11", review: true,
    summary: {
      de: "Einjähriger Bundesfreiwilligendienst beim THW.",
      en: "One-year federal volunteer service with THW.",
    },
    cv: true, compact: true,
  },
  {
    id: "microcis",
    title: { de: "UI/UX Designer & Team Lead", en: "UI/UX Designer & Team Lead" },
    org: { de: "Microcis", en: "Microcis" },
    place: { de: "Kabul, Afghanistan", en: "Kabul, Afghanistan" },
    start: "2020-12", end: "2021-08",
    summary: {
      de: "Produktdesign für eine Lern-Plattform und einen Online-Marktplatz: Nutzerinterviews, Informationsarchitektur, Prototypen, Designsystem, Usability-Tests und Entwickler-Handoff.",
      en: "Product design for a learning platform and an online marketplace: user interviews, information architecture, prototypes, design system, usability testing and developer handoff.",
    },
    cv: true,
  },
  {
    id: "moore",
    title: { de: "UI/UX Designer", en: "UI/UX Designer" },
    org: { de: "Moore Afghanistan", en: "Moore Afghanistan" },
    place: { de: "Kabul, Afghanistan", en: "Kabul, Afghanistan" },
    start: "2018-06", end: "2020-12",
    summary: {
      de: "Interfaces, Wireframes und Prototypen für Online-Banking, Ride-Hailing, E-Commerce und Fitness; Nutzerforschung und Usability-Tests.",
      en: "Interfaces, wireframes and prototypes for online banking, ride-hailing, e-commerce and fitness products; user research and usability testing.",
    },
    cv: true,
  },
  {
    id: "bluesonic",
    title: { de: "Grafik- & UI-Designer", en: "Graphic & UI Designer" },
    org: { de: "BlueSonic", en: "BlueSonic" },
    place: { de: "Kabul, Afghanistan", en: "Kabul, Afghanistan" },
    start: "2015-07", end: "2016-05",
    summary: {
      de: "Marketing- und Branding-Materialien für Print und Digital.",
      en: "Marketing and branding material for print and digital.",
    },
    cv: false,
  },
];

export const education = [
  {
    id: "era",
    title: { de: "Weiterbildung Generative AI & Agentic AI", en: "Continuing Education: Generative AI & Agentic AI" },
    org: { de: "ERA", en: "ERA" },
    start: "2026-01", startLabel: { de: "2026", en: "2026" }, end: null, endLabel: { de: "2026", en: "2026" }, review: true,
    summary: {
      de: "Schwerpunkte: LLM-Anwendungen, Prompt Engineering, RAG, KI-Agenten und Tool Calling, Model Context Protocol (MCP), LangChain und KI-Workflow-Automatisierung.",
      en: "Focus: LLM applications, prompt engineering, RAG, AI agents and tool calling, Model Context Protocol (MCP), LangChain and AI workflow automation.",
    },
  },
  {
    id: "mdh",
    title: { de: "Weiterbildung UX/UI Design", en: "Continuing Education: UX/UI Design" },
    org: { de: "Mediadesign Hochschule (mdh), Düsseldorf", en: "Mediadesign University of Applied Sciences (mdh), Düsseldorf" },
    start: "2025-07", end: "2025-12",
    summary: {
      de: "Analyse, Konzeption, Wireframing, Prototyping, visuelles Design, HTML/CSS und Usability-Tests.",
      en: "Analysis, concept development, wireframing, prototyping, visual design, HTML/CSS and usability testing.",
    },
  },
  {
    id: "german",
    title: { de: "Deutschkurs bis C1", en: "German Language Course up to C1" },
    org: { de: "TASI Academy, Trier", en: "TASI Academy, Trier" },
    start: "2023-11", end: "2025-07",
    summary: { de: "Deutsch bis Niveau C1.", en: "German up to C1 level." },
  },
  {
    id: "bsc",
    title: { de: "Bachelor of Science – Informatik", en: "Bachelor of Science – Computer Science" },
    org: { de: "Avicenna University, Kabul", en: "Avicenna University, Kabul" },
    start: "2016-04", end: "2020-02",
    summary: {
      de: "Algorithmen, Datenstrukturen, Datenbanken, Softwareentwicklung. Bachelorarbeit: „Augmented Reality in der Bildung“.",
      en: "Algorithms, data structures, databases, software engineering. Bachelor thesis: “Augmented Reality in Education”.",
    },
  },
];

export const certifications = [
  { title: { de: "Google UX Design Certificate", en: "Google UX Design Certificate" }, review: true },
];

export const achievements = [
  {
    id: "icpc-national",
    title: { de: "1. Platz – nationaler ICPC-Programmierwettbewerb Afghanistan", en: "1st place – national ICPC programming contest, Afghanistan" },
    text: {
      de: "Sieg beim nationalen Wettbewerb des International Collegiate Programming Contest (ICPC) in Afghanistan.",
      en: "Won the national round of the International Collegiate Programming Contest (ICPC) in Afghanistan.",
    },
    review: true,
  },
  {
    id: "icpc-wf",
    title: { de: "ICPC World Finals Moskau 2021 – Team-Coach", en: "ICPC World Finals Moscow 2021 – Team Coach" },
    text: {
      de: "Coach des ersten afghanischen Universitätsteams bei den ICPC World Finals in Moskau (Oktober 2021): Training, Strategie und Wettbewerbsvorbereitung.",
      en: "Coached the first Afghan university team at the ICPC World Finals in Moscow (October 2021): training, strategy and contest preparation.",
    },
  },
  {
    id: "avitech",
    title: { de: "Gründer von Avitech", en: "Founder of Avitech" },
    text: {
      de: "Gründung von Avitech, einer Initiative für Technologie und Softwareentwicklung.",
      en: "Founded Avitech, a technology and software development initiative.",
    },
    review: true,
  },
  {
    id: "ar-research",
    title: { de: "Forschung: Augmented Reality in der Bildung", en: "Research: Augmented Reality in Education" },
    text: {
      de: "Akademische Arbeit (Bachelorarbeit) zum Einsatz von Augmented Reality im Unterricht.",
      en: "Academic research (bachelor thesis) on using augmented reality in teaching and learning.",
    },
  },
  {
    id: "products",
    title: { de: "Eigenständige Produktentwicklung", en: "Independent product development" },
    text: {
      de: "Mehrere eigene Produkte konzipiert, entwickelt und veröffentlicht – darunter iName (live), Teksi1, OMA, Mizzz und KIS.",
      en: "Designed, built and shipped several products of my own – including iName (live), Teksi1, OMA, Mizzz and KIS.",
    },
  },
  {
    id: "thw",
    title: { de: "Ehrenamt beim THW", en: "Volunteering with THW" },
    text: {
      de: "Bundesfreiwilligendienst (2024–2025) und fortgesetztes Ehrenamt beim Technischen Hilfswerk in Deutschland.",
      en: "Federal volunteer service (2024–2025) and continued volunteering with Germany's Federal Agency for Technical Relief (THW).",
    },
  },
];

// Testimonials from the previous site. Not shown until confirmed (see CONTENT_REVIEW.md).
export const testimonials = [
  { name: "Saifuddin Sepehr", role: "CEO, Microcis", verified: false,
    quote: "Khaled played a key role as UI/UX Designer and Team Lead in our major projects — Maktab, an online learning social media platform, and Anar, an innovative online marketplace. His leadership, creativity, and strong sense of user experience had a lasting impact on our team and the quality of our products." },
  { name: "Sanzar Kakar", role: "Chairman, Moore Afghanistan", verified: false,
    quote: "Khaled consistently demonstrated outstanding integrity, creativity, and a strong work ethic. His dedication and contributions as a UI/UX Designer greatly enhanced our projects in Afghanistan. He is a professional I fully trust and highly recommend." },
  { name: "Said Jawad Saidi", role: "Senior Engineer, Huawei", verified: false,
    quote: "Khaled collaborated with me on my new startup and impressed me with his rare combination of programming and graphic design skills. He is a talented front-end developer with a strong sense of detail and user experience." },
];

export const cvFiles = [
  { id: "ai-en", lang: "en", track: "ai", file: "/assets/cv/Khaled-Mohebi-CV-AI-Software-Engineer-EN.pdf",
    label: { de: "AI Software Engineer – Englisch", en: "AI Software Engineer – English" } },
  { id: "ai-de", lang: "de", track: "ai", file: "/assets/cv/Khaled-Mohebi-Lebenslauf-AI-Software-Engineer-DE.pdf",
    label: { de: "AI Software Engineer – Deutsch", en: "AI Software Engineer – German" } },
  { id: "fs-en", lang: "en", track: "fullstack", file: "/assets/cv/Khaled-Mohebi-CV-Full-Stack-Software-Engineer-EN.pdf",
    label: { de: "Full-Stack Software Engineer – Englisch", en: "Full-Stack Software Engineer – English" } },
  { id: "fs-de", lang: "de", track: "fullstack", file: "/assets/cv/Khaled-Mohebi-Lebenslauf-Full-Stack-Software-Engineer-DE.pdf",
    label: { de: "Full-Stack Software Engineer – Deutsch", en: "Full-Stack Software Engineer – German" } },
];
