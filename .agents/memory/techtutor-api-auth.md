---
name: TechTutor API cookie auth
description: The shared TechTutor API server uses cookie-based ownership; rules for any client (web, mobile/Expo) talking to it.
---

# TechTutor API cookie auth

The Express API server (`artifacts/api-server`) authenticates every request via an
anonymous cookie (set on first request) plus an optional signed session cookie, and
enforces per-conversation ownership. Conversation/message endpoints will return
**404** if the request doesn't carry the same cookie used to create the conversation.

**Rule:** Any manual `fetch` to this API that isn't routed through the generated
client (`@workspace/api-client-react` `customFetch`, which already defaults
`credentials: "include"`) MUST set `credentials: "include"`. This includes the
Expo app's SSE streaming call and its raw TTS fetch.

**Why:** The generated client forces credentials, but hand-written fetches (SSE
streaming via `expo/fetch`, the TTS endpoint which isn't in the OpenAPI spec) do
not. Omitting credentials creates conversations under one cookie and then sends
messages without it, tripping the ownership check → 404 and broken chat.

**How to apply:** When adding any new direct call to this API from a client, set
`credentials: "include"`. When chat suddenly returns 404 on
`/openai/conversations/:id/messages`, suspect a missing-cookie request first.

## Related: DB schema drift on auth columns
The `conversations` table has `user_id` / `anonymous_id` columns. If a fresh/stale
dev DB errors with `column "user_id" ... does not exist`, run
`pnpm --filter @workspace/db run push` to sync the dev schema before testing chat.
