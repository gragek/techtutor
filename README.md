# TechTutor

Patient, step-by-step technology help for older adults and non-technical users:
an AI chat assistant with read-aloud answers, FAQ guides, a web app (PWA) and an
Expo mobile app, backed by an Express + Postgres API that uses OpenAI.

## Run locally

Requires Node >= 22.9, pnpm and Postgres 16.

```sh
pnpm install
cp .env.example .env   # set DATABASE_URL and OPENAI_API_KEY at minimum
pnpm db:push           # create tables
pnpm dev               # web on http://localhost:4200, API on http://localhost:4201
```

Other commands:

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm --filter @workspace/tech-tutor-mobile run dev   # Expo dev server on :4202
```

See [AGENTS.md](AGENTS.md) for the project layout, environment variables,
conventions and gotchas.
