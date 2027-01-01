# README

A lightweight epub catalog with OPDS support and fanfiction download via Fichub

## Architecture

- Astro web app
  - Styling: Tailwind 4 + daisyUI
  - Minimal client islands - try to stick to native Astro or JS wherever possible
    - React is allowed if absolutely necessary
  - Hono routes for OPDS and health checks
  - Shared database and object storage access
- Worker Process
  - Processes FicHub download jobs with BullMQ and stores EPUBs in R2

## Infrastructure

- Runs in Kubernetes on my k3s cluster
- Turso for database
- Cloudflare R2 for epub storage
- Valkey for the BullMQ job queue (non-persistent)

## Run with Docker Compose

Configure `.env` using `.env.sample`, then run `pnpm dev:docker`. The web app
is available at http://localhost:4321. Web and worker use the Compose Valkey
service; other services and credentials come from `.env`.

For the sample `TURSO_DATABASE_URL=file:local.db`, the database is stored in
the shared `ficlib-data` Docker volume, separate from the host's `local.db`.
Initialize it before first use with:

```sh
docker compose run --rm -w /app -e TURSO_DATABASE_URL=file:/data/local.db web sh packages/db/node_modules/.bin/drizzle-kit migrate --config packages/db/drizzle.config.ts
```

Remote Turso databases use the URL in `.env` instead and should be migrated
using the normal migration workflow. Stop the stack with `docker compose down`;
the database volume persists unless explicitly removed.
