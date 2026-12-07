# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Security

- Failed logins are throttled: after 5 failures for one email and client address within
  15 minutes, login returns 429 with `Retry-After`. Configurable with
  `LOGIN_MAX_FAILURES` and `LOGIN_WINDOW_SECONDS`.
- Unknown emails no longer answer faster than wrong passwords.

### Fixed

- X captions could exceed 280 characters when the title was long. Every platform now
  has a length limit that is enforced on all generated captions, including model output.
- `twitter`, `x` and `twitter/x` are now one platform; previously captions generated
  under one name were not found when publishing under another. Existing rows stored as
  `twitter` or `x` are not converted.
- The analytics webhook returns 404 instead of 200 when the post has no analytics record.

### Performance

- The Logs page refreshes every 4 seconds only while a result is pending, every 30
  seconds otherwise, and not while the tab is hidden.

### Added

- Platform registry (`backend/app/services/platforms.py`) and a developer guide with
  worked examples (adding a platform, connecting a real API, adding an engine).
- CI runs the backend tests on PostgreSQL too, and checks that `init_db.sql` matches the
  models. Dependabot opens dependency update PRs.
- MIT License.
- Project layout and Windows commands in the README; CI and licence badges.
- `.gitattributes` so text files keep LF line endings on every OS.

### Changed

- CORS no longer allows credentials; the dashboard authenticates with a bearer header.
- Pydantic models use `model_config`, removing deprecation warnings.

### Removed

- The two internship progress reports (`.docx`), which were not project documentation
  and contained personal data.

## 2026-12-07

### Security

- Removed the hardcoded database password and JWT key; they must now be set in `.env`
  and the backend refuses to start without them.
- Endpoints called by n8n now require the `X-Webhook-Secret` header. They previously
  accepted anonymous requests, so anyone who could reach the API could change publishing
  results and metrics.
- The publish webhook in n8n now requires the same secret.
- `media_url` is no longer used as a file path (it allowed creating directories and
  running ffmpeg on arbitrary paths or URLs).
- Replaced `python-jose` with `PyJWT`, removing two dependencies with open advisories, and
  updated `react-router` and `vite` (8 npm audit advisories).
- Docker ports are bound to `127.0.0.1` and the backend image no longer runs as root.

### Fixed

- Posts no longer stay "pending" forever when n8n is unreachable or returns an error;
  they are marked failed with the reason.
- Scheduled publishing now works. It previously sent the scheduled time in a format the
  API always rejected, and the n8n workflow called an endpoint it could not use.
- Captions edited on the review screen are now the ones published.
- The review screen shows the generated caption for each platform instead of always the
  original text.
- n8n now reports a result for every selected platform, not only the first one.
- A failed callback no longer logs "Published successfully".
- The backend no longer crashes at startup when the optional `openai` package is
  installed.
- Short-form captions now end with three whole hashtags instead of three characters.
- Registration validates the email address and password length; passwords longer than
  72 bytes no longer cause a server error.
- Fresh Docker builds no longer crash at startup (SQLAlchemy 2.1 changed its default
  PostgreSQL driver).
- The dashboard bundle is 291 kB instead of 671 kB.

### Added

- Backend test suite (42 tests) and frontend tests for the caption and scheduling logic.
- GitHub Actions CI, README, contribution guide, security policy, code of conduct, issue
  and pull request templates, and `.env.example` files.
- `POST /posts/scheduled/dispatch`, used by the Scheduled Publishing Flow.
- Optional `captions` field on `/publish` and `/schedule`.
- `VITE_API_URL` setting for the dashboard.

### Removed

- `GET /posts/scheduled/due` (replaced by `POST /posts/scheduled/dispatch`).
- The "Approve Local Only" button, which did nothing.
- Invented demo content and engagement numbers on the review screen.
- Unused files and dependencies (`passlib`, `alembic`, `python-dotenv`, the stale
  `migrate.py` script, Vite template assets).

### Upgrading

Create `.env` from `.env.example`, add the `Backend webhook secret` credential in n8n,
and re-import and publish the three workflows. See
[deployment.md](backend/docs/deployment.md#upgrading-an-existing-installation).

## 2026-08-10

- Fixed the n8n publish workflow and backend endpoints; real publishing status on the
  Logs page.

## 2026-07-08

- First version: FastAPI backend with JWT authentication, Docker Compose, n8n workflows
  and React dashboard.
