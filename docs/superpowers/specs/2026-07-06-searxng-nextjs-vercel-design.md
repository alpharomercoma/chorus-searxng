# SearXNG + Next.js Search App on Vercel

## Context

The user wants a private SearXNG-powered search experience with a polished frontend, inspired by the "run SearXNG locally for private AI data + custom agentic tools" article. SearXNG is a Python/Flask app and cannot run inside Next.js on Vercel, so the approved architecture is two pieces:

1. **SearXNG backend** → free **Docker Space on Hugging Face** (account `alpharomercoma`), JSON API enabled, private if possible.
2. **Next.js 16 app on Vercel** (App Router, TS, Tailwind v4) → refined-minimal search UI + server-side proxy.

User-approved scope (via brainstorming Q&A): core search UI (categories, time filter, pagination, engine attribution, keyboard shortcuts, light/dark) **+** agent-friendly `/api/search` JSON endpoint **+** streaming AI answer panel with citations (AI SDK v6 + Vercel AI Gateway, plain `"provider/model"` strings). Design direction: **refined minimal** — invoke `frontend-design:frontend-design` skill before building UI components.

All technical facts below were verified against live docs (2026-07-06) by a Plan agent.

## Phase 0 — Prerequisites (credential gates — may need user)

- `pip install -U "huggingface_hub[cli]"` (provides `hf`), `npm i -g vercel`.
- **HF write token**: local `hf` CLI is likely unauthenticated (MCP auth ≠ CLI). Need `hf auth login` or `HF_TOKEN` env — ask user via `! hf auth login` if blocked.
- **Vercel login**: `vercel login` is interactive — user runs `! vercel login` if needed. Alternative: claude.ai Vercel MCP `deploy_to_vercel`.
- **AI Gateway**: no key needed in production (OIDC automatic on Vercel). Local dev needs `AI_GATEWAY_API_KEY` or `vercel env pull` (12h OIDC token).

## Phase 1 — Scaffold Next.js FIRST (create-next-app requires an empty dir)

```bash
cd /home/alpha/searxng
npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --yes
npm i ai@ai-v6 zod    # ai@6.x — Gateway bundled; do NOT add @ai-sdk/anthropic
```
Pin `"engines": { "node": "24.x" }` in package.json. (npm `latest` of `ai` is v7; v6 pinned per Vercel plugin default — one-line migration later if desired.)

## Phase 2 — SearXNG Docker Space (`space/` dir, pushed to HF separately)

**`space/README.md`** — YAML frontmatter: `sdk: docker`, `app_port: 8080`.

**`space/settings.yml`** (critical keys):
```yaml
use_default_settings: true
server:
  limiter: false          # Vercel server-to-server calls must not be blocked
  public_instance: false
  image_proxy: false
  method: "GET"
search:
  formats: [html, json]   # without json here, format=json returns 403
```
Secret via Space secret `SEARXNG_SECRET` (openssl rand -hex 32) — never committed.

**`space/Dockerfile`**: `FROM docker.io/searxng/searxng:latest`; HF runs containers as UID 1000 but image files are owned by UID 977 → as root `chmod -R 777 /etc/searxng /var/cache/searxng`, `COPY --chmod=644 settings.yml /etc/searxng/settings.yml`, back to `USER searxng`; `ENV SEARXNG_BASE_URL="https://alpharomercoma-searxng.hf.space/"`. No CMD override (base entrypoint serves on 8080).

**Create + push:**
```bash
hf repos create alpharomercoma/searxng --type space --space-sdk docker --private
hf spaces secrets add alpharomercoma/searxng -s SEARXNG_SECRET="$(openssl rand -hex 32)"
hf upload alpharomercoma/searxng space . --repo-type space
hf spaces wait alpharomercoma/searxng   # then check logs if build fails
```

**Decision gate (2 min):** `curl -H "Authorization: Bearer $HF_TOKEN" "https://alpharomercoma-searxng.hf.space/search?q=test&format=json"`.
- 200 → keep Space **private**, put read-scope `HF_TOKEN` in Vercel env. (Bearer access to private Docker Spaces is documented-general but unverified for Docker specifically.)
- Blocked → flip Space public; protection then relies on our token-gated `/api/search`; note tradeoff (raw hf.space JSON endpoint open) in README.

Known limitation: free Spaces sleep after 48h idle → optional Vercel cron warm ping (Phase 5).

## Phase 3 — Server core: SearXNG client + API routes

**`src/lib/searxng.ts`** (server-only; used directly by the results page AND `/api/search` — UI never round-trips through the API route):
- URL: `${SEARXNG_URL}/search?q=…&format=json` + `categories`, `pageno`, `time_range` (day|week|month|year), `safesearch`, `language`.
- Header `Authorization: Bearer ${HF_TOKEN}` only when set; `cache: 'no-store'`; `AbortSignal.timeout(25_000)` (Space cold starts).
- Upstream JSON top-level: `query, results, answers, corrections, infoboxes, suggestions, unresponsive_engines` — **no reliable `number_of_results`** in current master; pagination is prev/next only, `hasMore = results.length > 0`.
- Defensive normalizer (results are dynamic dicts): map `content→snippet`, `engines ?? [engine]`, `thumbnail||img_src`, every field `?? null`, drop items without `url`. Handle `answers` as both legacy strings and `{answer,url,engine}` objects.

