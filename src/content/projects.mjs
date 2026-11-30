// Structured project data. Rendered into project cards, case study pages,
// CVs and the AI chat knowledge base.
//
// Status labels (see DNA.md): live | mvp | development | prototype | concept
// Rule: `features.built` lists only functionality verified in code or on the
// live product. Everything else goes into `features.planned` / `roadmap`.

export const STATUS = {
  live: { de: "Live", en: "Live" },
  mvp: { de: "MVP", en: "MVP" },
  development: { de: "In Entwicklung", en: "In Development" },
  prototype: { de: "Prototyp", en: "Prototype" },
  concept: { de: "Konzept", en: "Concept" },
};

export const projects = [
  {
    slug: "kis",
    featured: 1,
    name: "KIS",
    tagline: { de: "KI-gestützte Revenue Intelligence für Hotels", en: "AI Hotel Revenue Intelligence" },
    category: { de: "KI / Hotellerie / SaaS", en: "AI / Hospitality / SaaS" },
    status: "mvp",
    statusNote: {
      de: "Live-Demo / Pilot. Wettbewerbsdaten laufen standardmäßig im Testdaten-Modus; Preisänderungen werden noch nicht an einen Channel Manager übertragen.",
      en: "Live demo / pilot. Competitor data runs in test-data mode by default; price changes are not yet pushed to a channel manager.",
    },
    url: "https://kis.mizzz.net",
    github: null,
    image: "/assets/projects/kis-architecture.png",
    imageKind: "diagram",
    summary: {
      de: "Eine Revenue-Management-Plattform, die Wettbewerbspreise von Hotels beobachtet, Preisverläufe analysiert und Preisentscheidungen mit einem KI-Copilot, Freigabe-Workflows und festen Sicherheitsregeln unterstützt.",
      en: "A revenue management platform that monitors competitor hotel prices, analyses pricing history and supports pricing decisions with an AI copilot, approval workflows and hard safety rules.",
    },
    problem: {
      de: "Kleine und mittlere Hotels prüfen Wettbewerbspreise oft manuell und unregelmäßig. Automatische Preissysteme sind dagegen schwer nachvollziehbar – und ein falscher automatischer Preis kostet direkt Umsatz oder Vertrauen.",
      en: "Small and mid-sized hotels often check competitor prices manually and irregularly. Automated pricing tools, on the other hand, are hard to understand – and a wrong automatic price costs revenue or trust immediately.",
    },
    solution: {
      de: "KIS sammelt Wettbewerbspreise automatisch, bereitet Verlauf und Trends verständlich auf und schlägt Preise vor. Ein „Autopilot“ arbeitet in den Modi Aus, Manuell oder Automatisch – immer innerhalb konfigurierbarer Grenzen, mit Freigabe-Center, Rollback und Not-Aus. Der KI-Copilot bedient dieselbe Oberfläche über klar definierte Werkzeuge, darf aber nichts freigeben oder überschreiben.",
      en: "KIS collects competitor prices automatically, presents history and trends clearly and proposes prices. An “autopilot” runs in off, manual or automatic mode – always inside configurable limits, with an approval center, rollback and emergency stop. The AI copilot drives the same interface through well-defined tools, but is not allowed to approve or override anything.",
    },
    role: {
      de: "Alleinige Konzeption, Architektur, Backend-, Frontend- und KI-Entwicklung, Produkt- und UX-Design sowie Deployment.",
      en: "Sole product concept, architecture, backend, frontend and AI engineering, product/UX design and deployment.",
    },
    architecture: {
      de: [
        "Modularer Monolith in Python/FastAPI mit klar getrennten Modulen (Identität, Markt, Monitoring, Autopilot, Pricing, Ranking, Nachfrage, Agent, Audit).",
        "PostgreSQL 16 mit PostGIS, SQLAlchemy 2 und Alembic; Beobachtungen werden append-only gespeichert, das Audit-Log ist hash-verkettet.",
        "Celery Worker und Beat auf Redis für geplantes Monitoring mit Überlappungsschutz und Retries; Live-Updates über Redis Streams und Server-Sent Events.",
        "Next.js-/React-Frontend; der KI-Copilot nutzt ein Tool-Registry mit strikten Schemas, einen Orchestrator als Zustandsautomaten und einen Grounding-Validator gegen erfundene Zahlen.",
        "Docker Compose; LLM-Anbieter austauschbar (OpenAI oder Anthropic), mit deterministischem Demo-Planer ohne API-Key.",
        "Wettbewerbspreise kommen über einen Adapter aus einer externen Hotelpreis-Daten-API (kein Web-Scraping); die Demo nutzt standardmäßig klar getrennte Testdaten.",
      ],
      en: [
        "Modular monolith in Python/FastAPI with clearly separated modules (identity, market, monitoring, autopilot, pricing, ranking, demand, agent, audit).",
        "PostgreSQL 16 with PostGIS, SQLAlchemy 2 and Alembic; observations are stored append-only and the audit log is hash-chained.",
        "Celery worker and beat on Redis for scheduled monitoring with overlap locks and retries; live updates via Redis Streams and server-sent events.",
        "Next.js/React frontend; the AI copilot uses a tool registry with strict schemas, an orchestrator state machine and a grounding validator that blocks invented numbers.",
        "Docker Compose; swappable LLM provider (OpenAI or Anthropic), with a deterministic demo planner when no API key is set.",
        "Competitor prices come from an external hotel-price data API through an adapter (no web scraping); the demo defaults to clearly separated test data.",
      ],
    },
    stack: ["Python", "FastAPI", "PostgreSQL", "PostGIS", "SQLAlchemy", "Celery", "Redis", "Next.js", "React", "TypeScript", "Tailwind CSS", "ECharts", "OpenAI API", "Anthropic API", "Docker", "Cloudflare Tunnel"],
    features: {
      built: {
        de: [
          "Monitoring von Wettbewerbspreisen mit Preisverlauf, Trends und Sondertagen",
          "Konfigurierbares, geplantes Monitoring mit Überlappungsschutz und Retries",
          "Autopilot mit Modi Aus / Manuell / Automatisch",
          "Freigabe-Center: genehmigen, anpassen, ablehnen, neu validieren; Rollback und Not-Aus",
          "Pricing-Safety-Engine mit festen Grenzen pro Änderung und pro 24 Stunden",
          "Interaktiver KI-Assistent, der Daten liest und Bewertungen starten kann",
          "Revenue-Dashboard mit rollenbasiertem Zugriff",
        ],
        en: [
          "Competitor price monitoring with price history, trends and special days",
          "Configurable scheduled monitoring with overlap locks and retries",
          "Autopilot with off / manual / automatic modes",
          "Approval center: approve, modify, reject, revalidate; rollback and emergency stop",
          "Pricing safety engine with hard limits per change and per 24 hours",
          "Interactive AI assistant that reads data and can start evaluations",
          "Revenue dashboard with role-based access",
        ],
      },
      planned: {
        de: [
          "Produktive Channel-Manager-Anbindung (bisher nur Sandbox-Simulator im Dry-Run)",
          "E-Mail-Benachrichtigungen",
          "Weitere Pricing-Stufen und eine Benutzerverwaltung",
          "Deutsche Benutzeroberfläche",
        ],
        en: [
          "Production channel manager integration (currently a sandbox simulator in dry-run mode)",
          "Email notifications",
          "Further pricing levels and a user administration UI",
          "German user interface",
        ],
      },
    },
    challenges: {
      de: [
        "Automatische Preise sicher machen: deterministische Leitplanken (z. B. max. ±10 € pro automatischer Änderung, mind. 3 vergleichbare Angebote, Daten nicht älter als 12 Stunden).",
        "Klare Grenzen für die KI: Sie darf lesen und Bewertungen anstoßen, aber nicht freigeben, überschreiben, zurückrollen oder stoppen.",
        "Grounding: Antworten des Assistenten werden gegen echte Daten validiert, damit keine Zahlen erfunden werden.",
        "Testdaten und echte Preise strikt trennen und API-Kosten externer Preisquellen gering halten.",
      ],
      en: [
        "Making automatic pricing safe: deterministic guardrails (e.g. max ±€10 per automatic change, at least 3 comparable offers, data no older than 12 hours).",
        "Clear limits for the AI: it may read data and trigger evaluations, but never approve, override, roll back or stop.",
        "Grounding: assistant answers are validated against real data so it cannot invent numbers.",
        "Keeping test data strictly separate from real prices and keeping external price-API costs low.",
      ],
    },
    roadmap: {
      de: ["Produktive Channel-Manager-Integration mit Freigabe-Workflow", "Echte Wettbewerbsdaten im Pilotbetrieb", "Mehrsprachige Oberfläche (Deutsch)"],
      en: ["Production channel manager integration behind the approval workflow", "Real competitor data in pilot operation", "Multilingual interface (German)"],
    },
  },
  {
    slug: "mizzz",
    featured: 2,
    name: "Mizzz",
    tagline: { de: "Plattform für Restaurant-Management", en: "Restaurant Management Platform" },
    category: { de: "SaaS / Full-Stack / KI-Integration", en: "SaaS / Full-Stack / AI Integration" },
    status: "mvp",
    statusNote: {
      de: "Website und Web-Plattform sind live; der lokale On-Premise-Server ist in Entwicklung (macOS weitgehend fertig, Windows offen).",
      en: "Website and web platform are live; the on-premise local server is in development (macOS largely done, Windows pending).",
    },
    url: "https://www.mizzz.net",
    github: null,
    image: "/assets/projects/mizzz.webp",
    summary: {
      de: "Ein digitales Ökosystem für Restaurants, Cafés, Bars und Event-Locations: Mizzz für Inhaber und Management, Timz für das Team und Orderz für den Service – verbunden über ein gemeinsames Backend.",
      en: "A digital ecosystem for restaurants, cafés, bars and event venues: Mizzz for owners and managers, Timz for staff and Orderz for the floor – connected through one shared backend.",
    },
    problem: {
      de: "Restaurants arbeiten oft mit vielen getrennten Werkzeugen für Speisekarte, Dienstplan, Bestellungen, Bestand und Abrechnung. Fällt das Internet aus, steht im schlimmsten Fall der Betrieb.",
      en: "Restaurants often juggle separate tools for menus, staff rotas, orders, stock and reporting. When the internet goes down, operations can stop entirely.",
    },
    solution: {
      de: "Eine Plattform mit gemeinsamem Datenmodell auf Supabase: öffentliche Restaurantseiten, QR-Bestellung am Tisch, Reservierungen, Speisekarten, Bestand und Tagesabschlüsse. Ein lokaler Server im Restaurant übernimmt bei Bedarf den Betrieb offline und synchronisiert Verkäufe, sobald wieder Internet verfügbar ist.",
      en: "One platform with a shared data model on Supabase: public restaurant pages, table QR ordering, bookings, menus, stock and closing reports. A local server in the restaurant can take over operations offline and syncs sales back once the internet is available again.",
    },
    role: {
      de: "Alleinige Produktentwicklung: Datenmodell, Supabase-Backend, Web-App, lokaler Server, UX/UI-Design.",
      en: "Sole product development: data model, Supabase backend, web app, local server, UX/UI design.",
    },
    architecture: {
      de: [
        "Supabase (PostgreSQL) als Cloud-Backend mit Row-Level-Security, Realtime und serverseitiger Geschäftstag-Logik.",
        "Next.js-/React-Web-App für öffentliche Restaurantseiten, QR-Bestellung, Buchung, Gäste-Check-in und ein Hotel-Modul.",
        "Lokaler Server (Rust, axum, SQLite in einer Tauri-2-Desktop-App): erzeugt sein Schema aus dem Supabase-Schema, spricht dieselben Protokolle wie Supabase und bildet Zahlungs-, Küchen-, Tisch-, Bestands- und Report-Logik nach.",
        "Synchronisation der Verkäufe in die Cloud mit Schutz gegen Doppelbuchungen.",
        "Zum Ökosystem gehören laut mizzz.net die Apps Timz (Team, Schichten) und Orderz (Service/Bestellungen); deren Funktionsumfang ist hier nicht im Detail dokumentiert.",
      ],
      en: [
        "Supabase (PostgreSQL) as cloud backend with row-level security, realtime and server-side business-day logic.",
        "Next.js/React web app for public restaurant pages, QR ordering, booking, guest check-in and a hotel module.",
        "Local server (Rust, axum, SQLite in a Tauri 2 desktop app): generates its schema from the Supabase schema, speaks the same protocols as Supabase and mirrors payment, kitchen, table, stock and report logic.",
        "Sales are synced to the cloud with safeguards against double counting.",
        "According to mizzz.net the ecosystem also includes the Timz app (team, shifts) and the Orderz app (floor ordering); their detailed feature sets are not documented here.",
      ],
    },
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL", "Rust", "Tauri", "SQLite", "WebSockets", "Vitest", "GitHub Actions"],
    features: {
      built: {
        de: [
          "Speisekarten-Management und öffentliche Restaurantseiten",
          "QR-Bestellung am Tisch, Küche und Tische",
          "Verkäufe, Tagesabschlüsse und Reports",
          "Bestandszähler pro Artikel mit Bewegungsprotokoll",
          "Reservierungen und Gäste-Check-in",
          "Lokaler Offline-Server mit Synchronisation (macOS)",
        ],
        en: [
          "Menu management and public restaurant pages",
          "Table QR ordering, kitchen and table management",
          "Sales, closing reports and analytics",
          "Per-item stock counters with a movement log",
          "Bookings and guest check-in",
          "Offline local server with sync (macOS)",
        ],
      },
      planned: {
        de: [
          "MCP-Server für KI-gestützten Zugriff auf Restaurantdaten",
          "KI-Assistenten für Team und Gäste",
          "Vollständige Lagerverwaltung",
          "Windows-Version des lokalen Servers",
        ],
        en: [
          "MCP server for AI-powered access to restaurant data",
          "AI assistants for staff and guests",
          "Full inventory management",
          "Windows version of the local server",
        ],
      },
    },
    challenges: {
      de: [
        "Dieselbe Geschäftslogik identisch in der Cloud (Supabase) und lokal (Rust) ausführen.",
        "Synchronisation ohne doppelt gezählte Verkäufe und Schutzmechanismen, solange der lokale Server die Kontrolle hat.",
        "Verschlüsselte Backups, Schema-Versionsprüfung und Offline-Anmeldung von Geräten.",
      ],
      en: [
        "Running the same business logic identically in the cloud (Supabase) and on-premise (Rust).",
        "Syncing without double-counted sales, with guards while the local server is in charge.",
        "Encrypted backups, schema version guards and offline device sign-in.",
      ],
    },
    roadmap: {
      de: ["MCP-Server und KI-Zugriff auf Restaurantdaten", "Windows-Unterstützung für den lokalen Server", "Vollständige Lagerverwaltung"],
      en: ["MCP server and AI access to restaurant data", "Windows support for the local server", "Full inventory management"],
    },
  },
  {
    slug: "teksi1",
    featured: 3,
    name: "Teksi1",
    tagline: { de: "Mobilitätsplattform für Afghanistan", en: "Mobility Platform for Afghanistan" },
    category: { de: "Mobile / Mobilität / Geodaten", en: "Mobile / Mobility / Geospatial" },
    status: "mvp",
    statusNote: {
      de: "Website live, Android-Fahrer-App in Version 1.0; Zahlungen und Fahrerfreigabe laufen noch im Demo-Modus.",
      en: "Website live, Android driver app at version 1.0; payments and driver approval still run in demo mode.",
    },
    url: "https://teksi1.com",
    github: null,
    image: "/assets/projects/teksi1.webp",
    summary: {
      de: "Eine digitale Mobilitätsplattform für Afghanistan: Fahrten zu fairen, vorab sichtbaren Preisen, Abholung am Flughafen, Mietwagen und geteilte Fahrten – auf Englisch, Dari und Paschtu.",
      en: "A digital mobility platform for Afghanistan: rides at fair, upfront prices, airport pickup, car rental and trip sharing – in English, Dari and Pashto.",
    },
    problem: {
      de: "In Kabul werden Taxipreise meist am Fenster verhandelt; Fahrgäste kennen den Preis vorher nicht, und Fahrer haben kaum digitale Werkzeuge. Lokale Anforderungen wie Rechts-nach-links-Schrift, afghanischer Kalender und Barzahlung werden von internationalen Apps schlecht abgedeckt.",
      en: "In Kabul, taxi fares are usually negotiated at the window; riders don't know the price in advance and drivers have few digital tools. Local needs such as right-to-left scripts, the Afghan calendar and cash payment are poorly served by international apps.",
    },
    solution: {
      de: "Fahrgäste sehen den Preis vor der Anfrage; Fahrer in der Nähe können annehmen oder ein Gegenangebot machen. Eine native Android-Fahrer-App mit Live-Standort, Dokumentenprüfung und Fahrtablauf mit PIN sowie ein Dashboard für Vermietungsfirmen.",
      en: "Riders see the price before they request; nearby drivers can accept or counter-offer. A native Android driver app with live location, document review and a PIN-secured ride flow, plus a dashboard for rental companies.",
    },
    role: {
      de: "Produktkonzept, UX/UI-Design und native Android-Entwicklung der Fahrer-App sowie Backend auf Supabase.",
      en: "Product concept, UX/UI design and native Android development of the driver app, plus the Supabase backend.",
    },
    architecture: {
      de: [
        "Native Android-App in Kotlin mit Jetpack Compose, Material 3 und Hilt.",
        "Supabase (Auth, Postgres, Realtime, Storage) als gemeinsames Backend für Fahrer- und Fahrgast-App.",
        "Foreground-Location-Service mit gedrosselten Positions-Updates; Karten mit Google Maps Compose.",
        "Finanzlogik hinter Repository-Interfaces, aktuell mit Mock-Service.",
      ],
      en: [
        "Native Android app in Kotlin with Jetpack Compose, Material 3 and Hilt.",
        "Supabase (auth, Postgres, realtime, storage) as the shared backend for driver and rider apps.",
        "Foreground location service with throttled position updates; maps via Google Maps Compose.",
        "Finance logic behind repository interfaces, currently backed by a mock service.",
      ],
    },
    stack: ["Kotlin", "Jetpack Compose", "Material 3", "Hilt", "Google Maps", "Supabase", "Ktor", "Android"],
    features: {
      built: {
        de: [
          "Anmeldung (Google, Apple) und Registrierung mit Fahrzeugkatalog",
          "Dokumenten-Upload mit Prüfstatus",
          "Live-Fahrtanfragen mit Gegenangeboten zum Fahrpreis",
          "Fahrtablauf mit PIN, Bewertungen und Problemmeldungen",
          "Einnahmen-Übersicht und Dashboard für Mietwagenfirmen",
          "Rechts-nach-links-Layout für Dari und Paschtu",
        ],
        en: [
          "Sign-in (Google, Apple) and registration with a car catalogue",
          "Document upload with review states",
          "Live ride requests with fare counter-offers",
          "PIN-secured ride flow, ratings and problem reports",
          "Earnings screens and a dashboard for rental companies",
          "Right-to-left layout for Dari and Pashto",
        ],
      },
      planned: {
        de: ["Echte Zahlungen und Wallet-Anbindung", "SMS-Versand", "In-App-Navigation", "Manuelle Fahrerprüfung durch das Team"],
        en: ["Real payments and wallet integration", "SMS delivery", "In-app navigation", "Manual driver review by staff"],
      },
    },
    challenges: {
      de: [
        "Zuverlässige GPS-Updates trotz Hintergrund-Einschränkungen von Android bei geringem Akku- und Datenverbrauch.",
        "Rechts-nach-links-Schrift und afghanischer Kalender; eigens ergänzte Glyphe für das Afghani-Zeichen in den Schriften.",
        "Zustandsautomat für Provision und Aktivierung, abgesichert durch Unit-Tests.",
      ],
      en: [
        "Reliable GPS updates despite Android background limits, with low battery and data usage.",
        "Right-to-left scripts and the Afghan calendar; a custom Afghani-sign glyph added to the fonts.",
        "A state machine for commission and activation, covered by unit tests.",
      ],
    },
    roadmap: {
      de: ["Echte Zahlungen", "Navigation in der App", "Prüfprozess für Fahrer"],
      en: ["Real payments", "In-app navigation", "Driver review workflow"],
    },
  },
  {
    slug: "open-map-afghanistan",
    name: "Open Map Afghanistan",
    tagline: { de: "Digitale Adressen und Karten für Kabul", en: "Digital addresses and mapping for Kabul" },
    category: { de: "Geodaten / Data Engineering", en: "Geospatial / Data Engineering" },
    status: "mvp",
    statusNote: { de: "Live-Testumgebung.", en: "Live test environment." },
    url: "https://oma.teksi1.com",
    github: null,
    image: "/assets/projects/oma.webp",
    summary: {
      de: "Eine Community-Plattform für digitale Adressen in Kabul: Orte finden, eigene Adressen teilen und Straßen gemeinsam benennen – auf Basis von 34.396 Straßensegmenten aus OpenStreetMap.",
      en: "A community platform for digital addresses in Kabul: find places, share your address and name streets together – built on 34,396 road segments from OpenStreetMap.",
    },
    problem: {
      de: "Viele Straßen in Kabul haben keine offiziellen Namen oder Hausnummern. Das erschwert Lieferungen, Fahrdienste und Notfalleinsätze.",
      en: "Many streets in Kabul have no official names or house numbers, which makes deliveries, ride-hailing and emergency response difficult.",
    },
    solution: {
      de: "Digitale Adresscodes für Personen, Unternehmen und öffentliche Orte, strukturierte Adressen und eine moderierte Straßenbenennung durch die Community – mit einer versionierten API, die auch Teksi1 nutzt.",
      en: "Digital address codes for people, businesses and public places, structured addresses and moderated community street naming – with a versioned API that Teksi1 also uses.",
    },
    role: {
      de: "Konzept, Datenimport und -modellierung, Backend, Frontend und API.",
      en: "Concept, data import and modelling, backend, frontend and API.",
    },
    architecture: {
      de: [
        "Next.js mit MapLibre GL; Vektor-Tiles direkt aus PostGIS.",
        "Supabase (PostgreSQL 17, PostGIS, pg_trgm); alle Schreibzugriffe über Datenbankfunktionen, Row-Level-Security auf jeder Tabelle.",
        "Versionierte /api/v1 mit API-Keys, Scopes und Rate-Limits; Datenbanktests für jede Migration.",
        "KI-Vorschläge über die OpenAI Responses API mit striktem JSON-Schema, serverseitig, mit Budget und Cache.",
      ],
      en: [
        "Next.js with MapLibre GL; vector tiles served directly from PostGIS.",
        "Supabase (PostgreSQL 17, PostGIS, pg_trgm); every write goes through a database function, row-level security on every table.",
        "Versioned /api/v1 with API keys, scopes and rate limits; database tests for every migration.",
        "AI suggestions via the OpenAI Responses API with strict JSON schema, server-side, with a budget and cache.",
      ],
    },
    stack: ["Next.js", "React", "MapLibre GL", "PostGIS", "PostgreSQL", "Supabase", "Zod", "OpenAI API", "OpenStreetMap", "Vercel"],
    features: {
      built: {
        de: [
          "Import von 34.396 Kabuler Straßensegmenten aus OpenStreetMap (Stand 29.10.2026, ODbL)",
          "Digitale Adresscodes und strukturierte Adressen",
          "Straßenbenennung durch die Community mit gewichteter Abstimmung und Manipulationsschutz",
          "Moderation mit exaktem Rückgängigmachen",
          "Regelbasierte Qualitätsbewertung von 0 bis 100 und KI-Vorschläge",
          "Suche über Dari, Paschtu und lateinische Schrift hinweg",
        ],
        en: [
          "Import of 34,396 Kabul road segments from OpenStreetMap (as of 2026-10-29, ODbL)",
          "Digital address codes and structured addresses",
          "Community street naming with weighted voting and anti-manipulation checks",
          "Moderation with exact revert",
          "Rule-based 0–100 quality scoring and AI suggestions",
          "Search across Dari, Pashto and Latin script",
        ],
      },
      planned: { de: ["Weitere Städte"], en: ["More cities"] },
    },
    challenges: {
      de: ["Normalisierung von Namen über drei Schriftsysteme", "Private Adressen privat halten", "Erkennung manipulierter Abstimmungen"],
      en: ["Normalising names across three scripts", "Keeping private addresses private", "Detecting manipulated votes"],
    },
    roadmap: { de: ["Ausweitung auf weitere Städte"], en: ["Expansion to more cities"] },
  },
  {
    slug: "wordsmap",
    name: "WordsMap",
    tagline: { de: "Mehrsprachige Sprachlern-App", en: "Multilingual language-learning app" },
    category: { de: "Mobile / Bildung", en: "Mobile / Education" },
    status: "live",
    statusNote: {
      de: "Für Android und iOS veröffentlicht (laut Projekt-Repository).",
      en: "Published for Android and iOS (according to the project repository).",
    },
    url: null,
    github: "https://github.com/KhaledJawan/words-map",
    image: null,
    summary: {
      de: "Deutsch lernen von A1 bis C1 mit Erklärungen auf Englisch, Dari oder Paschtu: über 3.600 Wörter mit Bedeutungen, Verbtabellen, Grammatiklektionen, Lesetexten und täglichen Karteikarten.",
      en: "Learn German from A1 to C1 with explanations in English, Dari or Pashto: 3,600+ words with meanings, verb tables, grammar lessons, reading texts and daily flashcards.",
    },
    role: { de: "Konzept, UX/UI-Design und Entwicklung.", en: "Concept, UX/UI design and development." },
    architecture: {
      de: [
        "Kotlin Multiplatform mit Compose Multiplatform – eine gemeinsame Codebasis für Android und iOS.",
        "Inhalte (Wörter, Grammatik, Lesetexte) als Ressourcen im gemeinsamen Modul; Tools zum Pflegen der Inhalte.",
        "Cloudflare Worker für Update-Hinweise; frühere Version in Flutter.",
      ],
      en: [
        "Kotlin Multiplatform with Compose Multiplatform – one shared codebase for Android and iOS.",
        "Content (words, grammar, reading texts) bundled as resources in the shared module; tooling for content updates.",
        "Cloudflare Worker for update notices; an earlier version was built in Flutter.",
      ],
    },
    stack: ["Kotlin", "Kotlin Multiplatform", "Compose Multiplatform", "Android", "iOS", "Cloudflare Workers"],
    features: {
      built: {
        de: ["Über 3.600 Wörter von A1 bis C1", "Erklärungen auf Englisch, Dari und Paschtu", "Verbtabellen, Grammatik und Lesetexte", "Tägliche Karteikarten und Erinnerungen"],
        en: ["3,600+ words from A1 to C1", "Explanations in English, Dari and Pashto", "Verb tables, grammar and reading texts", "Daily flashcards and reminders"],
      },
      planned: { de: [], en: [] },
    },
  },
  {
    slug: "iname",
    name: "iName",
    tagline: { de: "Business-Profil & Online-Buchung", en: "Business Identity & Booking" },
    category: { de: "SaaS / Buchung / Full-Stack", en: "SaaS / Booking / Full-Stack" },
    status: "live",
    statusNote: {
      de: "Live seit November 2026 (frühe Phase, zunächst für Barbershops und Friseursalons).",
      en: "Live since November 2026 (early stage, starting with barbershops and hair salons).",
    },
    url: "https://iname.app",
    github: null,
    image: "/assets/projects/iname.webp",
    summary: {
      de: "Eine mobile-first SaaS-Plattform: Unternehmen erhalten eine eigene Seite unter iname.app/name mit Leistungen, Team, Öffnungszeiten, Bewertungen und Online-Terminbuchung.",
      en: "A mobile-first SaaS platform: businesses get their own page at iname.app/name with services, team, opening hours, reviews and online appointment booking.",
    },
    role: { de: "Alleinige Konzeption, Design und Full-Stack-Entwicklung.", en: "Sole concept, design and full-stack development." },
    architecture: {
      de: [
        "Next.js, React und Tailwind CSS auf Vercel; Supabase (Postgres, Auth, Storage) mit Row-Level-Security.",
        "Mandantenfähig: ein öffentliches Profil pro Unternehmen; öffentlicher Zugriff nur über Datenbankfunktionen.",
        "Doppelbuchungen werden durch einen Exclusion-Constraint in der Datenbank verhindert.",
      ],
      en: [
        "Next.js, React and Tailwind CSS on Vercel; Supabase (Postgres, auth, storage) with row-level security.",
        "Multi-tenant: one public profile per business; public access only through database functions.",
        "Double bookings are prevented by an exclusion constraint in the database.",
      ],
    },
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL", "Zod", "Vercel"],
    features: {
      built: {
        de: [
          "Anpassbares Business-Profil mit Leistungen, Team und Öffnungszeiten",
          "Terminbuchung mit mitarbeiterspezifischer Verfügbarkeit und Leistungsdauer",
          "Bewertungen und Social-Media-/Kontakt-Links",
          "Dashboard: Termine, Kalender, Kunden, Nachrichten, Team, Analysen",
        ],
        en: [
          "Customisable business profile with services, team and opening hours",
          "Appointment booking with employee-specific availability and service durations",
          "Reviews and social/contact links",
          "Dashboard: appointments, calendar, customers, messages, team, analytics",
        ],
      },
      planned: { de: ["Produktiver E-Mail-Versand"], en: ["Production email delivery"] },
    },
    challenges: {
      de: ["Verfügbarkeit = Öffnungszeiten ∩ Mitarbeiterzeiten − Ausnahmen − Termine, inklusive Puffer und Zeitumstellung", "Getestete parallele Buchungen und Mandantenisolation"],
      en: ["Availability = shop hours ∩ employee hours − exceptions − appointments, including buffers and daylight saving", "Tested concurrent bookings and tenant isolation"],
    },
  },
  {
    slug: "jobx",
    name: "JobX",
    tagline: { de: "Persönliche, intelligente Jobsuche", en: "Personal intelligent job discovery" },
    category: { de: "KI / Suche / Automatisierung", en: "AI / Search / Automation" },
    status: "concept",
    url: null, github: null, image: null,
    summary: {
      de: "Eine persönliche Plattform, die Stellenangebote aus mehreren Quellen bündelt und mit KI-Unterstützung zu Profil und Suchbegriffen passende Stellen findet.",
      en: "A personal platform that aggregates job listings from several sources and uses AI assistance to match them to a profile and search keywords.",
    },
    features: {
      built: { de: [], en: [] },
      planned: {
        de: ["Stichwortbasierte Jobsuche", "KI-gestütztes Matching", "Bündelung von Stelleninformationen", "Anbindung externer Jobportale", "Personalisierte Filter"],
        en: ["Keyword-based job discovery", "AI-assisted job matching", "Job information aggregation", "External job platform integration", "Personalised search filters"],
      },
    },
    stack: [],
  },
  {
    slug: "kabultehran",
    name: "KabulTehran",
    tagline: { de: "Online-Bestellung für Lieferung & Abholung", en: "Food ordering for delivery & takeaway" },
    category: { de: "E-Commerce / FoodTech", en: "E-Commerce / FoodTech" },
    status: "concept",
    url: null, github: null, image: null,
    summary: {
      de: "Eine digitale Bestellplattform für Lieferung und Abholung mit interaktiver Speisekarte, Treuepunkten und Admin-Dashboard.",
      en: "A digital ordering platform for delivery and takeaway with an interactive menu, loyalty points and an admin dashboard.",
    },
    features: {
      built: { de: [], en: [] },
      planned: {
        de: ["Interaktive Speisekarte", "Produktvarianten und Extras", "Kundenkonten", "Bestellverwaltung", "Treuepunkte, Rabatte und Prämien", "Admin-Dashboard"],
        en: ["Interactive food menu", "Product customisation and add-ons", "Customer accounts", "Order management", "Loyalty points, discounts and rewards", "Business administration dashboard"],
      },
    },
    stack: [],
  },
  {
    slug: "awaza",
    name: "Awaza",
    tagline: { de: "Event- und Hochzeitsplanung", en: "Event & wedding management" },
    category: { de: "EventTech / SaaS", en: "EventTech / SaaS" },
    status: "concept",
    url: null, github: null, image: null,
    summary: {
      de: "Eine digitale Plattform, die die Organisation von Events und Hochzeiten vereinfacht.",
      en: "A digital platform that simplifies organising events and weddings.",
    },
    features: { built: { de: [], en: [] }, planned: { de: [], en: [] } },
    stack: [],
  },
];
