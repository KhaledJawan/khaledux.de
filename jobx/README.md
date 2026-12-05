# JobX

Private automated job search at https://www.khaledux.de/jobs/ — see [`../JOBX_DNA.md`](../JOBX_DNA.md) for
architecture, security, crawling rules, duplicate detection, the data model and deployment.

| Folder | Content |
| --- | --- |
| `api/` | Request handler for `/jobs/*` inside the khaledux-site Cloudflare Worker |
| `web/public/` | Dashboard (login, app, CSS) and shared modules in `lib/` |
| `web/test/` | Node tests: tax calculator, status transitions, filters, sorting, CSV |
| `db/` | SQL migrations and the migration runner |
| `worker/` | Python crawler worker (Docker), tests in `worker/tests/` |

Quick start for the crawler worker:

```bash
cd jobx/worker
cp .env.example .env     # put the worker token in JOBX_WORKER_TOKEN
docker compose up -d --build
```

Tests: `npm run test:jobx`.
