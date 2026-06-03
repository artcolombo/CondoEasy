---
name: Orval query-param collision
description: Inline query params on GET operations cause TS2308 name collision in the api-zod barrel.
---

## Rule
Never add inline `in: query` parameters to GET operations in `lib/api-spec/openapi.yaml`. Orval generates a `<OperationIdPascal>Params` Zod schema in `api.ts` AND a TypeScript interface in `generated/types/`, and both get re-exported via `export *` in the barrel, causing TS2308.

**Why:** The `lib/api-zod` barrel uses `export * from "./generated/api"` and `export * from "./generated/types"`. When the same name exists in both, TypeScript errors.

**How to apply:** If filtering/query params are needed, handle them server-side from path params, or add a dedicated filter endpoint. Alternatively, define the params as a `$ref` to a named component schema — but even then, confirm Orval doesn't duplicate the name.
