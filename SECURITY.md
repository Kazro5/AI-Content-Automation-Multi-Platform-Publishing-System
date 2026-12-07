# Security policy

## Supported versions

This is a prototype. Only the latest commit on `main` receives security fixes.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Report them privately through GitHub: go to the repository's **Security** tab and choose
**Report a vulnerability**. Include:

- what the problem is and which part of the project it affects;
- steps to reproduce it, or a proof of concept;
- the impact you think it has.

You should receive an answer within 7 days. Once the problem is confirmed, a fix is
prepared and the report is credited unless you prefer to stay anonymous. Please give a
reasonable amount of time to fix the issue before disclosing it publicly.

## Scope and known limitations

The following are known and documented in the README; reports about them are still
welcome if you have a concrete improvement:

- the JWT is stored in the browser's `localStorage`;
- login throttling is in memory, per process, and keyed by client address (all clients
  behind one proxy share an address);
- the Docker Compose setup is meant for local development (HTTP, development server).

Secrets that were committed in early versions of the repository (the default database
password and JWT key in `docker-compose.yml` and `backend/app/core/config.py`) are public
and must never be used. Current versions require you to set your own in `.env`.
