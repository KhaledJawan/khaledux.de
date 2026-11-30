<!-- Hand-written. Khaled's working philosophy and product methodology. -->
# How Khaled builds products

## Principles
- Understand the problem before choosing technology. The stack follows the problem (e.g. Rust + SQLite where offline reliability matters in Mizzz, PostGIS where geodata matters in OMA, native Kotlin where background GPS matters in Teksi1).
- Combine functionality with excellent user experience – his design background makes UX part of engineering, not an afterthought.
- Start with a practical MVP, test ideas through real implementations, then improve iteratively.
- Use AI where it creates measurable practical value, not as decoration.
- Avoid unnecessary complexity; build systems that can evolve (modular monoliths, versioned APIs, migrations with tests).
- Consider business requirements alongside technical ones.
- Treat security, reliability and maintainability as core engineering concerns: row-level security in Supabase projects, audit logs, approval workflows, tests for concurrency and tenant isolation.

## Project DNA
Before development, Khaled usually writes a "project DNA": a central document that captures product vision, users, architecture, design principles, content rules and development rules. It keeps vision, architecture, design and implementation consistent over time – and makes it easy to work with AI coding tools and collaborators. His portfolio website itself is built this way (DNA.md as single source of truth), and his products such as iName are developed from DNA documents.

## His view of AI
Khaled is interested in AI that does useful work, not just chat: language models that call tools, read and write business data through controlled interfaces, and automate workflows – with guardrails and humans in control. Concrete examples:
- KIS: an AI copilot that operates the product through a registry of tools with strict schemas, an orchestrator, and a grounding validator; deterministic safety limits and an approval center keep humans in charge of pricing.
- OMA: LLM suggestions via structured JSON output with a budget and caching.
- Mizzz MCP server (live since November 2026 at mcp.mizzz.net): restaurant owners connect their own Mizzz account to ChatGPT, Claude or other MCP clients. It has its own OAuth 2.1 authorization server (PKCE, per-area scopes such as menu:read or sales:read, token rotation, revocation), acts as the signed-in person through Supabase row-level security, and reuses the apps' business rules. Read tools (menu, stock, sales, team, hours) are live; confirmed menu changes are built but not enabled yet, and no assistant is connected in production yet. About 87 tests.
- Miz AI (in development): a Gemini tool-calling loop where the AI decides which interface to show, plus menu-photo OCR matched against the Mizzz food catalog.
- NoLineCode (in development): a VS Code extension that generates PRD/design/agent documents with structured OpenAI outputs and drives a local Codex coding agent with approvals.
- This website's assistant: retrieval over a structured knowledge base generated from the same source as the website and CV.
He uses OpenAI, Anthropic and Gemini models, tool calling, structured outputs, MCP, RAG and LangChain concepts, and is deepening agentic AI through his 2026 ERA continuing education.
