# Deployment notes

Local setup is described in the [README](../../README.md#getting-started). This page lists
what to change before running the stack anywhere other than your own machine.

## Before exposing the stack

- **Remove the development settings** from the `backend` service in `docker-compose.yml`:
  the `./backend:/app` volume and `--reload`. The image's default command already runs
  Uvicorn without reload.
- **Use TLS.** Put a reverse proxy (for example Caddy, Traefik or nginx) in front of the
  backend and n8n. n8n's `WEBHOOK_URL`, `N8N_PROTOCOL` and `N8N_HOST` must match the
  public address.
- **Set `CORS_ORIGINS`** for the backend to the dashboard's real origin, as a JSON list.
- **Build the dashboard** with `VITE_API_URL` set to the public API address
  (`npm run build`) and serve `frontend/dist/` as static files.
- **Keep PostgreSQL private.** Remove its `ports:` entry if nothing outside Docker needs it.
- **Back up** the `postgres_data` and `n8n_data` volumes.

## Upgrading an existing installation

The changes listed under "Unreleased" in the [changelog](../../CHANGELOG.md) remove the
default secrets from `docker-compose.yml`:

1. Create `.env` from `.env.example`. `POSTGRES_PASSWORD` must match the password the
   existing database volume was created with; PostgreSQL ignores the variable once the
   volume exists. To change it, run `ALTER USER postgres PASSWORD '...'` in the database.
2. In n8n, create the `Backend webhook secret` credential (see the README), re-import the
   three workflow files, and publish them. The old workflows call endpoints that now
   require the secret, or that no longer exist (`GET /posts/scheduled/due`).
3. Rebuild the backend image: `docker compose up -d --build`.

Existing user passwords keep working; only the token signing key changes, so everyone is
logged out once.

## Troubleshooting

- **Backend exits at startup with a validation error:** a required variable is missing
  from `.env`, or `JWT_SECRET_KEY` is shorter than 32 characters. `docker compose logs backend`
  shows which one.
- **Posts go straight to "failed" with "Could not reach the n8n webhook":** the publish
  workflow is not published, or n8n is not running.
- **Posts stay "pending":** the publish workflow ran but its callback failed. Check the
  n8n execution log; a 401 means the credential value does not match `N8N_SHARED_SECRET`.
- **Port already in use:** another process is using 5432, 5678 or 9000.
