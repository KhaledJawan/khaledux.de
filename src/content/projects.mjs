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
    stack: [
      "Python",
      "FastAPI",
      "PostgreSQL",
      "PostGIS",
      "SQLAlchemy",
      "Celery",
      "Redis",
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "ECharts",
      "OpenAI API",
      "Anthropic API",
      "Docker",
      "Cloudflare Tunnel",
    ],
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
      de: [
        "Produktive Channel-Manager-Integration mit Freigabe-Workflow",
        "Echte Wettbewerbsdaten im Pilotbetrieb",
        "Mehrsprachige Oberfläche (Deutsch)",
      ],
      en: [
        "Production channel manager integration behind the approval workflow",
        "Real competitor data in pilot operation",
        "Multilingual interface (German)",
      ],
    },
  },
  {
    slug: "mizzz",
    featured: 2,
    name: "Mizzz",
    tagline: { de: "Restaurant-Plattform & App-Ökosystem", en: "Restaurant Platform & App Ecosystem" },
    category: {
      de: "SaaS / Full-Stack / Mobile / KI-Integration",
      en: "SaaS / Full-Stack / Mobile / AI Integration",
    },
    status: "mvp",
    statusNote: {
      de: "Website, Web-App und MCP-Server sind live; die Manager-App Mizzz und die Team-App Timz sind im App Store (iOS) erhältlich; Mizzz, Timz und Orderz laufen bei Google Play im geschlossenen Test. Orderz Watch ist noch nicht veröffentlicht; der lokale Server ist in Entwicklung.",
      en: "Website, web app and MCP server are live; the Mizzz manager app and the Timz staff app are available on the App Store (iOS); Mizzz, Timz and Orderz are in closed testing on Google Play. Orderz Watch is not yet published; the local server is in development.",
    },
    apps: [
      { name: "Mizzz – Restaurant Management", appStore: "https://apps.apple.com/app/id6836662195", googlePlayTest: "https://play.google.com/apps/testing/dev.nefrin.mizzz" },
      { name: "Timz pro", appStore: "https://apps.apple.com/app/id6835881442", googlePlayTest: "https://play.google.com/apps/testing/dev.nefrin.timz" },
      { name: "Orderz", googlePlayTest: "https://play.google.com/apps/testing/dev.nefrin.orderz" },
    ],
    url: "https://www.mizzz.net",
    github: null,
    image: "/assets/projects/mizzz.webp",
    summary: {
      de: "Ein Ökosystem für Restaurants, Cafés, Bars und Event-Locations: Web-Plattform und Manager-App, native Mobile-Apps für Management, Team (Timz), Service (Orderz) und Smartwatch (Orderz Watch), ein lokaler Offline-Server und ein MCP-Server, über den ChatGPT oder Claude sicher auf Restaurantdaten zugreifen – alles auf einem gemeinsamen Backend.",
      en: "An ecosystem for restaurants, cafés, bars and event venues: web platform and manager app, native mobile apps for management, staff (Timz), floor service (Orderz) and smartwatch (Orderz Watch), an offline local server, and an MCP server that lets ChatGPT or Claude access restaurant data safely – all on one shared backend.",
    },
    problem: {
      de: "Restaurants arbeiten oft mit vielen getrennten Werkzeugen für Speisekarte, Dienstplan, Bestellungen, Bestand und Abrechnung. Fällt das Internet aus, steht im schlimmsten Fall der Betrieb – und KI-Assistenten kommen an die eigenen Betriebsdaten gar nicht heran.",
      en: "Restaurants juggle separate tools for menus, staff rotas, orders, stock and reporting. When the internet goes down, operations can stop – and AI assistants can't reach the restaurant's own data at all.",
    },
    solution: {
      de: "Ein gemeinsames Datenmodell auf Supabase mit Row-Level-Security, auf dem jede Rolle ihre eigene App bekommt: Inhaber und Manager (Web + Android), Team (Timz), Service (Orderz + Wear-OS-Uhr) und Gäste (öffentliche Restaurantseite, QR-Bestellung). Ein lokaler Server hält den Betrieb offline am Laufen, und ein MCP-Server macht Speisekarte, Bestand, Umsätze und Teamzeiten für KI-Assistenten nutzbar – mit denselben Berechtigungen wie in der App.",
      en: "One shared data model on Supabase with row-level security, with a dedicated app per role: owners and managers (web + Android), staff (Timz), floor service (Orderz + Wear OS watch) and guests (public restaurant page, QR ordering). A local server keeps operations running offline, and an MCP server makes menus, stock, sales and team hours available to AI assistants – with the same permissions as in the app.",
    },
    role: {
      de: "Alleinige Produktentwicklung: Datenmodell und Backend, Web-Apps, alle Android-Apps, Wear-OS-App, lokaler Server, MCP-Server und UX/UI-Design.",
      en: "Sole product development: data model and backend, web apps, all Android apps, the Wear OS app, local server, MCP server and UX/UI design.",
    },
    architecture: {
      de: [
        "Ein Supabase-Projekt (PostgreSQL, Auth, Realtime, Storage, Edge Functions) für alle Apps; Regeln liegen in Datenbankfunktionen und Row-Level-Security.",
        "Web: Marketing-Seite mit öffentlichen Restaurantseiten und QR-Bestellung sowie eine eigene Manager-Web-App (Next.js, React, Tailwind).",
        "Native Android-Apps in Kotlin und Jetpack Compose: Mizzz (Management), Timz (Schichten, Zeiterfassung per QR), Orderz (Tischplan in Echtzeit, Bestellungen, Rechnung, Tagesabschluss) und Orderz Watch (Wear OS, Kopplung per Code, Offline-Warteschlange).",
        "MCP-Server (TypeScript, Express, MCP SDK) mit eigenem OAuth-2.1-Autorisierungsserver (PKCE, Scopes pro Bereich, Token-Rotation); er arbeitet als angemeldete Person über die Supabase-API und wiederverwendet die Geschäftsregeln der Apps.",
        "Lokaler Server (Rust, axum, SQLite in einer Tauri-2-App), der Supabase-Protokolle nachbildet und Verkäufe ohne Doppelzählung synchronisiert.",
      ],
      en: [
        "One Supabase project (PostgreSQL, auth, realtime, storage, edge functions) for every app; rules live in database functions and row-level security.",
        "Web: marketing site with public restaurant pages and QR ordering, plus a separate manager web app (Next.js, React, Tailwind).",
        "Native Android apps in Kotlin and Jetpack Compose: Mizzz (management), Timz (shifts, QR clock-in), Orderz (real-time floor plan, ordering, bills, end-of-day close) and Orderz Watch (Wear OS, pairing by code, offline action queue).",
        "MCP server (TypeScript, Express, MCP SDK) with its own OAuth 2.1 authorization server (PKCE, per-area scopes, token rotation); it acts as the signed-in person through the Supabase API and reuses the apps' business rules.",
        "Local server (Rust, axum, SQLite in a Tauri 2 app) that mirrors Supabase protocols and syncs sales without double counting.",
      ],
    },
    stack: [
      "Kotlin",
      "Jetpack Compose",
      "Wear OS",
      "Next.js",
      "React",
      "TypeScript",
      "Supabase",
      "PostgreSQL",
      "pgvector",
      "MCP",
      "OAuth 2.1",
      "Rust",
      "Tauri",
      "SQLite",
    ],
    features: {
      built: {
        de: [
          "Speisekarten, öffentliche Restaurantseiten und QR-Bestellung am Tisch",
          "Echtzeit-Tischplan, Bestellungen, Rechnungen und Tagesabschluss (Orderz)",
          "Schichtplan, Teams, Aufgaben und QR-Zeiterfassung (Timz)",
          "Wear-OS-App für den Service mit Haptik-Hinweisen und Offline-Warteschlange",
          "Umsatz-Dashboard, Bestand mit Warnungen, Reservierungen und CSV-Reports (Manager-Apps)",
          "MCP-Server live: Speisekarte, Bestand, Umsätze, Team und Arbeitszeiten für ChatGPT, Claude und andere MCP-Clients (lesend)",
          "Lokaler Offline-Server mit Synchronisation (macOS)",
        ],
        en: [
          "Menus, public restaurant pages and table QR ordering",
          "Real-time floor plan, ordering, bills and end-of-day close (Orderz)",
          "Shift planning, teams, tasks and QR clock-in (Timz)",
          "Wear OS app for floor staff with haptic alerts and an offline action queue",
          "Sales dashboard, stock with alerts, reservations and CSV reports (manager apps)",
          "Live MCP server: menus, stock, sales, team and working hours for ChatGPT, Claude and other MCP clients (read access)",
          "Offline local server with sync (macOS)",
        ],
      },
      planned: {
        de: [
          "Speisekarten-Änderungen über KI-Assistenten (gebaut, mit Bestätigung durch den Inhaber, aber noch deaktiviert)",
          "Veröffentlichung der Android-Apps in Stores",
          "Windows-Version des lokalen Servers",
        ],
        en: [
          "Menu changes through AI assistants (built, with owner confirmation, but not yet enabled)",
          "Store release of the Android apps",
          "Windows version of the local server",
        ],
      },
    },
    challenges: {
      de: [
        "Sichere KI-Anbindung: KI-Assistenten bekommen nur die Rechte, die der Inhaber pro Bereich freigibt; jeder Tool-Aufruf prüft Token, Restaurant und Rolle live.",
        "Ein Backend für fünf Apps und drei Plattformen (Web, Android, Wear OS) – mit App-übergreifender Anmeldung (PKCE-Übergabe von Timz an Orderz).",
        "Dieselbe Geschäftslogik in der Cloud und offline im lokalen Server, ohne doppelt gezählte Verkäufe.",
      ],
      en: [
        "Safe AI access: assistants only get the permissions the owner grants per area; every tool call checks token, restaurant and role live.",
        "One backend for five apps on three platforms (web, Android, Wear OS) – with cross-app sign-in (a PKCE handoff from Timz to Orderz).",
        "The same business logic in the cloud and offline in the local server, without double-counted sales.",
      ],
    },
    roadmap: {
      de: [
        "KI-Assistenten im MCP-Server anbinden und Schreibzugriffe mit Bestätigung freischalten",
        "Store-Veröffentlichung der Android-Apps",
        "Windows-Unterstützung für den lokalen Server",
      ],
      en: [
        "Connect AI assistants to the MCP server and enable confirmed write access",
        "Store release of the Android apps",
        "Windows support for the local server",
      ],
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
      de: "Website live; die Fahrgast-App (Teksi) und die Fahrer-App (Teksi1) sind im App Store (iOS) erhältlich und bei Google Play im geschlossenen Test. Bezahlt wird bar; Online-Zahlungen laufen noch im Demo-Modus.",
      en: "Website live; the rider app (Teksi) and the driver app (Teksi1) are available on the App Store (iOS) and in closed testing on Google Play. Rides are paid in cash; online payments still run in demo mode.",
    },
    apps: [
      { name: { de: "Teksi – Fahrgast-App", en: "Teksi – rider app" }, appStore: "https://apps.apple.com/app/id6827579488", googlePlayTest: "https://play.google.com/apps/testing/dev.nefrin.teksi" },
      { name: { de: "Teksi1 – Fahrer-App", en: "Teksi1 – driver app" }, appStore: "https://apps.apple.com/app/id6827581110", googlePlayTest: "https://play.google.com/apps/testing/dev.nefrin.teksi1" },
    ],
    url: "https://teksi1.com",
    github: null,
    image: "/assets/projects/teksi1.webp",
    summary: {
      de: "Eine Mobilitätsplattform für Afghanistan: Fahrten zu vorab sichtbaren Preisen, Abholung am Flughafen, Mietwagen und geteilte Fahrten – mit Fahrgast-App, Fahrer-App, gemeinsamem Backend und einem Admin-Dashboard, auf Englisch, Dari und Paschtu.",
      en: "A mobility platform for Afghanistan: rides at upfront prices, airport pickup, car rental and trip sharing – with a rider app, a driver app, a shared backend and an admin dashboard, in English, Dari and Pashto.",
    },
    problem: {
      de: "In Kabul werden Taxipreise meist am Fenster verhandelt; Fahrgäste kennen den Preis vorher nicht, und Fahrer haben kaum digitale Werkzeuge. Rechts-nach-links-Schrift, afghanischer Kalender und Barzahlung werden von internationalen Apps schlecht abgedeckt.",
      en: "In Kabul, taxi fares are usually negotiated at the window; riders don't know the price in advance and drivers have few digital tools. Right-to-left scripts, the Afghan calendar and cash payment are poorly served by international apps.",
    },
    solution: {
      de: "Der Server berechnet den Fahrpreis (100 ؋ für die ersten 5 km, dann 20 ؋ pro km); Fahrer in der Nähe nehmen an oder machen ein Gegenangebot. Eine Fahrgast-App mit Live-Tracking und PIN-Start, eine Fahrer-App mit Dokumentenprüfung und Vermietungs-Dashboard, und ein Admin-Dashboard mit Live-Karte und Zwei-Faktor-Anmeldung.",
      en: "The server calculates the fare (100 ؋ for the first 5 km, then 20 ؋ per km); nearby drivers accept or counter-offer. A rider app with live tracking and PIN start, a driver app with document review and a rental dashboard, and an admin dashboard with a live map and two-factor sign-in.",
    },
    role: {
      de: "Produktkonzept, UX/UI-Design, beide nativen Android-Apps, Supabase-Backend und Website mit Admin-Dashboard.",
      en: "Product concept, UX/UI design, both native Android apps, the Supabase backend, and the website with admin dashboard.",
    },
    architecture: {
      de: [
        "Zwei native Android-Apps (Fahrgast, Fahrer) in Kotlin mit Jetpack Compose, Hilt und Google Maps Compose.",
        "Gemeinsames Supabase-Backend (Auth, Postgres, Realtime, Storage) mit Migrationen für Fahrten, Dokumente und Admin; Edge Functions kapseln die Google-Routes-API, damit der Schlüssel auf dem Server bleibt; pg_cron für Hintergrundjobs.",
        "teksi1.com mit Astro und React auf Cloudflare, inklusive Fahrpreisrechner und Admin-Dashboard (Live-Karte, Dokumentenprüfung mit kurzlebigen signierten Links, Audit-Log, Zwei-Faktor-Anmeldung).",
        "Foreground-Location-Service mit gedrosselten Positions-Updates.",
      ],
      en: [
        "Two native Android apps (rider, driver) in Kotlin with Jetpack Compose, Hilt and Google Maps Compose.",
        "Shared Supabase backend (auth, Postgres, realtime, storage) with migrations for rides, documents and admin; edge functions wrap the Google Routes API so the key stays server-side; pg_cron for background jobs.",
        "teksi1.com built with Astro and React on Cloudflare, including a fare calculator and an admin dashboard (live map, document review via short-lived signed links, audit log, two-factor sign-in).",
        "Foreground location service with throttled position updates.",
      ],
    },
    stack: [
      "Kotlin",
      "Jetpack Compose",
      "Hilt",
      "Google Maps",
      "Supabase",
      "PostgreSQL",
      "Edge Functions",
      "Astro",
      "React",
      "Cloudflare",
    ],
    features: {
      built: {
        de: [
          "Fahrtbuchung mit serverseitigem Fahrpreis, Live-Tracking und PIN-Start",
          "Fahrer-App: Live-Anfragen mit Gegenangeboten, Dokumenten-Upload, Einnahmen",
          "Mietwagen von Vermietungsfirmen inkl. Profilen, Bewertungen und Dashboard",
          "Geplante Fahrten, geteilte Fahrten per Link, Bewertungen und Meldungen",
          "Admin-Dashboard mit Live-Karte, Dokumentenprüfung und Audit-Log",
          "Englisch, Dari und Paschtu mit Rechts-nach-links-Layout und afghanischem Kalender",
        ],
        en: [
          "Ride booking with server-side fares, live tracking and PIN start",
          "Driver app: live requests with counter-offers, document upload, earnings",
          "Car rental from rental companies, with profiles, reviews and a dashboard",
          "Scheduled rides, trip sharing by link, ratings and reports",
          "Admin dashboard with live map, document review and audit log",
          "English, Dari and Pashto with right-to-left layout and the Afghan calendar",
        ],
      },
      planned: {
        de: ["Echte Zahlungen und Wallet", "SMS-Versand", "Store-Veröffentlichung"],
        en: ["Real payments and wallet", "SMS delivery", "Store release"],
      },
    },
    challenges: {
      de: [
        "Zuverlässige GPS-Updates trotz Android-Hintergrundgrenzen bei geringem Akku- und Datenverbrauch.",
        "API-Schlüssel und Fahrpreislogik bleiben auf dem Server; Zugriffe des Teams werden in der Datenbank erzwungen (Admin-Tabelle plus Zwei-Faktor-Sitzung).",
        "Rechts-nach-links-Schrift, persische Ziffern und eine eigens ergänzte Glyphe für das Afghani-Zeichen.",
      ],
      en: [
        "Reliable GPS updates despite Android background limits, with low battery and data use.",
        "API keys and fare logic stay server-side; staff access is enforced in the database (admins table plus two-factor session).",
        "Right-to-left scripts, Persian digits and a custom Afghani-sign glyph added to the fonts.",
      ],
    },
    roadmap: {
      de: ["Echte Zahlungen", "Store-Veröffentlichung beider Apps", "Navigation in der App"],
      en: ["Real payments", "Store release of both apps", "In-app navigation"],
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
    stack: [
      "Next.js",
      "React",
      "MapLibre GL",
      "PostGIS",
      "PostgreSQL",
      "Supabase",
      "Zod",
      "OpenAI API",
      "OpenStreetMap",
      "Vercel",
    ],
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
      de: [
        "Normalisierung von Namen über drei Schriftsysteme",
        "Private Adressen privat halten",
        "Erkennung manipulierter Abstimmungen",
      ],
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
      de: "Im App Store (iOS) und bei Google Play (Android) erhältlich.",
      en: "Available on the App Store (iOS) and Google Play (Android).",
    },
    apps: [
      { name: "WordsMap", appStore: "https://apps.apple.com/app/id6823419767", googlePlay: "https://play.google.com/store/apps/details?id=com.merlinict.wordmap" },
    ],
    url: null,
    github: "https://github.com/KhaledJawan/words-map",
    image: null,
    summary: {
      de: "Deutsch Schritt für Schritt lernen, mit Erklärungen auf Englisch, Farsi oder Paschtu: 2.638 Wörter von A1 bis B2, 499 Verben mit Konjugationstabellen, Grammatiklektionen und Lesetexte – offline, ohne Konto, ohne Werbung.",
      en: "Learn German step by step with explanations in English, Farsi or Pashto: 2,638 words from A1 to B2, 499 verbs with conjugation tables, grammar lessons and reading texts – offline, no account, no ads.",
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
        de: [
          "2.638 Wörter von A1 bis B2 in 53 Kategorien, mit Artikel, Plural und Beispielsatz",
          "Bedeutungen auf Englisch, Farsi, Paschtu, Türkisch und Französisch",
          "499 Verben mit vollständigen Konjugationstabellen",
          "85 Grammatiklektionen (A1–B1) mit Quiz und 29 Lesetexte",
          "App auf Englisch, Farsi oder Paschtu mit Rechts-nach-links-Layout; offline, ohne Konto und Tracking",
        ],
        en: [
          "2,638 words from A1 to B2 in 53 categories, each with article, plural and example sentence",
          "Meanings in English, Farsi, Pashto, Turkish and French",
          "499 verbs with full conjugation tables",
          "85 grammar lessons (A1–B1) with quizzes and 29 reading texts",
          "App in English, Farsi or Pashto with right-to-left layout; offline, no account, no tracking",
        ],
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
    role: {
      de: "Alleinige Konzeption, Design und Full-Stack-Entwicklung.",
      en: "Sole concept, design and full-stack development.",
    },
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
      de: [
        "Verfügbarkeit = Öffnungszeiten ∩ Mitarbeiterzeiten − Ausnahmen − Termine, inklusive Puffer und Zeitumstellung",
        "Getestete parallele Buchungen und Mandantenisolation",
      ],
      en: [
        "Availability = shop hours ∩ employee hours − exceptions − appointments, including buffers and daylight saving",
        "Tested concurrent bookings and tenant isolation",
      ],
    },
  },
  {
    slug: "miz-ai",
    name: "Miz AI",
    tagline: { de: "KI-first Food- und Restaurant-Assistent", en: "AI-first food and restaurant assistant" },
    category: { de: "KI / Mobile / FoodTech", en: "AI / Mobile / FoodTech" },
    status: "development",
    statusNote: {
      de: "In Entwicklung; Kernfunktionen und KI-Pipeline gebaut, spätere Meilensteine (Bestellung, Reservierung, Release) offen.",
      en: "In development; core features and AI pipeline built, later milestones (checkout, reservations, release) open.",
    },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Ein Assistent, bei dem die KI entscheidet, welche Oberfläche sie zeigt – Karten, Vergleichstabellen oder Abläufe. Er analysiert Speisekarten-Fotos, ordnet Gerichte einem zentralen Food-Katalog zu und nutzt Mizzz ausschließlich über dessen API.",
      en: "An assistant where the AI decides which interface to show – cards, comparison tables or flows. It analyses menu photos, matches dishes to a central food catalog and uses Mizzz strictly through its API.",
    },
    role: {
      de: "Konzept, KI-Architektur, App- und Backend-Entwicklung.",
      en: "Concept, AI architecture, app and backend development.",
    },
    architecture: {
      de: [
        "Flutter-App (iOS, Android, Web) mit Riverpod, GoRouter und Drift; Englisch, Farsi (RTL) und Deutsch.",
        "Supabase Edge Functions (Deno): ein Tool-Calling-Loop mit Gemini und Orts-Suche, Speisekarten-Analyse per Bild-OCR, Food-Analyse und Bild-Klassifizierung.",
        "Dreistufige Zuordnung von Gerichten zum Mizzz-Food-Katalog; neue Gerichte gehen als Vorschlag zur Prüfung zurück.",
      ],
      en: [
        "Flutter app (iOS, Android, web) with Riverpod, GoRouter and Drift; English, Farsi (RTL) and German.",
        "Supabase edge functions (Deno): a Gemini tool-calling loop with place search, menu analysis via image OCR, food analysis and image classification.",
        "Three-tier matching of dishes to the Mizzz food catalog; new dishes go back as proposals for review.",
      ],
    },
    stack: ["Flutter", "Dart", "Gemini API", "Tool Calling", "Supabase", "Edge Functions", "Deno"],
    features: {
      built: {
        de: [
          "KI-gesteuerte Oberfläche mit Tool Calling",
          "Speisekarten-Fotos analysieren und Gerichte zuordnen",
          "Food-Präferenzen, Stadt- und Ortsauswahl",
          "Gespeicherte Orte und lokaler Chatverlauf",
          "Über 300 automatisierte Tests (Edge Functions und App)",
        ],
        en: [
          "AI-driven interface with tool calling",
          "Analyse menu photos and match dishes",
          "Food preferences, city and location selection",
          "Saved places and local chat history",
          "300+ automated tests (edge functions and app)",
        ],
      },
      planned: {
        de: ["Entdecken, Bestellen und Reservieren", "Offline-Modus und Store-Release"],
        en: ["Discovery, checkout and reservations", "Offline mode and store release"],
      },
    },
    challenges: {
      de: [
        "Strukturierte, sichere KI-Ausgaben: Tool-Calling statt freiem Text, plus Sicherheitsklassifizierung von Bildern.",
        "Klare Systemgrenze: Miz greift nur über die öffentliche API auf Mizzz zu.",
      ],
      en: [
        "Structured, safe AI output: tool calling instead of free text, plus a safety classifier for images.",
        "A clear system boundary: Miz only reaches Mizzz through its public API.",
      ],
    },
  },
  {
    slug: "mizzz-mini",
    name: "Mizzz Mini",
    tagline: {
      de: "Offline-Kassensystem für mehrere Smartphones",
      en: "Offline point of sale across several phones",
    },
    category: { de: "Mobile / Offline-first / Kasse", en: "Mobile / Offline-first / POS" },
    status: "development",
    statusNote: { de: "Version 2.0 gebaut, noch nicht im Store.", en: "Version 2.0 built, not yet in a store." },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Ein Kassensystem für kleine Gastronomie ohne Cloud: Ein Smartphone wird zum Host, weitere Geräte treten über das lokale WLAN bei – Bestellungen, Küche, geteilte Zahlungen und Bestand laufen komplett offline.",
      en: "A point of sale for small hospitality businesses without any cloud: one phone becomes the host, other devices join over local Wi-Fi – orders, kitchen, split payments and stock run fully offline.",
    },
    role: { de: "Konzept, Design und Android-Entwicklung.", en: "Concept, design and Android development." },
    architecture: {
      de: [
        "Kotlin, Jetpack Compose, Room und Hilt; ein WebSocket-Server (Ktor) läuft direkt auf dem Host-Smartphone, Geräte finden sich per Netzwerkerkennung (NSD).",
        "Ereignisprotokoll mit Sequenznummern, Wiederherstellung aus Snapshot plus Delta, und eine sicher wiederholbare Offline-Warteschlange (Zahlungen werden nie gepuffert).",
      ],
      en: [
        "Kotlin, Jetpack Compose, Room and Hilt; a WebSocket server (Ktor) runs directly on the host phone, devices discover each other via NSD.",
        "Event log with sequence numbers, snapshot-plus-delta recovery and a safely replayable offline queue (payments are never queued).",
      ],
    },
    stack: ["Kotlin", "Jetpack Compose", "Room", "Ktor", "WebSockets", "Android NSD"],
    features: {
      built: {
        de: [
          "Räume per QR oder 6-stelligem Code plus rotierender PIN beitreten",
          "Bestellungen mit Küchenstatus",
          "Geteilte Zahlungen, Trinkgeld, Stornos und Erstattungen",
          "Bestand, Umsatzübersicht mit CSV- und PDF-Export",
          "Rollen (Inhaber, Manager, Service), Backup und Wiederherstellung",
        ],
        en: [
          "Join rooms via QR or a 6-digit code plus a rotating PIN",
          "Orders with kitchen status",
          "Split payments, tips, voids and refunds",
          "Stock, sales summary with CSV and PDF export",
          "Roles (owner, manager, waiter), backup and restore",
        ],
      },
      planned: { de: ["Store-Veröffentlichung"], en: ["Store release"] },
    },
    challenges: {
      de: [
        "Konsistenz zwischen mehreren Geräten ohne Server: Konflikterkennung und verlustfreie Wiederaufnahme nach Verbindungsabbrüchen.",
      ],
      en: [
        "Consistency across several devices without a server: conflict detection and lossless recovery after disconnects.",
      ],
    },
  },
  {
    slug: "farsi-familie",
    name: "Farsi Familie",
    tagline: {
      de: "Community-Plattform für Persischsprachige in Deutschland",
      en: "Community platform for Persian speakers in Germany",
    },
    category: { de: "Community / SaaS / Full-Stack", en: "Community / SaaS / Full-Stack" },
    status: "live",
    statusNote: {
      de: "Live als MVP mit ersten Städten und Mitgliedern.",
      en: "Live MVP with its first cities and members.",
    },
    url: "https://farsifamilie.de",
    github: null,
    image: "/assets/projects/farsifamilie.webp",
    summary: {
      de: "Eine bundesweite Plattform für Persischsprachige aus Afghanistan, Iran, Tadschikistan und anderen Ländern: Städte, Vereine, Veranstaltungen, Wohnungen, Jobs, Unternehmen und transparente Vereinsfinanzen – persisch-first mit Deutsch und Englisch.",
      en: "A nationwide platform for Persian speakers from Afghanistan, Iran, Tajikistan and beyond: cities, associations, events, housing, jobs, businesses and transparent association finances – Persian-first with German and English.",
    },
    role: {
      de: "Konzept, Design und Full-Stack-Entwicklung.",
      en: "Concept, design and full-stack development.",
    },
    architecture: {
      de: [
        "Next.js (App Router, Server Actions), TypeScript, Tailwind, next-intl; Supabase (Postgres, Auth, Storage) auf Vercel in Frankfurt.",
        "Alle Berechtigungen liegen in Datenbankfunktionen mit Row-Level-Security; jede RLS-Regel ist durch SQL-Tests abgedeckt.",
        "Playwright-Tests mit Barrierefreiheitsprüfung (axe) und CI über GitHub Actions.",
      ],
      en: [
        "Next.js (App Router, server actions), TypeScript, Tailwind, next-intl; Supabase (Postgres, auth, storage) on Vercel in Frankfurt.",
        "All authority lives in database functions with row-level security; every RLS rule is covered by SQL tests.",
        "Playwright tests with accessibility checks (axe) and CI on GitHub Actions.",
      ],
    },
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL", "Playwright", "GitHub Actions", "Vercel"],
    features: {
      built: {
        de: [
          "Bundesweite, Stadt- und Vereinsseiten mit Mitgliedschaften",
          "Nachrichten, Veranstaltungen, Wohnungen, Jobs, Unternehmensverzeichnis",
          "Rollen für Plattform, Stadtrat und Vereinsvorsitz",
          "Öffentliche Finanzberichte mit Vier-Augen-Prinzip",
          "Suche, Datenexport und Rate-Limits",
        ],
        en: [
          "National, city and association pages with memberships",
          "News, events, housing, jobs, business directory",
          "Scoped roles for platform, city council and association presidents",
          "Public financial reporting with preparer/reviewer separation",
          "Search, data export and rate limits",
        ],
      },
      planned: {
        de: ["Spenden", "Wahlen in Vereinen", "Seiten pro Bundesland"],
        en: ["Donations", "Association elections", "Federal-state pages"],
      },
    },
    challenges: {
      de: [
        "Mehrstufige Rollen (Plattform → Stadt → Verein) sicher in der Datenbank abbilden.",
        "Persisch-first Oberfläche mit RTL und drei Sprachen.",
      ],
      en: [
        "Modelling multi-level roles (platform → city → association) securely in the database.",
        "A Persian-first interface with RTL and three languages.",
      ],
    },
  },
  {
    slug: "farsi-fuehrerschein",
    name: "Farsi Führerschein",
    tagline: { de: "Führerschein-Theorie lernen auf Farsi", en: "Driving theory study app in Farsi" },
    category: { de: "Mobile / Bildung", en: "Mobile / Education" },
    status: "live",
    statusNote: {
      de: "Web-Version live; die App ist im App Store (iOS) erhältlich und bei Google Play im geschlossenen Test.",
      en: "Web version live; the app is available on the App Store (iOS) and in closed testing on Google Play.",
    },
    apps: [
      { name: "Farsi Führerschein", appStore: "https://apps.apple.com/app/id6836653930", googlePlayTest: "https://play.google.com/apps/testing/com.merlinict.farsifuehrerschein" },
    ],
    url: "https://drive.farsifamilie.de",
    github: null,
    image: null,
    summary: {
      de: "Eine Lern-App ohne Konto für die theoretische Führerscheinprüfung Klasse B, gemacht für Persischsprachige in Deutschland: Fragen auf Deutsch, Englisch und Farsi, Verkehrszeichen, Übungs- und Prüfungsmodus sowie ein Lernplan bis zum Prüfungstermin.",
      en: "An account-free study app for the German class B driving theory test, made for Persian speakers in Germany: questions in German, English and Farsi, traffic signs, practice and exam modes, and a study plan up to the exam date.",
    },
    role: {
      de: "Konzept, Design, Entwicklung und Inhaltsaufbereitung.",
      en: "Concept, design, development and content pipeline.",
    },
    architecture: {
      de: [
        "Flutter mit Riverpod, go_router und Drift (lokale SQLite-Datenbank); Web-Version auf Cloudflare.",
        "Python- und Dart-Werkzeuge zur Aufbereitung der Inhalte; ein regelbasierter Vereinfacher für Farsi-Texte schützt Zahlen, Verneinungen und IDs und ist durch Tests abgesichert.",
      ],
      en: [
        "Flutter with Riverpod, go_router and Drift (local SQLite); web version on Cloudflare.",
        "Python and Dart tooling for the content pipeline; a rule-guarded Farsi text simplifier protects numbers, negations and IDs and is covered by audit tests.",
      ],
    },
    stack: ["Flutter", "Dart", "Riverpod", "SQLite", "Python", "Cloudflare"],
    features: {
      built: {
        de: [
          "2.405 Übungsfragen in 14 Kategorien, umschaltbar Deutsch/Englisch/Farsi",
          "154 Verkehrszeichen offline mit Suche",
          "Kategorie-Training, Mini- und vollständige Prüfungssimulation",
          "Lernplan mit Tageszielen und Erinnerungen",
          "Farsi-Oberfläche mit RTL, ohne Konto und Tracking",
        ],
        en: [
          "2,405 practice questions in 14 categories, switchable German/English/Farsi",
          "154 offline traffic signs with search",
          "Category training, mini exams and full-length exam simulation",
          "Study plan with daily targets and reminders",
          "Farsi RTL interface, no account and no tracking",
        ],
      },
      planned: { de: ["Weitere Führerscheinklassen (A, C)"], en: ["More licence classes (A, C)"] },
    },
    challenges: {
      de: ["Mehrsprachige Inhalte in großer Menge prüfbar und konsistent halten."],
      en: ["Keeping a large multilingual content set consistent and auditable."],
    },
  },
  {
    slug: "atan-pro",
    name: "ATAN PRO",
    tagline: {
      de: "Marktplatz für afghanische Mode und Handwerk",
      en: "Marketplace for Afghan fashion and craft",
    },
    category: { de: "E-Commerce / Mobile / Edge", en: "E-Commerce / Mobile / Edge" },
    status: "mvp",
    statusNote: {
      de: "atanpro.com live; Android-App als Early-Access-Download, Bestellungen noch ohne Zahlung.",
      en: "atanpro.com live; Android app as early-access download, orders without payment yet.",
    },
    url: "https://atanpro.com",
    github: null,
    image: "/assets/projects/atanpro.webp",
    summary: {
      de: "Handgemachte Mode und Handwerk unabhängiger afghanischer Hersteller: eine Shopping-App plus Website mit Verkäuferportal und Admin-Bereich, gebaut auf Cloudflares Edge-Plattform.",
      en: "Handmade fashion and craft from independent Afghan makers: a shopping app plus a website with a seller portal and admin area, built on Cloudflare's edge platform.",
    },
    role: { de: "App- und Plattformentwicklung, Design.", en: "App and platform development, design." },
    architecture: {
      de: [
        "Flutter-App (Riverpod, GoRouter, Dio) mit Offline-Cache des Katalogs, vier Sprachen inkl. Dari und Paschtu.",
        "Web, API und Verkäuferportal auf Cloudflare Workers mit Hono (serverseitiges JSX), D1 (SQLite) und KV; Tests auf der Workers-Laufzeitumgebung.",
      ],
      en: [
        "Flutter app (Riverpod, GoRouter, Dio) with an offline catalog cache, four languages including Dari and Pashto.",
        "Web, API and seller portal on Cloudflare Workers with Hono (server-rendered JSX), D1 (SQLite) and KV; tests on the Workers runtime.",
      ],
    },
    stack: ["Flutter", "Dart", "Cloudflare Workers", "Hono", "D1", "KV", "TypeScript"],
    features: {
      built: {
        de: [
          "Shop, Produktseiten, Merkliste, Maßangaben",
          "Verkäuferportal: Artikel, Fotos, Video, Farben, Größen, Bestand",
          "Admin-Prüfung von Shops und Kommentaren",
          "Kundenkonten mit Likes, Kommentaren und Bestellanfragen",
          "Teilbare Produktseiten mit Open Graph",
        ],
        en: [
          "Shop, product pages, wishlist, measurements",
          "Seller portal: items, photos, video, colours, sizes, stock",
          "Admin review of shops and comments",
          "Customer accounts with likes, comments and order requests",
          "Shareable product pages with Open Graph",
        ],
      },
      planned: {
        de: ["Zahlungen und Versand", "Store-Veröffentlichung"],
        en: ["Payments and shipping", "Store release"],
      },
    },
    challenges: {
      de: [
        "Ein kompletter Marktplatz auf Edge-Infrastruktur ohne klassischen Server, inklusive APK-Verteilung über KV.",
      ],
      en: [
        "A complete marketplace on edge infrastructure without a classic server, including APK distribution via KV.",
      ],
    },
  },
  {
    slug: "creator-page",
    name: "Meta (Creator Page)",
    tagline: {
      de: "Werbeseite und Anfragen-Postfach für Instagram-Creator",
      en: "Advertising page and request inbox for Instagram creators",
    },
    category: { de: "SaaS / API-Integration", en: "SaaS / API Integration" },
    status: "mvp",
    statusNote: {
      de: "Live; öffentliche Instagram-Anmeldung wartet noch auf die Freigabe durch Meta.",
      en: "Live; public Instagram sign-in is still waiting for Meta's app review.",
    },
    url: "https://meta.nefrin.dev",
    github: null,
    image: "/assets/projects/creator-kit.webp",
    summary: {
      de: "Instagram-Creator verbinden ihr Profi-Konto, zeigen verifizierte Kennzahlen und ein verschachteltes Werbeangebot unter einem Link – Werbekunden senden vollständige Anfragen ohne Konto in ein gemeinsames Postfach.",
      en: "Instagram creators connect their professional account, show verified metrics and a nested advertising offer under one link – advertisers send complete requests without an account into one inbox.",
    },
    role: {
      de: "Konzept, Design und Full-Stack-Entwicklung.",
      en: "Concept, design and full-stack development.",
    },
    architecture: {
      de: [
        "Next.js, TypeScript, Tailwind und Zod; Supabase (Postgres, Auth, Storage) auf Vercel mit täglichen Cron-Jobs.",
        "Instagram-Graph-API hinter einem Provider-Adapter (echt und Fake für Tests); Tokens werden verschlüsselt gespeichert.",
      ],
      en: [
        "Next.js, TypeScript, Tailwind and Zod; Supabase (Postgres, auth, storage) on Vercel with daily cron jobs.",
        "Instagram Graph API behind a provider adapter (real and fake for tests); tokens are stored encrypted.",
      ],
    },
    stack: ["Next.js", "TypeScript", "Supabase", "Instagram Graph API", "Vercel"],
    features: {
      built: {
        de: [
          "Verbindung mit Instagram-Profikonten und tägliche Kennzahlen-Synchronisierung",
          "Editor für verschachtelte Werbeangebote",
          "Öffentliche Creator-Seite mit Anfrageformular",
          "Anfragen-Postfach, Englisch/Farsi",
          "Aufbewahrungs- und Löschjobs, rund 115 Tests",
        ],
        en: [
          "Instagram professional account connection with daily metric sync",
          "Editor for nested advertising offers",
          "Public creator page with request form",
          "Request inbox, English/Farsi",
          "Retention and deletion jobs, about 115 tests",
        ],
      },
      planned: { de: ["Freigabe durch Meta (App Review) und Webhooks"], en: ["Meta app review and webhooks"] },
    },
    challenges: {
      de: ["Ehrliche Kennzahlen: fehlende Werte werden ausgeblendet statt als Null angezeigt."],
      en: ["Honest metrics: missing values are hidden instead of shown as zero."],
    },
  },
  {
    slug: "amozgar",
    name: "Amozgar",
    tagline: { de: "Plattform für Unterrichtsinhalte", en: "Lesson content platform" },
    category: { de: "Bildung / Web", en: "Education / Web" },
    status: "development",
    statusNote: {
      de: "In Entwicklung; amozgar.org zeigt aktuell die Anmeldung für Beitragende.",
      en: "In development; amozgar.org currently shows the contributor sign-in.",
    },
    url: "https://amozgar.org",
    github: null,
    image: null,
    summary: {
      de: "Beitragende reichen Lektionen und Dateien für die Klassen 1–12 in Dari, Paschtu und Englisch ein; ein Admin prüft sie, und freigegebene Inhalte werden über eine API an eine Schul-App ausgeliefert.",
      en: "Contributors submit lessons and files for grades 1–12 in Dari, Pashto and English; an admin reviews them, and approved content is delivered to a school app through an API.",
    },
    role: { de: "Konzept und Full-Stack-Entwicklung.", en: "Concept and full-stack development." },
    architecture: {
      de: [
        "Next.js, React, TypeScript und Tailwind; Speicherung ausschließlich in Vercel Blob (Datensätze und Dateien), ohne klassische Datenbank.",
        "Eigenes Klartext-Lektionsformat mit fehlertolerantem Parser, Zeilenfehlern und Live-Vorschau; der Server parst jede Lektion erneut.",
      ],
      en: [
        "Next.js, React, TypeScript and Tailwind; storage only in Vercel Blob (records and files), no classic database.",
        "Custom plain-text lesson format with a never-throwing parser, line-level errors and live preview; the server re-parses every lesson.",
      ],
    },
    stack: ["Next.js", "TypeScript", "Vercel Blob"],
    features: {
      built: {
        de: [
          "Lektions-Editor mit Live-Vorschau",
          "Direkter Datei-Upload",
          "Admin-Freigabe und -Ablehnung",
          "Inhalts-API für die Schul-App",
          "KI-Prompt, der Schulbuchfotos ins Lektionsformat übertragen hilft",
        ],
        en: [
          "Lesson editor with live preview",
          "Direct file upload",
          "Admin approve/reject flow",
          "Content API for the school app",
          "AI prompt that helps turn textbook photos into the lesson format",
        ],
      },
      planned: { de: [], en: [] },
    },
  },
  {
    slug: "nolinecode",
    name: "NoLineCode",
    tagline: { de: "Persönlicher KI-Coding-Agent für VS Code", en: "Personal AI coding agent for VS Code" },
    category: { de: "KI / Developer Tools", en: "AI / Developer Tools" },
    status: "development",
    statusNote: {
      de: "In Entwicklung (0.0.1), noch nicht im Marketplace.",
      en: "In development (0.0.1), not yet on the marketplace.",
    },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Eine VS-Code-Erweiterung, die aus einem Projekt-Interview strukturierte Produktdokumente (PRD, Design, Agent-Regeln) erzeugt und einen lokalen Codex-Agenten mit Freigaben steuert.",
      en: "A VS Code extension that turns a guided project interview into structured product documents (PRD, design, agent rules) and drives a local Codex agent with approvals.",
    },
    role: { de: "Konzept und Entwicklung.", en: "Concept and development." },
    architecture: {
      de: [
        "TypeScript, VS-Code-API und esbuild; OpenAI-API mit strukturierten JSON-Schema-Ausgaben.",
        "Dokumente entstehen nacheinander (jedes kennt die vorherigen); Annahmen und fehlende Informationen werden explizit erfasst.",
        "Integration des Codex-App-Servers inklusive Prozess-, Protokoll- und Freigabe-Handling; API-Schlüssel im VS-Code-SecretStorage.",
      ],
      en: [
        "TypeScript, VS Code API and esbuild; OpenAI API with structured JSON-schema outputs.",
        "Documents are generated in sequence (each sees the earlier ones); assumptions and missing information are tracked explicitly.",
        "Codex app-server integration including process, protocol and approval handling; API key kept in VS Code SecretStorage.",
      ],
    },
    stack: ["TypeScript", "VS Code API", "OpenAI API", "Structured Outputs", "Codex"],
    features: {
      built: {
        de: [
          "Geführtes Projekt-Interview",
          "Erzeugung von PRD.md, DESIGN.md und AGENTS.md",
          "Chat-Oberfläche in VS Code",
          "Steuerung eines lokalen Coding-Agenten mit Freigaben",
        ],
        en: [
          "Guided project interview",
          "Generation of PRD.md, DESIGN.md and AGENTS.md",
          "Chat interface inside VS Code",
          "Driving a local coding agent with approvals",
        ],
      },
      planned: { de: ["Veröffentlichung im Marketplace"], en: ["Marketplace release"] },
    },
  },
  {
    slug: "pay3a",
    name: "Pay3a",
    tagline: {
      de: "Lokales Einkaufen mit Preisvergleich und Abholung",
      en: "Local shopping with price comparison and pickup",
    },
    category: { de: "Mobile / E-Commerce", en: "Mobile / E-Commerce" },
    status: "prototype",
    statusNote: {
      de: "Prototyp ohne Backend (läuft vollständig auf dem Gerät).",
      en: "Prototype without a backend (runs fully on-device).",
    },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Käufer in Afghanistan vergleichen Preise lokaler Geschäfte, reservieren Artikel und holen sie per QR-Code ab; Händler verwalten Filialen, Produkte, Angebote und Übergaben.",
      en: "Shoppers in Afghanistan compare prices across local stores, reserve items and pick them up via QR code; sellers manage branches, products, deals and handovers.",
    },
    role: { de: "Konzept, Design und Android-Entwicklung.", en: "Concept, design and Android development." },
    architecture: {
      de: [
        "Kotlin, Jetpack Compose, CameraX und ZXing; Dari/Paschtu mit RTL und Preisen in AFN.",
        "Ein Backend-Interface mit lokaler Implementierung, damit später ein Server angebunden werden kann; Tests für Bestellabläufe und Bestandsreservierung.",
      ],
      en: [
        "Kotlin, Jetpack Compose, CameraX and ZXing; Dari/Pashto with RTL and prices in AFN.",
        "A backend interface with an on-device implementation so a server can be plugged in later; tests for order lifecycle and stock reservation.",
      ],
    },
    stack: ["Kotlin", "Jetpack Compose", "CameraX", "ZXing"],
    features: {
      built: {
        de: [
          "Suche und Preisvergleich über Geschäfte",
          "Warenkorb pro Geschäft, Bestellverlauf, Abhol-QR",
          "Händlerseite: Filialen, Produkte, Angebote, QR-Scanner",
        ],
        en: [
          "Search and cross-store price comparison",
          "Per-store carts, order timeline, pickup QR",
          "Seller side: branches, products, deals, QR scanner",
        ],
      },
      planned: { de: ["Server, Push-Benachrichtigungen, Zahlungen"], en: ["Server, push notifications, payments"] },
    },
  },
  {
    slug: "paisa",
    name: "Paisa",
    tagline: { de: "Eine App für alle Bankkonten", en: "One app for the banks you already use" },
    category: { de: "Mobile / FinTech", en: "Mobile / FinTech" },
    status: "prototype",
    statusNote: {
      de: "UI-Prototyp mit Demo-Banken; keine echten Bankverbindungen.",
      en: "UI prototype with demo banks; no real bank connections.",
    },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Ein Prototyp für Afghanistan, der Konten und Karten verschiedener Banken in einer App bündelt: Geld senden, anfordern, aufladen und per QR bezahlen – bewusst keine eigene Wallet.",
      en: "A prototype for Afghanistan that brings accounts and cards from different banks into one app: send, request and add money and pay by QR – deliberately not a wallet.",
    },
    role: {
      de: "Konzept, UX/UI-Design und Flutter-Entwicklung.",
      en: "Concept, UX/UI design and Flutter development.",
    },
    architecture: {
      de: [
        "Flutter mit go_router und provider; rund 30 Bildschirme.",
        "Eine BankConnector-Abstraktion, damit Demo-Banken später durch echte Anbindungen ersetzt werden können; Karten speichern nur die letzten vier Ziffern.",
      ],
      en: [
        "Flutter with go_router and provider; about 30 screens.",
        "A BankConnector abstraction so demo banks can later be replaced by real integrations; cards keep only the last four digits.",
      ],
    },
    stack: ["Flutter", "Dart"],
    features: {
      built: {
        de: [
          "Banken, Konten und Karten verknüpfen",
          "Senden und Aufladen mit Prüfschritt",
          "QR-Zahlung, Rechnungen, Kontakte, Datenschutz-Maskierung",
        ],
        en: [
          "Link banks, accounts and cards",
          "Send and add money with a review step",
          "QR payment, bills, contacts, privacy masking",
        ],
      },
      planned: {
        de: ["Echte Bankanbindung, Backend und Authentifizierung"],
        en: ["Real bank connections, backend and authentication"],
      },
    },
  },
  {
    slug: "daily-diet",
    name: "Daily Diet",
    tagline: {
      de: "Persönlicher Ernährungs- und Gesundheitsplaner",
      en: "Personal nutrition and wellbeing planner",
    },
    category: { de: "Mobile / Gesundheit", en: "Mobile / Health" },
    status: "development",
    statusNote: { de: "In Entwicklung, noch nicht release-bereit.", en: "In development, not release-ready yet." },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Ernährung, Gewicht, Trinken, Schlaf und Aktivität mit einem täglichen Plan und schneller Erfassung – komplett offline auf dem Gerät.",
      en: "Nutrition, weight, hydration, sleep and activity with a daily plan and quick logging – fully offline on the device.",
    },
    role: { de: "Konzept, Design und Android-Entwicklung.", en: "Concept, design and Android development." },
    architecture: {
      de: [
        "Kotlin, Jetpack Compose und SQLite mit klarer Domain-/Application-/Port-Schichtung.",
        "Eine Berechnungs-Engine, die keine Ergebnisse liefert, solange wichtige fachliche Entscheidungen offen sind – sie rät nicht.",
      ],
      en: [
        "Kotlin, Jetpack Compose and SQLite with clean domain/application/port layering.",
        "A calculation policy engine that refuses to produce results while key decisions are still open – it does not guess.",
      ],
    },
    stack: ["Kotlin", "Jetpack Compose", "SQLite"],
    features: {
      built: {
        de: [
          "Onboarding mit berechnetem Plan",
          "Tagesansicht mit Schnellerfassung",
          "Fortschritt und Gewichtsverlauf",
          "Wöchentlicher Check-in und Erinnerungen",
        ],
        en: [
          "Onboarding with a calculated plan",
          "Today view with quick add",
          "Progress and weight history",
          "Weekly check-in and reminders",
        ],
      },
      planned: {
        de: ["Health-Connect-Anbindung, Export, Cloud-Sync, Barcode- und Foto-Erfassung"],
        en: ["Health Connect, export, cloud sync, barcode and photo logging"],
      },
    },
  },
  {
    slug: "moon-mood",
    name: "Moon Mood",
    tagline: { de: "Stimmungen teilen – für genau zwei Menschen", en: "Share moods – for exactly two people" },
    category: { de: "Mobile / Realtime", en: "Mobile / Realtime" },
    status: "development",
    statusNote: { de: "In Entwicklung.", en: "In development." },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Zwei Menschen koppeln sich mit einem temporären Code und sehen die Stimmung des anderen als leuchtende, animierte Kugel – mit kleinen Echtzeit-Signalen.",
      en: "Two people pair with a temporary code and see each other's mood as a glowing, animated orb – with small real-time signals.",
    },
    role: { de: "Konzept, Design und Entwicklung.", en: "Concept, design and development." },
    architecture: {
      de: [
        "Flutter mit Riverpod und go_router; Supabase (Postgres, RLS, Realtime, Edge Function, Cron) und Firebase Cloud Messaging.",
        "Realtime-Streams sind auf die eigene Zeile und die des Partners begrenzt; eine selbst gezeichnete, performante Orb-Animation.",
      ],
      en: [
        "Flutter with Riverpod and go_router; Supabase (Postgres, RLS, realtime, edge function, cron) and Firebase Cloud Messaging.",
        "Realtime streams are scoped to the user's own row and the partner's only; a custom-painted, performant orb animation.",
      ],
    },
    stack: ["Flutter", "Supabase", "Realtime", "Firebase"],
    features: {
      built: {
        de: [
          "Google-Anmeldung",
          "Kopplung per PIN über eine Datenbankfunktion",
          "Stimmung und Präsenz in Echtzeit",
          "Neun Farbidentitäten mit animierter Kugel",
        ],
        en: [
          "Google sign-in",
          "PIN pairing via a database function",
          "Real-time mood and presence",
          "Nine colour identities with an animated orb",
        ],
      },
      planned: {
        de: ["Push-Benachrichtigungen im Hintergrund, Apple-Anmeldung"],
        en: ["Background push notifications, Apple sign-in"],
      },
    },
  },
  {
    slug: "jobx",
    name: "JobX",
    tagline: { de: "Persönliche, intelligente Jobsuche", en: "Personal intelligent job discovery" },
    category: { de: "KI / Suche / Automatisierung", en: "AI / Search / Automation" },
    status: "concept",
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Eine persönliche Plattform, die Stellenangebote aus mehreren Quellen bündelt und mit KI-Unterstützung zu Profil und Suchbegriffen passende Stellen findet.",
      en: "A personal platform that aggregates job listings from several sources and uses AI assistance to match them to a profile and search keywords.",
    },
    features: {
      built: { de: [], en: [] },
      planned: {
        de: [
          "Stichwortbasierte Jobsuche",
          "KI-gestütztes Matching",
          "Bündelung von Stelleninformationen",
          "Anbindung externer Jobportale",
          "Personalisierte Filter",
        ],
        en: [
          "Keyword-based job discovery",
          "AI-assisted job matching",
          "Job information aggregation",
          "External job platform integration",
          "Personalised search filters",
        ],
      },
    },
    stack: [],
  },
  {
    slug: "kabultehran",
    name: "KabulTehran",
    tagline: {
      de: "Direktbestell-System für eine Restaurantmarke",
      en: "Direct-ordering system for a restaurant brand",
    },
    category: { de: "E-Commerce / FoodTech / Mobile", en: "E-Commerce / FoodTech / Mobile" },
    status: "development",
    statusNote: {
      de: "Passwortgeschützte Demo; Kunden-App, Fahrer-App und Dashboard laufen gegen ein Demo-Backend.",
      en: "Password-protected demo; customer app, driver app and dashboard run against a demo backend.",
    },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Ein eigenes Bestell-Ökosystem (kein Marktplatz) für eine afghanisch-persische Restaurantmarke in Deutschland: Lieferung, Abholung und Catering – mit Kunden-App, Fahrer-App, Website und Mitarbeiter-Dashboard.",
      en: "A direct-ordering ecosystem (not a marketplace) for an Afghan-Persian restaurant brand in Germany: delivery, pickup and catering – with a customer app, a driver app, a website and a staff dashboard.",
    },
    role: {
      de: "Konzept, Produkt-DNA, Design und Entwicklung aller Teile.",
      en: "Concept, product DNA, design and development of every part.",
    },
    architecture: {
      de: [
        "Kunden-App (Kotlin, Jetpack Compose, Hilt, Room, Ktor) mit Produktkonfigurator, Warenkorb, Treuepunkten und Catering.",
        "Fahrer-App (Kotlin, Compose) mit Schichtmodus im Foreground-Service, Bargeld-Abrechnung und wiederholungssicheren Aktionen.",
        "Website, Mitarbeiter-Dashboard und API in Next.js mit Neon PostgreSQL auf Vercel; Preise werden ausschließlich serverseitig berechnet.",
      ],
      en: [
        "Customer app (Kotlin, Jetpack Compose, Hilt, Room, Ktor) with product configurator, cart, rewards and catering.",
        "Driver app (Kotlin, Compose) with an on-shift foreground service, cash reconciliation and idempotent actions.",
        "Website, staff dashboard and API in Next.js with Neon PostgreSQL on Vercel; prices are calculated server-side only.",
      ],
    },
    stack: ["Kotlin", "Jetpack Compose", "Next.js", "TypeScript", "PostgreSQL", "Vercel"],
    features: {
      built: {
        de: [
          "Speisekarte mit Produktkonfigurator, Warenkorb und Checkout",
          "Live-Bestellstatus und Treuepunkte",
          "Rollenbasiertes Dashboard für Städte, Filialen, Speisekarten und Personal",
          "Fahrer-App: Bestellungen übernehmen, zustellen, Bargeld abrechnen",
          "Deutsch, Englisch, Dari und Paschtu mit RTL",
        ],
        en: [
          "Menu with product configurator, cart and checkout",
          "Live order status and rewards",
          "Role-based dashboard for cities, branches, menus and staff",
          "Driver app: claim, deliver and settle cash for orders",
          "German, English, Dari and Pashto with RTL",
        ],
      },
      planned: {
        de: ["Produktives Backend und Zahlungen", "Küchendisplay", "Kassensystem-Anbindung (TSE)"],
        en: ["Production backend and payments", "Kitchen display", "POS / TSE integration"],
      },
    },
    challenges: {
      de: [
        "Serverseitige Preisberechnung als einzige Wahrheit für App, Web und Fahrer.",
        "Benachrichtigungen ohne Kundendaten (Datenschutz by Design).",
      ],
      en: [
        "Server-side pricing as the single source of truth for app, web and drivers.",
        "Notifications that never contain customer data (privacy by design).",
      ],
    },
  },
  {
    slug: "awaza",
    name: "Awaza",
    tagline: {
      de: "Website & Anfragen für Hochzeits- und Eventplanung",
      en: "Website & inquiries for wedding and event planning",
    },
    category: { de: "Web / EventTech", en: "Web / EventTech" },
    status: "development",
    statusNote: { de: "Vor dem Launch, noch ohne Domain.", en: "Pre-launch, no domain yet." },
    url: null,
    github: null,
    image: null,
    summary: {
      de: "Ein dreisprachiger Webauftritt (Deutsch, Persisch, Englisch) für eine Hochzeits- und Eventplanung in Deutschland, die multikulturelle Familien begleitet – mit zuverlässigem Anfrageformular.",
      en: "A trilingual web presence (German, Persian, English) for a wedding and event planning business in Germany that serves multicultural families – with a reliable inquiry form.",
    },
    role: { de: "Konzept, Design und Entwicklung.", en: "Concept, design and development." },
    architecture: {
      de: [
        "Astro mit statischen Seiten und Node-Adapter; selbst gehostete Schriften, keine Drittanbieter-Anfragen.",
        "Anfrageformular mit Spam-Schutz und Duplikaterkennung, das Erfolg erst nach tatsächlicher Zustellung meldet.",
      ],
      en: [
        "Astro with static pages and a Node adapter; self-hosted fonts, zero third-party requests.",
        "Inquiry form with spam guards and duplicate protection that only reports success once delivery actually succeeded.",
      ],
    },
    stack: ["Astro", "TypeScript", "Node.js"],
    features: {
      built: {
        de: [
          "Mehrseitige Website auf Deutsch, Persisch (RTL) und Englisch",
          "Anfrageformular mit E-Mail- oder Webhook-Zustellung",
          "Inhaltsprüfung für persische Zeichen und Ziffern",
          "Sitemap und hreflang",
        ],
        en: [
          "Multi-page site in German, Persian (RTL) and English",
          "Inquiry form with email or webhook delivery",
          "Content linting for Persian characters and digits",
          "Sitemap and hreflang",
        ],
      },
      planned: {
        de: ["Domain und Launch", "Echte Fotos und Impressum"],
        en: ["Domain and launch", "Real photos and legal pages"],
      },
    },
  },
];

// Smaller tools and experiments: listed briefly, no case study pages.
export const experiments = [
  { name: "Pocket Clipboard", text: { de: "Synchronisiert ein Textdokument zwischen Android und Web (Flutter, Cloudflare Worker + KV).", en: "Keeps one text document in sync between Android and the web (Flutter, Cloudflare Worker + KV)." } },
  { name: "German Sentence", text: { de: "Desktop-App (Flutter, macOS) für Deutsch-Lektionen mit Wortfokus, Aussprachehilfen und persischen Übersetzungen.", en: "Desktop app (Flutter, macOS) for German lessons with word focus, pronunciation hints and Persian translations." } },
  { name: "Jarman", text: { de: "Mobile Web-App (Next.js) zum Deutschlernen A1–C1 mit Karteikarten und Spaced Repetition für Farsi- und Englischsprachige.", en: "Mobile-first web app (Next.js) for learning German A1–C1 with spaced-repetition flashcards for Farsi and English speakers." } },
];
