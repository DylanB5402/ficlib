# README

A lightweight epub catalog with OPDS support and fanfiction download via Fichub

## Architecture

- Astro frontend / BFF
  - Styling: Tailwind 4 + daisyUI
  - Minimal client islands - try to stick to native Astro or JS wherever possible
    - React is allowed if absolutely necessary
- Hono backend
  - Handles auth, OPDS, API
  - Database and object storage
  - Auth
    - Single User / API Key auth
    - Used for frontend, API, OPDS
- Worker Process
  - Polls database for new download jobs and stores downloaded Epub in S3

## Infrastructure

- Runs in Kubernetes on my k3s cluster
- Turso for database
- Cloudflare R2 for epub storage