**`src/app/api/search/route.ts`** (GET): params `q` (required, else 400), `category`, `time_range`, `page`, `safesearch`, `language`. If `SEARCH_API_TOKEN` env set → require bearer, else 401. Upstream failure → 502. 200 body: `{ query, category, page, results[], answers[], infoboxes[], suggestions[], meta: { source, tookMs, hasMore } }`. `Cache-Control: no-store`.

**`src/app/api/answer/route.ts`** (POST `{ query, results? }`): take top-8 sources (passed in or fetched), `streamText({ model: process.env.ANSWER_MODEL ?? 'anthropic/claude-sonnet-4.5', system: cite-only-from-numbered-sources, prompt: numbered sources })`, return `result.toTextStreamResponse()` (fallback if absent from ai@6 typings: `new Response(result.textStream.pipeThrough(new TextEncoderStream()))`). `export const maxDuration = 60`. Auth: allow **either** valid `SEARCH_API_TOKEN` bearer **or** same-origin browser request (`Sec-Fetch-Site: same-origin`) — keeps the client panel working while blocking drive-by Gateway-credit burn.

## Phase 4 — UI (invoke frontend-design skill first)

Files under `src/`: `app/page.tsx` (home: wordmark, centered SearchBar, category select), `app/search/page.tsx` (server component; **Next 16: `await searchParams`**), components: `search-bar`, `category-tabs` (general|images|news|videos, params preserved), `time-range-select`, `result-card` (domain line, title link, snippet, muted engine badges, relative date for news), `image-result-grid` (plain `<img loading="lazy" referrerPolicy="no-referrer">` — avoids next/image remotePatterns for arbitrary hosts), `answer-panel`, `pagination` (prev/next), `theme-toggle`, `keyboard-shortcuts` (`/` focus, `Esc` blur, `[`/`]` page nav).

- All state in URL params; no client store. Upstream failure → inline retry state, never a 500.
- `answer-panel` (client): custom ~30-line streaming hook (`fetch` POST → `res.body.getReader()` + TextDecoder; version-proof vs useCompletion drift). Auto-start for `category=general && page===1`; AbortController cleanup; render `[n]` as superscript anchors to `#result-n`; collapsible numbered source chips; states idle→streaming (caret)→done/error (quiet).
- Theme: Tailwind v4 class-strategy dark variant, no-flash inline script in layout (localStorage → prefers-color-scheme).
- Design: refined minimal — typography-led, neutral palette + one restrained accent, ~42rem result column, hairline dividers, 150ms fades. Final direction from the frontend-design skill pass.

## Phase 5 — Deploy

```bash
vercel link
vercel env add SEARXNG_URL production      # + preview; https://alpharomercoma-searxng.hf.space
vercel env add HF_TOKEN production         # if private-Space path
vercel env add SEARCH_API_TOKEN production # optional agent auth
vercel env pull .env.local                 # local dev (also pulls OIDC token)
vercel deploy && vercel deploy --prod
```
Alternative: Vercel MCP `deploy_to_vercel`. Optional `vercel.json` cron (`0 */12 * * *` → `/api/warm` hitting `${SEARXNG_URL}/search?q=ping&format=json`) to dodge the 48h Space sleep. Commit everything at repo root (scaffold ran `git init`); `space/` redeploys via `hf upload`, no submodules.

## Verification (end-to-end)

1. Space RUNNING; curl with bearer → 200 JSON with populated `results[]`; without bearer → blocked (or documented-public).
2. `npm run dev`: home renders, `/` key focuses input, search navigates; `/search?q=…` shows results + engine badges; images tab renders grid; time-range + pagination preserve `q`; answer panel streams with working `[n]` citation anchors.
3. `curl localhost:3000/api/search?q=test` matches contract; with token set: 401 without header, 200 with.
4. `curl -N -X POST .../api/answer` streams text.
5. Theme toggle persists, no flash. `npm run build` clean.
6. Production: repeat searches + answer streaming on the vercel.app URL (proves OIDC Gateway auth); agent-style curl with `SEARCH_API_TOKEN` from outside; UI screenshot check via chrome-devtools/playwright MCP.

## Risks / notes

- Private-Space bearer auth unverified for Docker Spaces → tested at the Phase 2 gate with public+token fallback ready.
- `searxng/searxng:latest` is a rolling tag; pin a dated tag if it ever breaks.
- `result.toTextStreamResponse()` in ai@6: high confidence, one-line fallback included.
- Per brainstorming skill: after approval, copy this plan into `docs/superpowers/specs/2026-07-06-searxng-nextjs-vercel-design.md` in the repo and commit it as the spec of record.

---

## Post-implementation amendments (2026-07-06)

1. **Backend moved from HF Space to Render.** The HF Docker Space built and
   served authenticated JSON correctly, but HF auto-flagged it as abusive
   and paused it (platform-wide SearXNG crackdown). The backend now runs as
   a Render free-tier image-backed service `chorus-sxng-8387ba.onrender.com`
   (official image + settings.yml Secret File + SEARXNG_SETTINGS_PATH).
   See `render/README.md`. `space/` retained pending appeal.
2. **HF_TOKEN dropped** from Vercel env (Render instance is public;
   protection = random name suffix + token-gated app API, per the approved
   public-fallback tradeoff).
3. **/api/answer auth upgraded** from Sec-Fetch-Site (spoofable) to a
   short-lived server-minted HMAC token bound to the query; URL schemes from
   engines validated to http(s) in the normalizer (security review findings).
4. **ANSWER_MODEL defaults to anthropic/claude-haiku-4.5** — the Gateway
   free tier restricts Sonnet/Opus; Haiku is available and faster for
   streaming. Override via env after topping up credits if desired.
