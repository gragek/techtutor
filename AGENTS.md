# TechTutor

TechTutor is an AI technology-help companion for older adults and non-technical
users. People ask questions in plain language (typed, spoken, or with a photo of
their screen) and get patient, step-by-step answers, read aloud if they want.

- **Web app** (`artifacts/tech-tutor`): React + Vite PWA. Ask for help (streaming
  chat with inline images), FAQ guides, conversation history, sharing, settings
  (font size, read-aloud, optional "use my own OpenAI key" developer mode),
  email sign-in, free-tier usage and TechTutor Plus subscription.
- **Mobile app** (`artifacts/tech-tutor-mobile`): Expo / React Native app with
  the same features against the same API.
- **API server** (`artifacts/api-server`): Express 5 + Postgres (Drizzle ORM).
  OpenAI for chat (gpt-4o / gpt-4o-mini), image generation (gpt-image-1),
  text-to-speech (gpt-audio, "nova" voice) and moderation. Stripe for the
  subscription.

## Stack

- pnpm workspace monorepo, TypeScript 5.9 everywhere
- Node.js >= 22.9 (developed on Node 26; uses `--env-file-if-exists` and `process.loadEnvFile`)
- Express 5, pino logging, esbuild bundle (`dist/index.mjs`)
- PostgreSQL 16 + Drizzle ORM (`drizzle-kit push`, no migration files)
- Validation: Zod (`zod/v4` in hand-written code), `drizzle-zod`
- API contract: OpenAPI (`lib/api-spec/openapi.yaml`) -> Orval -> React Query hooks + Zod schemas
- Web: React 19.1, Vite 7, Tailwind 4, shadcn/ui (Radix), wouter, TanStack Query
- Mobile: Expo SDK 54, expo-router, React Native 0.81
- Tests: Vitest (web uses happy-dom + Testing Library; API uses supertest)

## Layout

```
artifacts/
  api-server/          Express API (src/app.ts, src/index.ts, src/routes/*, src/lib/*)
  tech-tutor/          Web app (src/pages, src/components, src/lib)
  tech-tutor-mobile/   Expo app (app/ routes, components/, contexts/, lib/api.ts)
lib/
  api-spec/            openapi.yaml + orval.config.ts (codegen source of truth)
  api-client-react/    Generated React Query hooks + customFetch (src/generated is generated)
  api-zod/             Generated Zod schemas used by the API for request validation
  db/                  Drizzle schema (src/schema), pool/db export, sql/ reference scripts
  integrations-openai-ai-server/  Shared server-side OpenAI client, image and audio helpers
  integrations-openai-ai-react/   Browser audio hooks (currently unused by the apps)
scripts/               Small workspace scripts; db-backup.sh (pg_dump runbook)
```

## Local setup

Prerequisites: Node >= 22.9, pnpm (the lockfile is pnpm; developed with pnpm 11),
and a Postgres 16 database.

```sh
pnpm install
cp .env.example .env        # then fill in DATABASE_URL, OPENAI_API_KEY, ...
pnpm db:push                # create/update tables from lib/db/src/schema
pnpm dev                    # API on :4201 + web on :4200 (web proxies /api to the API)
```

Open http://localhost:4200.

Ports (defaults; override with `PORT=...` per process):

| Process | Default port | Command |
| --- | --- | --- |
| Web (Vite dev / preview) | 4200 | `pnpm --filter @workspace/tech-tutor run dev` |
| API server | 4201 | `pnpm --filter @workspace/api-server run dev` |
| Expo dev server (Metro) | 4202 | `pnpm --filter @workspace/tech-tutor-mobile run dev` |

The web dev port is read from `PORT` in the shell only; `PORT` in `.env` is the
API's port. If you move the API, set `VITE_DEV_API_PROXY` so the web proxy follows.

### Environment

All configuration lives in one `.env` at the repository root (git-ignored).
`.env.example` documents every variable. Who reads it:

- API server: `node --env-file-if-exists=../../.env` in its `start` script.
- API tests: `artifacts/api-server/vitest.config.ts` loads it.
- drizzle-kit: `lib/db/drizzle.config.ts` loads it.
- Web: `vite.config.ts` reads `BASE_PATH` / `VITE_DEV_API_PROXY` from it and
  exposes only `VITE_*` keys to the browser bundle (`envDir` is the repo root).
- Expo reads `EXPO_PUBLIC_*` from the shell or `artifacts/tech-tutor-mobile/.env`,
  not from the root file.

Variables already set in the shell take precedence over `.env`.

Key variables:

- `DATABASE_URL` (required)
- `OPENAI_API_KEY` (required for any AI feature), optional `OPENAI_BASE_URL`.
  Without a key the API still starts and serves non-AI routes; AI requests fail
  with an "OPENAI_API_KEY is not set" error (TTS: 503 `openai_not_configured`;
  chat: 502 with that message), and a warning is logged at startup.
- `SESSION_SECRET` (required in production), `CORS_ORIGIN` (required in production),
  `COOKIE_SECURE=true` behind HTTPS, `APP_PUBLIC_URL` for Stripe return links.
