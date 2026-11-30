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
- Mizzz (planned): an MCP server to give AI assistants controlled access to restaurant data.
- This website's assistant: retrieval over a structured knowledge base generated from the same source as the website and CV.
He uses OpenAI and Anthropic models, LangChain, tool calling, RAG and MCP concepts, and is deepening agentic AI through his 2026 ERA continuing education.
