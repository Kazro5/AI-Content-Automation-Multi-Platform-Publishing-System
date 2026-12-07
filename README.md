# AI Content Automation & Multi-Platform Publishing System

[![CI](https://github.com/Kazro5/AI-Content-Automation-Multi-Platform-Publishing-System/actions/workflows/ci.yml/badge.svg)](https://github.com/Kazro5/AI-Content-Automation-Multi-Platform-Publishing-System/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Write a post once, get a version adapted to each social network, and send it through an
n8n automation workflow. The project has a FastAPI backend, a React dashboard and three n8n
workflows, and runs locally with Docker Compose.

> **Project status: prototype.** The pipeline runs end to end, but **nothing is posted to a
> real social network yet**: the n8n workflow reports a simulated success, media analysis
> returns placeholder data, and engagement metrics are random numbers. See
> [Known limitations](#known-limitations).

## Why

Each platform expects a different style: short text on X, hashtags on Instagram, a
professional tone on LinkedIn. Rewriting the same announcement four times by hand is
repetitive. This project automates the rewrite and the hand-off to a publishing workflow,
while keeping a person in the loop to review and edit each version before it is sent.

## Features

- Account registration and login (JWT, bcrypt password hashing).
- Caption generation per platform (Instagram, X/Twitter, LinkedIn, TikTok, Facebook), using
  the first available engine:
  1. a local GGUF model through `llama-cpp-python` (optional, not installed by default);
  2. the OpenAI API (optional, needs the `openai` package and an API key);
  3. a built-in rule-based generator (always available, no cost).
- Review screen where each platform's caption and hashtags can be edited before sending.
- Publish now or schedule for later. Scheduled posts are dispatched by an n8n timer.
- Publishing status per platform (pending, success, failed) on a Logs page that refreshes
  automatically. A post is marked failed if n8n cannot be reached or rejects it.
- Endpoints called by n8n are protected by a shared secret.

## Architecture

```mermaid
flowchart LR
    UI["React dashboard<br/>(Vite, port 5173)"] -->|"REST + JWT"| API["FastAPI backend<br/>(port 9000)"]
    API --> DB[("PostgreSQL 16")]
    API -->|"publish webhook"| N8N["n8n<br/>(port 5678)"]
    N8N -->|"results, due posts, metrics<br/>(X-Webhook-Secret)"| API
    N8N -.->|"not implemented yet"| SOCIAL["Social network APIs"]
```

| Workflow | Trigger | What it does |
| --- | --- | --- |
| Publish Content Flow | Webhook from the backend | Splits the request per platform and reports a result for each one (currently a simulated success). |
| Scheduled Publishing Flow | Every 5 minutes | Asks the backend to publish every scheduled post that is due. |
| Analytics Collector Flow | Every hour | Sends metrics for published posts (currently random numbers). |

More detail: [developer guide](backend/docs/developer_guide.md),
[sequence diagrams](backend/docs/sequence_diagrams.md) and
[API reference](backend/docs/api_documentation.md).

## Tech stack

| Part | Technologies |
| --- | --- |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic 2, PyJWT, bcrypt |
| Database | PostgreSQL 16 (schema in [`backend/init_db.sql`](backend/init_db.sql)) |
| Automation | n8n 2.29.7 |
| Frontend | React 19, React Router 7, Vite 8, Tailwind CSS 4, lucide-react |
| Tooling | Docker Compose, pytest, Ruff, Oxlint, GitHub Actions |

## Project layout

```text
backend/
  app/
    api/routes/      HTTP endpoints (auth, posts, webhooks, logs, analytics)
    core/            settings and security (JWT, n8n secret)
    models/          SQLAlchemy tables
    schemas/         request and response validation (Pydantic)
    services/        caption generation, media analysis (simulated), publishing
  n8n/workflows/     the three n8n workflows, ready to import
  tests/             pytest suite (no services needed)
  docs/              API reference, sequence diagrams, deployment notes
  init_db.sql        database schema, applied on first start
frontend/
  src/pages/         Login, Signup, Upload, Preview, Logs
  src/lib/           API helper and caption/schedule logic (tested in tests/)
docker-compose.yml   PostgreSQL, n8n and the backend for local development
```

## Requirements

- Docker with Docker Compose v2
- Node.js 20.19+ or 22.12+ (for the dashboard)
- Python 3.12 (only to run the backend tests or the backend outside Docker)

## Getting started

### 1. Configure

```bash
cp .env.example .env              # Windows PowerShell: Copy-Item .env.example .env
```

Fill in `.env`. Generate each secret with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | yes | Database password. Letters, digits, `-` and `_` only. Applied when the database volume is first created. |
| `JWT_SECRET_KEY` | yes | Signs login tokens. At least 32 characters. |
| `N8N_SHARED_SECRET` | yes | Shared secret between n8n and the backend. |
| `OPENAI_API_KEY` | no | Used only if the `openai` package is installed in the backend image. |

The backend refuses to start if `JWT_SECRET_KEY` or the database URL is missing. Other
backend settings are listed in [`backend/.env.example`](backend/.env.example).

### 2. Start the services

```bash
docker compose up -d --build
```

This starts PostgreSQL, n8n and the backend, all bound to `127.0.0.1`. Check the backend
with `curl http://localhost:9000/`; the interactive API docs are at
<http://localhost:9000/docs>.

### 3. Set up n8n

1. Open <http://localhost:5678> and create the n8n owner account.
2. Go to **Credentials → Add credential → Header Auth** and create a credential named
   exactly `Backend webhook secret`, with **Name** `X-Webhook-Secret` and **Value** set to
   your `N8N_SHARED_SECRET`.
3. Import the three files in [`backend/n8n/workflows/`](backend/n8n/workflows) (**Import
   from File**). If a node shows a credential warning, open it and select
   `Backend webhook secret`.
4. **Publish** each workflow. n8n keeps a draft and a published version; webhooks and
   timers only use the published one, so edits have no effect until you publish again.

### 4. Start the dashboard

```bash
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>, create an account, write a post, pick platforms, review the
captions, then **Send to Automation**. The Logs page shows the result. To use another
backend address, copy `frontend/.env.example` to `frontend/.env.local` and set
`VITE_API_URL`.

## API overview

All paths are under `/api/v1`. Full reference: [api_documentation.md](backend/docs/api_documentation.md).

| Method and path | Auth | Purpose |
| --- | --- | --- |
| `POST /auth/register`, `POST /auth/login` | none | Create an account or log in; returns a JWT |
| `GET /auth/me` | user | Current user |
| `POST /posts/upload` | user | Create a draft post |
| `POST /posts/{id}/generate` | user | Generate captions per platform |
| `POST /posts/{id}/publish` | user | Send to n8n now |
| `POST /posts/{id}/schedule` | user | Publish later (ISO 8601 time with timezone) |
| `GET /posts/published` | user | Publishing status per platform |
| `GET /posts/`, `GET/PUT/DELETE /posts/{id}` | user | Manage posts |
| `GET /logs/`, `GET /analytics/` | user | Publishing logs and metrics |
| `POST /webhooks/publish-result`, `PUT /webhooks/analytics` | n8n secret | Results reported by n8n |
| `POST /posts/scheduled/dispatch`, `GET /analytics/collect` | n8n secret | Used by the n8n timers |

Example:

```bash
TOKEN=$(curl -s -X POST localhost:9000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com","password":"your-password"}' | python -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

curl -X POST localhost:9000/api/v1/posts/1/schedule \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"platforms":["linkedin"],"publish_at":"2030-01-15T09:00:00+01:00"}'
```

## Testing

The backend tests use a temporary SQLite database and a fake n8n, so no services are needed.
CI also runs them against PostgreSQL; see the
[developer guide](backend/docs/developer_guide.md#testing) to do that locally.

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
ruff check .
python -m pytest
```

```bash
cd frontend
npm ci
npm run lint
npm test
npm run build
```

GitHub Actions runs the same checks on every push and pull request
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Deployment

The Compose file is meant for local development: the backend runs with `--reload` and
mounts the source code. Notes for running it elsewhere are in
[deployment.md](backend/docs/deployment.md).

## Security

- Secrets come from `.env`, which is git-ignored. Never commit it.
- Ports are bound to `127.0.0.1`. n8n runs over plain HTTP, so put a TLS proxy in front of
  it before exposing it.
- The JWT is stored in the browser's `localStorage`, which any script injected into the
  page could read.
- Failed logins are throttled per email and client address (5 per 15 minutes by
  default). The counter is kept in memory, so it is per backend process and resets on
  restart; behind a reverse proxy every client shares the proxy's address.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Known limitations

- **No real publishing.** The publish workflow reports success with a placeholder URL
  (`https://example.com/mock-post`). Connecting real platform APIs requires developer
  accounts and app review on each platform.
- **No real media analysis.** `MediaProcessor` returns placeholder summaries and tags; no
  file is read.
- **No file upload.** Only the file name is sent to the backend; the image is shown in the
  browser only.
- **Simulated metrics.** The analytics workflow sends random numbers.
- **Social account linking (OAuth)** is not implemented, although the table exists.
- **No migrations.** The schema is created by `init_db.sql` and `create_all`; schema
  changes on an existing database must be applied by hand.
- The review screen publishes one platform at a time.
- The optional GGUF model (`mkit/Yuan3.0-Flash-GGUF`) is downloaded from Hugging Face on
  first use; its licence has not been reviewed.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md) first.

## Licence

This project is released under the [MIT License](LICENSE).

The MIT License covers the code in this repository only. Third-party software keeps its
own licence: the dependencies installed by `pip` and `npm` are mostly MIT, BSD and
Apache-2.0, with `psycopg2-binary` under LGPL-3.0 (with exceptions), `lightningcss` under
MPL-2.0 and `caniuse-lite` under CC-BY-4.0. n8n, which runs as a separate container and is
not distributed with this repository, has its own
[Sustainable Use License](https://docs.n8n.io/sustainable-use-license/). The optional GGUF
model is downloaded from Hugging Face under its own terms.

## Acknowledgements

Built with [FastAPI](https://fastapi.tiangolo.com/), [n8n](https://n8n.io/),
[React](https://react.dev/), [Vite](https://vite.dev/),
[Tailwind CSS](https://tailwindcss.com/) and [Lucide](https://lucide.dev/) icons (ISC).
The dashboard loads the Inter and Outfit fonts (SIL Open Font License) from Google Fonts,
so the browser contacts Google's servers when the page opens. The favicon comes from the
Vite project template (MIT).
