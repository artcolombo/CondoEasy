---
name: Workflow port detection timing
description: Vite dev server starts successfully but workflow health check reports DIDNT_OPEN_A_PORT.
---

## Rule
Before restarting the `artifacts/auditoria-facil: web` workflow, always kill any lingering Vite process on port 20485:

```bash
lsof -ti:20485 | xargs kill -9 2>/dev/null
```

**Why:** A background Vite process left from a manual `pnpm run dev` run holds port 20485. When the workflow tries to start a new Vite instance, the port is taken. Vite may silently pick a different port or fail, so the health check reports the port never opened.

**How to apply:** Run the kill command before any `restart_workflow` call for the auditoria-facil artifact. The `workflow_timeout` can be increased to 90s as a secondary measure but the port conflict is the root cause.
