# JobX

Private job search at https://www.khaledux.de/jobs/: search, add jobs to your list (booked), track applications. See [`../JOBX_DNA.md`](../JOBX_DNA.md) for
architecture, security, crawling rules, duplicate detection, the data model and deployment.

| Folder | Content |
| --- | --- |
| `api/` | Request handler for `/jobs/*` inside the khaledux-site Cloudflare Worker |
| `api/search/` | Live search and *Add* (runs in the Worker, no extra program needed) |
| `web/public/` | Dashboard (login, app, CSS) and shared modules in `lib/` |
| `web/test/` | Node tests: tax calculator, status, filters, CSV, live search modules |
| `db/` | SQL migrations and the migration runner |
| `worker/` | Optional Python crawler worker for scheduled saved searches (Docker), tests in `worker/tests/` |

Optional — crawler worker for scheduled saved searches:

```bash
cd jobx/worker
cp .env.example .env     # put the worker token in JOBX_WORKER_TOKEN
docker compose up -d --build
```

Tests: `npm run test:jobx`.