- Stripe: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`.
  Billing is reported as "not configured" until key and price are set.
- Email sign-in: `RESEND_API_KEY` or `SMTP_*`. Without either, codes are logged
  and, outside production, returned in the API response as `devCode`.

## Commands

```sh
pnpm dev                 # API + web together
pnpm typecheck           # tsc --build for lib/* then each app (incl. mobile)
pnpm test                # vitest in web and API (API tests need DATABASE_URL)
pnpm build               # typecheck, then build API (esbuild) and web (vite)
pnpm db:push             # drizzle-kit push (dev schema sync)
pnpm --filter @workspace/api-spec run codegen   # regenerate client + Zod from openapi.yaml
pnpm --filter @workspace/tech-tutor run serve   # preview the production web build on :4200
pnpm --filter @workspace/api-server run start   # run the built API (dist/index.mjs)
```

The API `dev` script builds once and starts; it does not watch. Re-run it after
changing server code.

## Database

- Schema lives in `lib/db/src/schema/*.ts`; apply with `pnpm db:push`. There are no
  migration files. `lib/db/sql/*.sql` are hand-written equivalents of each phase,
  kept for reference and for databases where `push` is not used.
  `faq_trgm_indexes.sql` (pg_trgm search indexes) is optional and manual.
- Tables: `conversations`, `messages`, `faq_topics`, `users`, `auth_codes`,
  `conversation_shares`, `search_events`, `subscriptions`, `usage_counters`.
- FAQ guides exist only as database rows (there is no seed script). A fresh
  database has an empty FAQ list; restore a dump or add topics through the
  admin endpoints (`FAQ_ADMIN_TOKEN`, `X-Admin-Token` header) or the web
  admin page.
- `scripts/db-backup.sh [dir]` writes a gzipped `pg_dump` to `./backups/` (ignored).

## Conventions

- **API contract first.** Add or change endpoints in `lib/api-spec/openapi.yaml`,
  run codegen, then implement the route using the generated Zod schemas from
  `@workspace/api-zod`. Never edit `src/generated/` by hand.
- **Auth is cookie-based.** Every request gets an anonymous cookie (`tt_anon`);
  signing in by email code adds a signed session cookie (`tt_session`).
  Conversations are owned by user or anonymous id, and the conversation/message
  routes return 404 to anyone else. The generated client's `customFetch` sends
  `credentials: "include"`; any hand-written `fetch` to the API (SSE streaming,
  TTS, mobile `expo/fetch` calls) must set `credentials: "include"` too. A sudden
  404 on `/openai/conversations/:id/messages` usually means a request went out
  without the cookie.
- **OpenAI access** goes through `@workspace/integrations-openai-ai-server`
  (`openai`, `getOpenAIClientOptions`). The shared client is created lazily. When
  a request carries `X-Custom-Api-Key` (developer mode), a per-request client is
  built with that key and usage limits are skipped.
- **Usage limits and billing** live in `artifacts/api-server/src/lib/billing/`.
  The Stripe webhook route is mounted before the JSON body parser because it
  needs the raw body.
- **Expo native-only modules** (for example `expo-speech-recognition`) crash at
  import time in Expo Go. Load them with `require` inside `try/catch`, pick the
  real or stub hook at module level, and hide the feature when it is unavailable.
  Expo web often has a browser implementation, so a feature can work on web and
  still crash on a device.
- `react` / `react-dom` are pinned to 19.1.0 in the pnpm catalog because Expo 54
  requires that exact version. Do not bump them independently.
- The shadcn/ui components in `artifacts/tech-tutor/src/components/ui` are
  customized (comments mark the differences); re-generating them will lose that.

## Mobile app

- `pnpm --filter @workspace/tech-tutor-mobile run dev` starts Metro on 4202.
- API URL: `EXPO_PUBLIC_API_URL` (inlined at bundle time). If unset in
  development, the app calls `http://<Metro host>:4201`, so a phone on the same
  network reaches the API on your machine (the API listens on all interfaces).
- Native builds: `ios` / `android` scripts (`expo run:*`) and `prebuild:native`
  regenerate the git-ignored `ios/` and `android/` folders.
- `build:expo-go` / `serve:expo-go` (scripts/build.js, server/serve.js) produce and
  serve a static Expo Go export. They need `EXPO_GO_HOST_URL` (the public https
  URL that will serve `static-build/`) and use `EXPO_PUBLIC_API_URL`, defaulting
  to that same host. They are not part of `pnpm build`.

## Gotchas

- `pnpm-workspace.yaml` sets `minimumReleaseAge: 1440`: packages published less
  than a day ago will not install. Do not remove it; add a narrow
  `minimumReleaseAgeExclude` entry if something urgent is needed.
- Install scripts only run for packages listed under `allowBuilds` (pnpm 11).
- `esbuild` is overridden to a single version workspace-wide (drizzle-kit pulls an
  older, vulnerable one otherwise).
- Node 25+ defines an experimental global `localStorage` that hides happy-dom's;
  `artifacts/tech-tutor/vitest.setup.ts` replaces it. Keep that when touching test setup.
- `lib/integrations-openai-ai-server/src/audio` uses `ffmpeg` for audio format
  conversion. Only the speech-to-text helpers need it, and no route uses them yet.

## Hosting

Production hosting is not set up yet. The API needs Node and Postgres; the web
app builds to static files (`artifacts/tech-tutor/dist/public`, SPA fallback to
`index.html`) and expects `/api` on the same origin, or a reverse proxy that
routes `/api` to the API server. Set `NODE_ENV=production`, `SESSION_SECRET`,
`CORS_ORIGIN`, `COOKIE_SECURE=true` and `APP_PUBLIC_URL` there.
