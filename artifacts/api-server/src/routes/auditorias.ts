import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, auditoriasTable, extratosTable, lancamentosTable } from "@workspace/db";
import {
  CreateAuditoriaBody,
  GetAuditoriaParams,
  DeleteAuditoriaParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/auditorias", async (_req, res): Promise<void> => {
  const auditorias = await db.select().from(auditoriasTable).orderBy(auditoriasTable.createdAt);

  const result = await Promise.all(
    auditorias.map(async (a) => {
      const [extratoCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(extratosTable)
        .where(eq(extratosTable.auditoriaId, a.id));
      const [lancCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(lancamentosTable)
        .where(eq(lancamentosTable.auditoriaId, a.id));
      return {
        ...a,
        totalExtratos: extratoCount?.count ?? 0,
        totalLancamentos: lancCount?.count ?? 0,
      };
    })
  );

  res.json(result);
});

router.post("/auditorias", async (req, res): Promise<void> => {
  const parsed = CreateAuditoriaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [auditoria] = await db.insert(auditoriasTable).values(parsed.data).returning();
  res.status(201).json({ ...auditoria, totalExtratos: 0, totalLancamentos: 0 });
});

router.get("/auditorias/:id", async (req, res): Promise<void> => {
  const params = GetAuditoriaParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [auditoria] = await db
    .select()
    .from(auditoriasTable)
    .where(eq(auditoriasTable.id, params.data.id));

  if (!auditoria) {
    res.status(404).json({ error: "Auditoria não encontrada" });
    return;
  }

  const [extratoCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(extratosTable)
    .where(eq(extratosTable.auditoriaId, auditoria.id));

  const [lancCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(lancamentosTable)
    .where(eq(lancamentosTable.auditoriaId, auditoria.id));

  res.json({
    ...auditoria,
    totalExtratos: extratoCount?.count ?? 0,
    totalLancamentos: lancCount?.count ?? 0,
  });
});

router.delete("/auditorias/:id", async (req, res): Promise<void> => {
  const params = DeleteAuditoriaParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(auditoriasTable)
    .where(eq(auditoriasTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Auditoria não encontrada" });
    return;
  }

  res.sendStatus(204);
});

export default router;
