# Agent Messages

Persistent chat rooms where a user can work with preset AI agents, route prompts in real time, and keep conversation history durable across refreshes.

## What ships in this MVP

- Durable rooms, messages, and agent catalog data
- Real-time room sync over Socket.IO
- Rule-based routing for unmentioned prompts
- Direct `@agent` routing for explicit turns
- Editable agent prompts, models, descriptions, and skills metadata
- OpenAI-backed agent replies with a local simulated fallback when no API key is present

## Current architecture

This repo stays intentionally simple for Phase 1:

- `server.ts`: custom Next.js + Socket.IO entrypoint
- `src/app`: web UI and API routes
- `src/lib/storage`: persistence adapters
- `src/lib/services`: routing and agent runtime
- `src/lib/db/schema.ts`: Drizzle schema for PostgreSQL

If `DATABASE_URL` is set, the app uses PostgreSQL through Drizzle-compatible schema definitions and a `pg` connection pool. Without it, the app falls back to a durable local JSON store in `.data/agent-messaging.json` so the MVP still runs locally.

## Quick start

```bash
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

```bash
npm run dev
npm run typecheck
npm test
npm run build
```

## Environment

- `DATABASE_URL`: optional PostgreSQL connection string
- `OPENAI_API_KEY`: optional; when unset, agent replies are simulated
- `OPENAI_BASE_URL`: optional override for OpenAI-compatible endpoints
- `AGENT_MODEL`: default model for seeded agents

## Deferred from Phase 1

- Authentication and multi-user ownership
- A2A federation and agent cards beyond local metadata
- MCP hot-loading and external tool marketplace
- Vector memory and replay tooling
- Mobile client and monorepo migration
