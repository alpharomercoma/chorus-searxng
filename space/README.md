---
title: SearXNG
emoji: 🔍
colorFrom: gray
colorTo: indigo
sdk: docker
app_port: 8080
pinned: false
---

# SearXNG (private metasearch backend)

Self-hosted [SearXNG](https://docs.searxng.org/) instance with the JSON API
enabled (`format=json`). Serves as the search backend for the Next.js
frontend deployed on Vercel.

- Rate limiter is disabled (`server.limiter: false`) because all traffic
  arrives server-to-server from the Vercel app.
- The instance secret comes from the `SEARXNG_SECRET` Space secret.
- If this Space is public, note that the raw JSON endpoint is open; access
  control happens in the Vercel app via its own `SEARCH_API_TOKEN`.
