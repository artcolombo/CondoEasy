---
name: Object storage lib composite tsconfig
description: lib/object-storage-web requires composite:true; artifact tsconfigs should NOT reference it via tsc project references.
---

## Rule
- `lib/object-storage-web/tsconfig.json` must have `composite: true`, `declarationMap: true`, `emitDeclarationOnly: true` so the root `tsconfig.json` solution file can reference it.
- Artifact `tsconfig.json` files (e.g. `artifacts/auditoria-facil/tsconfig.json`) should NOT add `lib/object-storage-web` to their `references` array. Vite resolves `@workspace/object-storage-web` through pnpm workspace symlinks, not tsc project references. Adding the reference causes TS6306 ("must have setting composite: true") if the lib wasn't built yet.

**Why:** React Vite artifacts use `moduleResolution: bundler` and don't emit declarations, so they don't need tsc project graph resolution for workspace libs — pnpm handles the linking. Only the root solution file needs the composite reference for `tsc --build` ordering.
