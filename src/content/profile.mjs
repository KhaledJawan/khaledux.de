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
  email: "kd.mohebi@gmail.com",
  // CV only (not published on the public website — see DNA.md §5.9).
  phone: "+49 162 7934711",
  drivingLicence: { de: "Führerschein (Klasse B)", en: "Driving licence (category B)" },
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
      "Rund sieben Jahre Erfahrung in der Softwareentwicklung: Ich habe als Android-Entwickler begonnen, war über zwei Jahre Senior Developer und Teamleiter und bin seit April 2023 selbstständig mit Fokus auf KI. Davor über zwei Jahre als UX/UI-Designer in Produktteams. Android-Entwicklung ist seit 2018 eine durchgehende Linie – von meiner ersten Rolle bei Moore Afghanistan bis zur heutigen Arbeit mit Kotlin, Jetpack Compose und Wear OS.",
      "Aktuelle Projekte: KIS, eine KI-gestützte Revenue-Intelligence-Plattform für ein Hotel bei Trier; Mizzz, ein Restaurant-Ökosystem aus fünf Anwendungen mit einem MCP-Server für KI-Assistenten; und Teksi1, eine Mobilitätsplattform mit Fahrgast- und Fahrer-Apps, aktuell im Pilotbetrieb. Ich lebe in Trier, spreche Deutsch auf C1-Niveau und bin offen für eine Festanstellung in Deutschland als AI- oder Full-Stack-Engineer – auch mit Umzug.",
    ],
    en: [
      "I'm a software engineer with a B.Sc. in Computer Science and a background in product design. I like building products end to end: from understanding the problem through the data model and backend to the web or Android app and the AI layer on top.",
      "Roughly seven years in software engineering: I started as an Android developer, spent over two years as a senior developer and team lead, and have been self-employed with an AI focus since April 2023. Before that, over two years as a UX/UI designer in product teams. Android development has been a continuous line since 2018 – from my first role at Moore Afghanistan through today's work with Kotlin, Jetpack Compose and Wear OS.",
      "Current work: KIS, an AI-assisted revenue intelligence platform for a hotel near Trier; Mizzz, a restaurant ecosystem of five applications with an MCP server for AI assistants; and Teksi1, a mobility platform with passenger and driver apps, currently in pilot. I live in Trier, speak German at C1 level, and I'm available for permanent employment in Germany as an AI or full-stack engineer – open to relocation.",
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
      "Generative AI", "Agentic AI", "LLM Integration (OpenAI, Anthropic, Gemini)",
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
    items: ["Android Development", "Kotlin", "Java", "Jetpack Compose", "Wear OS", "Compose Multiplatform", "Flutter", "Dart"],
  },
  {
    id: "data",
    title: { de: "Datenbanken & Infrastruktur", en: "Database & Infrastructure" },
    items: ["PostgreSQL", "PostGIS", "pgvector", "Supabase", "Cloudflare Workers / D1", "Firebase", "MySQL", "SQLite", "Redis", "Docker", "CI/CD", "Vercel", "Cloudflare"],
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
    title: { de: "Selbstständiger Software- und KI-Engineer", en: "Self-employed Software & AI Engineer" },
    org: { de: "Eigene Produkte & B2B-Projekte", en: "Own products & B2B projects" },
    place: { de: "Trier, Deutschland", en: "Trier, Germany" },
    start: "2023-04", end: null,
    summary: {
      de: "Selbstständig tätig: Konzeption, Entwicklung und Betrieb eigener Produkte sowie B2B-Projekte – von der Produktidee über Architektur und Datenmodell bis zu Deployment und Weiterentwicklung.",
      en: "Self-employed: concept, development and operation of my own products and B2B projects – from product idea through architecture and data model to deployment and iteration.",
    },
    bullets: {
      de: [
        "Volle technische Verantwortung von der Architektur bis zum Betrieb: Datenmodell, Backend, Frontend, Android, Deployment.",
        "Mizzz (seit Dez. 2024) — Restaurant-Ökosystem aus fünf Anwendungen: Next.js-Plattform, vier Android-Apps (Kotlin, Jetpack Compose, Wear OS), ein lokaler, offline-fähiger Server und ein MCP-Server, über den ChatGPT und Claude unter Row-Level-Security-Rechten auf Betriebsdaten zugreifen. In Produktion in zwei Restaurants, rund 35 Nutzer:innen; live im App Store und bei Google Play.",
        "KIS (seit Sept. 2026) — Revenue-Intelligence-Plattform für das Hotel Karlsmühle bei Trier: Python/FastAPI, PostgreSQL/PostGIS, SQLAlchemy, Celery/Redis. Laufende Beobachtung der Wettbewerbspreise und ein KI-Copilot mit Freigabe-Workflow: Das Modell schlägt Preisentscheidungen vor, darf sie aber nie selbst ausführen.",
        "Teksi1 (Pilotbetrieb) — Mobilitätsplattform: Fahrgast- und Fahrer-Apps (Kotlin, Jetpack Compose, Hilt), Google Maps, Supabase, Admin-Dashboard; dreisprachig.",
        "LLMs im produktiven Einsatz: RAG, Tool Calling, KI-Agenten, Model Context Protocol; Absicherung gegen Prompt Injection, Evaluation und Monitoring der Antwortqualität.",
      ],
      en: [
        "Full technical ownership from architecture to operations: data model, backend, frontend, Android, deployment.",
        "Mizzz (since Dec 2024) — five-app restaurant ecosystem: Next.js platform, four Android apps (Kotlin, Jetpack Compose, Wear OS), a local offline-capable server, and an MCP server that lets ChatGPT and Claude reach operational data under row-level-security permissions. In production in two restaurants, ~35 users; live on the App Store and Google Play.",
        "KIS (since Sep 2026) — revenue-intelligence platform for Hotel Karlsmühle near Trier: Python/FastAPI, PostgreSQL/PostGIS, SQLAlchemy, Celery/Redis. Continuous competitor rate monitoring and an AI copilot with an approval workflow: the model proposes pricing decisions and is never permitted to execute them.",
        "Teksi1 (pilot) — mobility platform: passenger and driver apps (Kotlin, Jetpack Compose, Hilt), Google Maps, Supabase, admin dashboard; trilingual.",
        "LLMs in production: RAG, tool calling, AI agents, Model Context Protocol; prompt-injection hardening, evaluation and monitoring of answer quality.",
      ],
    },
    cv: true,
  },
  {
    id: "event-planning",
    title: { de: "Eventplanung (Teilzeit)", en: "Event Planning (part-time)" },
    org: { de: "Hotel Nells Park", en: "Hotel Nells Park" },
    place: { de: "Trier, Deutschland", en: "Trier, Germany" },
    start: "2026-03", end: null,
    summary: {
      de: "Planung und Koordination von Konferenzen, Firmenevents und Hochzeiten; in Teilzeit neben meiner selbstständigen Entwicklungstätigkeit.",
      en: "Planning and coordination of conferences, corporate events and weddings; part-time alongside my self-employed engineering work.",
    },
    cv: true, compact: true,
  },
  {
    id: "thw",
    title: { de: "Bundesfreiwilligendienst, Bevölkerungsschutz", en: "Federal Voluntary Service, Civil Protection" },
    org: { de: "Technisches Hilfswerk (THW)", en: "German Federal Agency for Technical Relief (THW)" },
    place: { de: "Trier", en: "Trier, Germany" },
    start: "2024-12", end: "2025-11",
    summary: {
      de: "Einjähriger Bundesfreiwilligendienst im Bevölkerungsschutz: Einsätze, technische Ausbildung, Teamarbeit – seit 2026 ehrenamtlich fortgesetzt. Im selben Monat parallel mit der Entwicklung von Mizzz begonnen.",
      en: "One year of national service in civil protection: deployments, technical training, team operations – continued as a volunteer since 2026. Started building Mizzz in the same month, in parallel.",
    },
    bullets: {
      de: [
        "Einjähriger Bundesfreiwilligendienst im Bevölkerungsschutz: Einsätze, technische Ausbildung, Teamarbeit.",
        "Im selben Monat parallel mit der Entwicklung von Mizzz begonnen.",
      ],
      en: [
        "One year of national service in civil protection: deployments, technical training, team operations.",
        "Started building Mizzz in the same month, in parallel.",
      ],
    },
    cv: true, compact: true,
  },
  {
    id: "microcis",
    title: { de: "Senior Software Developer & Team Lead", en: "Senior Software Developer & Team Lead" },
    org: { de: "Microcis", en: "Microcis" },
    place: { de: "Kabul, Afghanistan (ab 2021 remote)", en: "Kabul, Afghanistan (remote from 2021)" },
    start: "2020-12", end: "2023-03",
    summary: {
      de: "Produkte: Maktab (Lernplattform) und Anar Store (E-Commerce). Senior Developer und technische Leitung des Entwicklungsteams: Implementierung, Code-Reviews, Aufgabenverteilung im Team und Abstimmung der Anforderungen mit der Produktseite.",
      en: "Products: Maktab (education platform) and Anar Store (e-commerce). Senior developer and technical lead of the development team: implementation, code review, task allocation within the team, and requirements alignment with the product side.",
    },
    bullets: {
      de: [
        "Senior Developer und technische Leitung des Entwicklungsteams für zwei Produkte: Maktab (Lernplattform) und Anar Store (E-Commerce).",
        "Implementierung, Code-Reviews, Aufgabenverteilung im Team und Abstimmung der Anforderungen mit der Produktseite.",
      ],
      en: [
        "Senior developer and technical lead of the development team for two products: Maktab (e-learning platform) and Anar Store (e-commerce).",
        "Implementation, code review, task allocation within the team, and requirements alignment with the product side.",
      ],
    },
    cv: true,
  },
  {
    id: "moore",
    title: { de: "Android-Entwickler, später UI/UX Designer", en: "Android Developer, later UI/UX Designer" },
    org: { de: "Moore Afghanistan", en: "Moore Afghanistan" },
    place: { de: "Kabul, Afghanistan", en: "Kabul, Afghanistan" },
    start: "2018-06", end: "2020-12",
    summary: {
      de: "Produkte: Buber Taxi (Mobilität), Hesab Payment App (Fintech) und One.af (Marktplatz), inklusive sicherheitskritischer Zahlungsabläufe. Erstes Jahr als Android-Entwickler, danach vollständig im UX/UI-Design: Flows, Wireframes und High-Fidelity-UI in direkter Zusammenarbeit mit den Entwicklungsteams.",
      en: "Products: Buber Taxi (mobility), Hesab Payment App (fintech) and One.af (marketplace), including security-critical payment flows. First year as an Android developer, then fully in UI/UX design: flows, wireframes and high-fidelity UI, working directly with the development teams.",
    },
    bullets: {
      de: [
        "Erstes Jahr als Android-Entwickler, danach vollständig im UI/UX-Design; Interface-Arbeit war bereits zuvor ein wachsender Teil der Rolle.",
        "Mobile und Web-Interfaces für Buber Taxi (Mobilität), Hesab Payment App (Fintech) und One.af (Marktplatz), inklusive sicherheitskritischer Zahlungsabläufe — Flows, Wireframes und High-Fidelity-UI in direkter Zusammenarbeit mit den Entwicklungsteams.",
      ],
      en: [
        "First year as an Android developer, then fully in UI/UX design; interface work had been a growing part of the role before that.",
        "Mobile and web interfaces for Buber Taxi (mobility), Hesab Payment App (fintech) and One.af (marketplace), including security-critical payment flows — flows, wireframes and high-fidelity UI, working directly with the development teams.",
      ],
    },
    cv: true,
  },
  {
    id: "avicenna-webdev",
    title: { de: "Web-Entwickler (Werkstudent)", en: "Web Developer (working student)" },
    org: { de: "Avicenna University", en: "Avicenna University" },
    place: { de: "Kabul, Afghanistan", en: "Kabul, Afghanistan" },
    start: "2016-06", end: "2018-05",
    summary: {
      de: "Pflege und Ausbau der Universitäts-Website (WordPress) sowie Systemadministration, neben dem Informatikstudium.",
      en: "Maintained and extended the university website (WordPress) and handled system administration, alongside my Computer Science degree.",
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
    cv: true,
  },
];

