import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, lancamentosTable } from "@workspace/db";
import {
  ListLancamentosParams,
  UpdateLancamentoParams,
  UpdateLancamentoBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function normalizeLancamento(l: typeof lancamentosTable.$inferSelect) {
  return {
    ...l,
    valor: parseFloat(l.valor),
    comprovanteValor: l.comprovanteValor != null ? parseFloat(l.comprovanteValor) : null,
    flagDuplicata: l.flagDuplicata === "true",
    flagAtipico: l.flagAtipico === "true",
  };
}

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

  res.json(lancamentos.map(normalizeLancamento));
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
  if (body.data.statusAuditoria !== undefined) updateData.statusAuditoria = body.data.statusAuditoria;
  if (body.data.comprovanteUrl !== undefined) updateData.comprovanteUrl = body.data.comprovanteUrl;
  if (body.data.comprovanteValor !== undefined) updateData.comprovanteValor = String(body.data.comprovanteValor);
  if ("obraId" in body.data && body.data.obraId !== undefined) updateData.obraId = body.data.obraId;

  // Auto-detect divergence: if comprovante value differs from lancamento value by >0.01
  if (body.data.comprovanteUrl !== undefined && body.data.comprovanteValor !== undefined) {
    const [current] = await db.select().from(lancamentosTable).where(eq(lancamentosTable.id, params.data.id));
    if (current) {
      const lancamentoValor = parseFloat(current.valor);
      const diff = Math.abs(lancamentoValor - body.data.comprovanteValor);
      if (diff > 0.01) {
        updateData.statusAuditoria = "divergente";
      } else if (body.data.statusAuditoria === undefined) {
        updateData.statusAuditoria = "conciliado";
      }
    }
  }

  const [updated] = await db
    .update(lancamentosTable)
    .set(updateData)
    .where(eq(lancamentosTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Lançamento não encontrado" });
    return;
  }

  res.json(normalizeLancamento(updated));
});

export default router;
