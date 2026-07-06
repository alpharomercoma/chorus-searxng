# SearXNG on Render (active backend)

The SearXNG backend runs as an **image-backed web service** on Render's free
tier — the official `docker.io/searxng/searxng:latest` image deployed straight
from Docker Hub, no build step or git repo needed.

> Historical note: the first backend was a Hugging Face Docker Space
> (see `space/`), which worked but was auto-flagged as abusive and paused —
> HF broadly targets SearXNG Spaces because they are often run as open
> scraping proxies. The `space/` files are kept in case an appeal to
> website@huggingface.co succeeds.

## How it's configured

- `settings.yml` (this directory) is attached as a Render **Secret File**,
  mounted at `/etc/secrets/settings.yml`.
- The `SEARXNG_SETTINGS_PATH=/etc/secrets/settings.yml` env var points
  SearXNG at it. This is how `search.formats: [html, json]` gets enabled —
  it has no env-var override.
- Other env vars: `SEARXNG_SECRET` (random), `SEARXNG_BASE_URL`,
  `PORT=8080` (routes Render's proxy to the port the image listens on).

## Operational notes

- **The instance URL is public.** Anyone who discovers it can query it —
  access control happens in the Vercel app (`SEARCH_API_TOKEN`), and the
  service name carries a random suffix to avoid casual discovery. If it is
  ever abused, re-enable the limiter in `settings.yml` or rotate the name.
- **Free instances spin down after ~15 min idle**; the first search after
  a pause takes ~30–60 s. The app's 25 s fetch timeout may show its
  "retry" state on the very first hit — retrying succeeds.
- To update config: edit `settings.yml`, paste it into the service's
  Secret File in the Render dashboard (or PUT via API), and redeploy.
