# Node.js Boilerplate

A production-ready Node.js/Express 5 API server boilerplate with TypeScript, PostgreSQL, and OpenAPI-first code generation.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/app.ts` — Express app setup (middleware, CORS, routing)
- `artifacts/api-server/src/routes/` — Route handlers (add new routers here)
- `artifacts/api-server/src/routes/index.ts` — Root router (mount sub-routers here)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle ORM schema definitions
- `lib/api-zod/src/generated/` — Generated Zod schemas (from codegen)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (from codegen)

## Architecture decisions

- OpenAPI-first: define endpoints in `openapi.yaml`, run codegen to get type-safe Zod validators (server) and React Query hooks (client)
- Pino for structured JSON logging — use `req.log` in route handlers, `logger` singleton elsewhere; never `console.log`
- All routes mounted under `/api` prefix (proxied by shared reverse proxy)
- Zod used for all request/response validation using generated schemas from OpenAPI spec

## Product

A boilerplate Node.js API server ready to extend with new routes, database schemas, and OpenAPI endpoints.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after editing `openapi.yaml`
- Never call `console.log` in server code — use `req.log` or the `logger` singleton
- Do not run `pnpm dev` at workspace root; start services via workflows

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
