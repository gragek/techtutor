# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (gpt-4o for chat, gpt-image-1 for image generation, nova voice for TTS)

## Applications

### TechTutor (artifacts/tech-tutor)
AI-powered technology help companion for older adults and non-technical users. Features:
- **Ask for Help**: AI chat with streaming SSE responses, step-by-step guidance, inline AI-generated images
- **FAQ Topics**: Pre-built guides for common tasks (Wi-Fi, Email, Zoom, Printing, etc.)
- **Voice Input**: Browser SpeechRecognition API for hands-free questions
- **Text-to-Speech**: OpenAI TTS (nova voice) for reading answers aloud
- **Conversation History**: Persistent chat history with delete capability
- **Settings**: Font size adjustment, TTS preferences, developer mode (custom OpenAI API key)

### API Server (artifacts/api-server)
Express 5 backend serving:
- `/api/openai/*` — Conversation and message CRUD, streaming AI chat, TTS endpoint
- `/api/faq/*` — FAQ topic listing and detail
- `/api/healthz` — Health check

## Database Tables

- `conversations` — Chat conversation records
- `messages` — Individual messages within conversations
- `faq_topics` — Pre-built FAQ help topics with step-by-step guides (11 topics including Apple Wallet)

## Key Libraries

- `@workspace/integrations-openai-ai-server` — OpenAI SDK client (chat, TTS, audio)
- `@workspace/integrations-openai-ai-react` — React hooks for voice recording/playback
- `@workspace/api-client-react` — Generated React Query hooks from OpenAPI spec
- `@workspace/api-zod` — Generated Zod validation schemas from OpenAPI spec

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
