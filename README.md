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
  - Downloads fanfiction through FicHub and stores EPUBs in S3 (queue integration planned)

## Infrastructure

- Runs in Kubernetes on my k3s cluster
- Turso for database
- Cloudflare R2 for epub storage

