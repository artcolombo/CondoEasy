import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, lancamentosTable } from "@workspace/db";
import {
  ListLancamentosParams,
  UpdateLancamentoParams,
  UpdateLancamentoBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/auditorias/:auditoriaId/lancamentos", async (req, res): Promise<void> => {
  const params = ListLancamentosParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const lancamentos = await db
    .select()
    .from(lancamentosTable)
    .where(eq(lancamentosTable.auditoriaId, params.data.auditoriaId))
    .orderBy(lancamentosTable.data);

  res.json(
    lancamentos.map((l) => ({
      ...l,
      valor: parseFloat(l.valor),
      flagDuplicata: l.flagDuplicata === "true",
      flagAtipico: l.flagAtipico === "true",
    }))
  );
});

router.patch("/lancamentos/:id", async (req, res): Promise<void> => {
  const params = UpdateLancamentoParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateLancamentoBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (body.data.categoria !== undefined) updateData.categoria = body.data.categoria;
  if (body.data.observacao !== undefined) updateData.observacao = body.data.observacao;
  if (body.data.flagDuplicata !== undefined) updateData.flagDuplicata = body.data.flagDuplicata ? "true" : "false";
  if (body.data.flagAtipico !== undefined) updateData.flagAtipico = body.data.flagAtipico ? "true" : "false";

  const [updated] = await db
    .update(lancamentosTable)
    .set(updateData)
    .where(eq(lancamentosTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Lançamento não encontrado" });
    return;
  }

  res.json({
    ...updated,
    valor: parseFloat(updated.valor),
    flagDuplicata: updated.flagDuplicata === "true",
    flagAtipico: updated.flagAtipico === "true",
  });
});

export default router;