export const education = [
  {
    id: "era",
    title: { de: "Weiterbildung Generative AI & Agentic AI", en: "Continuing Education: Generative AI & Agentic AI" },
    org: { de: "ERA", en: "ERA" },
    start: "2026-01", startLabel: { de: "2026", en: "2026" }, end: null, endLabel: { de: "2026", en: "2026" }, review: true,
    summary: {
      de: "Schwerpunkte: LLM-Anwendungen, RAG, KI-Agenten und Tool Calling, Model Context Protocol, LangChain, Workflow-Automatisierung.",
      en: "Focus: LLM applications, RAG, AI agents and tool calling, Model Context Protocol, LangChain, workflow automation.",
    },
  },
  {
    id: "mdh",
    title: { de: "Weiterbildung UX/UI Design", en: "Continuing Education: UX/UI Design" },
    org: { de: "Mediadesign Hochschule (mdh), Düsseldorf", en: "Mediadesign University of Applied Sciences (mdh), Düsseldorf" },
    start: "2025-07", end: "2025-12",
    summary: {
      de: "Konzeption, Wireframing, Prototyping, HTML/CSS, Usability-Tests. Zertifikate 2025: Google Foundations of UX Design, Meta Front-End Development.",
      en: "Concept, wireframing, prototyping, HTML/CSS, usability testing. Certificates 2025: Google Foundations of UX Design, Meta Front-End Development.",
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
  { title: { de: "Google – Foundations of UX Design (2025)", en: "Google – Foundations of UX Design (2025)" } },
  { title: { de: "Meta – Front-End Development (2025)", en: "Meta – Front-End Development (2025)" } },
];

// Shown in the CV (from Khaled's own CV).
export const strengths = [
  { de: "Produktdenken", en: "Product thinking" },
  { de: "Problemlösung", en: "Problem solving" },
  { de: "Nutzerzentriertes Design", en: "User-centred design" },
  { de: "KI-Integration", en: "AI integration" },
  { de: "Schnelles Prototyping", en: "Fast prototyping" },
  { de: "Kreatives Denken", en: "Creative thinking" },
];

export const achievements = [
  {
    id: "icpc-national",
    title: { de: "1. Platz – nationaler ICPC-Programmierwettbewerb Afghanistan", en: "1st place – national ICPC programming contest, Afghanistan" },
    text: {
      de: "Sieg beim nationalen Wettbewerb des International Collegiate Programming Contest (ICPC) in Afghanistan.",
      en: "Won the national round of the International Collegiate Programming Contest (ICPC) in Afghanistan.",
    },
    review: true, cv: true,
  },
  {
    id: "icpc-wf",
    title: { de: "ICPC World Finals Moskau 2021 – Team-Coach", en: "ICPC World Finals Moscow 2021 – Team Coach" },
    text: {
      de: "Training und Vorbereitung des ersten afghanischen Universitätsteams, das die Finals erreichte.",
      en: "Trained and prepared the first Afghan university team to reach the finals.",
    },
    cv: true,
  },
  {
    id: "avitech",
    title: { de: "Gründer von Avitech", en: "Founder of Avitech" },
    text: {
      de: "Gründung von Avitech, einer Initiative für Technologie und Softwareentwicklung.",
      en: "Founded Avitech, a technology and software development initiative.",
    },
    review: true, cv: true,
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
      de: "Mehrere eigene Produkte konzipiert und entwickelt; live u. a. iName, Farsi Familie, ATAN PRO, OMA, Mizzz (inkl. MCP-Server) und die KIS-Demo.",
      en: "Designed and built several products of my own; live ones include iName, Farsi Familie, ATAN PRO, OMA, Mizzz (including its MCP server) and the KIS demo.",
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
  { id: "en", lang: "en", file: "/assets/cv/Khaled-Mohebi-CV-EN.pdf", label: { de: "Englisch", en: "English" } },
  { id: "de", lang: "de", file: "/assets/cv/Khaled-Mohebi-Lebenslauf-DE.pdf", label: { de: "Deutsch", en: "German" } },
];
// Old CV file names (still linked elsewhere) → forwarded to the current files.
export const legacyCvFiles = {
  "/assets/cv/Khaled-Mohebi-CV-AI-Software-Engineer-EN.pdf": "/assets/cv/Khaled-Mohebi-CV-EN.pdf",
  "/assets/cv/Khaled-Mohebi-CV-Full-Stack-Software-Engineer-EN.pdf": "/assets/cv/Khaled-Mohebi-CV-EN.pdf",
  "/assets/cv/Khaled-Mohebi-Lebenslauf-AI-Software-Engineer-DE.pdf": "/assets/cv/Khaled-Mohebi-Lebenslauf-DE.pdf",
  "/assets/cv/Khaled-Mohebi-Lebenslauf-Full-Stack-Software-Engineer-DE.pdf": "/assets/cv/Khaled-Mohebi-Lebenslauf-DE.pdf",
};
