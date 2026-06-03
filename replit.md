# Auditoria Fácil Condomínios

Plataforma web para automatizar a análise de documentos financeiros de condomínios, auxiliando síndicos, conselhos fiscais e administradoras na conferência de prestações de contas.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at /api)
- `pnpm --filter @workspace/auditoria-facil run dev` — run the frontend (port 20485, served at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter, TanStack Query, Recharts, shadcn/ui
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/auditorias.ts` — DB schema: auditorias, extratos, lancamentos
- `artifacts/api-server/src/routes/` — Express route handlers (auditorias, extratos, lancamentos, relatorios)
- `artifacts/auditoria-facil/src/` — React frontend

## Architecture decisions

- Financial values stored as `text` in DB (Postgres `numeric` via string to avoid float precision issues)
- `flagDuplicata` and `flagAtipico` stored as `text("true"/"false")` for Drizzle compatibility; converted to booleans in route responses
- Auto-classification of expense categories by `historico` text matching at upload time
- Duplicate detection runs at extrato upload time (same date + value + historico)
- No binary PDF upload in MVP — users paste/enter transactions as JSON; demo data button fills the form

## Product

- **Dashboard** — overview of all auditorias, stats, recent activity
- **Auditorias** — create/delete audit sessions per condominium and period
- **Extrato upload** — enter bank statement transactions (with demo data fill)
- **Lançamentos** — transaction table with inline category reclassification, duplicate/atypical flags
- **Relatório** — audit report: flagged duplicates, atypical expenses, totals summary
- **Categoria breakdown** — Recharts pie/bar chart of expenses by category

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after every spec change
- Orval generates `<OperationId>Params` types for query params that collide with `lib/api-zod` barrel; remove inline query params from operations or move them out
- `pnpm --filter @workspace/auditoria-facil run dev` requires `PORT` and `BASE_PATH` env vars (set in artifact.toml `[services.env]`)
- Kill any lingering Vite process on port 20485 before restarting the workflow

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
