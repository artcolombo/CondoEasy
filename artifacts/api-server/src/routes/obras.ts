import { Router, type IRouter } from "express";
import { eq, inArray, and } from "drizzle-orm";
import { db, obrasTable, lancamentosTable } from "@workspace/db";
import {
  ListObrasParams,
  CreateObraParams, CreateObraBody,
  GetObraParams,
  UpdateObraParams, UpdateObraBody,
  DeleteObraParams,
  LiberarObraParams,
  VincularLancamentosParams, VincularLancamentosBody,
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

function computeObraSummary(obra: typeof obrasTable.$inferSelect, lancamentos: (typeof lancamentosTable.$inferSelect)[]) {
  const debitosVinculados = lancamentos.filter(l => l.tipo === "debito");
  const totalVinculado = debitosVinculados.reduce((sum, l) => sum + parseFloat(l.valor), 0);
  return {
    ...obra,
    valorContratado: parseFloat(obra.valorContratado),
    totalVinculado,
    lancamentosCount: lancamentos.length,
  };
}

// GET /auditorias/:auditoriaId/obras
router.get("/auditorias/:auditoriaId/obras", async (req, res): Promise<void> => {
  const params = ListObrasParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const obras = await db.select().from(obrasTable)
    .where(eq(obrasTable.auditoriaId, params.data.auditoriaId))
    .orderBy(obrasTable.createdAt);

  const obraIds = obras.map(o => o.id);
  const allLancamentos = obraIds.length > 0
    ? await db.select().from(lancamentosTable).where(inArray(lancamentosTable.obraId, obraIds))
    : [];

  const lancamentosByObra = new Map<number, (typeof lancamentosTable.$inferSelect)[]>();
  for (const l of allLancamentos) {
    if (l.obraId != null) {
      if (!lancamentosByObra.has(l.obraId)) lancamentosByObra.set(l.obraId, []);
      lancamentosByObra.get(l.obraId)!.push(l);
    }
  }

  res.json(obras.map(o => computeObraSummary(o, lancamentosByObra.get(o.id) ?? [])));
});

// POST /auditorias/:auditoriaId/obras
router.post("/auditorias/:auditoriaId/obras", async (req, res): Promise<void> => {
  const params = CreateObraParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = CreateObraBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const [obra] = await db.insert(obrasTable).values({
    auditoriaId: params.data.auditoriaId,
    nome: body.data.nome,
    descricao: body.data.descricao ?? null,
    fornecedor: body.data.fornecedor ?? null,
    valorContratado: String(body.data.valorContratado),
    dataInicio: body.data.dataInicio ?? null,
    dataPrevisaoFim: body.data.dataPrevisaoFim ?? null,
  }).returning();

  res.status(201).json(computeObraSummary(obra, []));
});

// GET /obras/:id
router.get("/obras/:id", async (req, res): Promise<void> => {
  const params = GetObraParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [obra] = await db.select().from(obrasTable).where(eq(obrasTable.id, params.data.id));
  if (!obra) { res.status(404).json({ error: "Obra não encontrada" }); return; }

  const lancamentos = await db.select().from(lancamentosTable).where(eq(lancamentosTable.obraId, params.data.id));

  res.json({ ...computeObraSummary(obra, lancamentos), lancamentos: lancamentos.map(normalizeLancamento) });
});

// PATCH /obras/:id
router.patch("/obras/:id", async (req, res): Promise<void> => {
  const params = UpdateObraParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = UpdateObraBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const updateData: Record<string, unknown> = {};
  if (body.data.nome !== undefined) updateData.nome = body.data.nome;
  if (body.data.descricao !== undefined) updateData.descricao = body.data.descricao;
  if (body.data.fornecedor !== undefined) updateData.fornecedor = body.data.fornecedor;
  if (body.data.valorContratado !== undefined) updateData.valorContratado = String(body.data.valorContratado);
  if (body.data.status !== undefined) updateData.status = body.data.status;
  if (body.data.dataInicio !== undefined) updateData.dataInicio = body.data.dataInicio;
  if (body.data.dataPrevisaoFim !== undefined) updateData.dataPrevisaoFim = body.data.dataPrevisaoFim;
  if (body.data.dataFim !== undefined) updateData.dataFim = body.data.dataFim;

  const [updated] = await db.update(obrasTable).set(updateData).where(eq(obrasTable.id, params.data.id)).returning();
  if (!updated) { res.status(404).json({ error: "Obra não encontrada" }); return; }

  const lancamentos = await db.select().from(lancamentosTable).where(eq(lancamentosTable.obraId, params.data.id));
  res.json(computeObraSummary(updated, lancamentos));
});

// DELETE /obras/:id
router.delete("/obras/:id", async (req, res): Promise<void> => {
  const params = DeleteObraParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  // Unlink lancamentos before deleting
  await db.update(lancamentosTable)
    .set({ obraId: null, statusAuditoria: "pendente" })
    .where(and(eq(lancamentosTable.obraId, params.data.id), eq(lancamentosTable.statusAuditoria, "travado")));

  await db.delete(obrasTable).where(eq(obrasTable.id, params.data.id));
  res.status(204).end();
});

// POST /obras/:id/liberar
router.post("/obras/:id/liberar", async (req, res): Promise<void> => {
  const params = LiberarObraParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [obra] = await db.select().from(obrasTable).where(eq(obrasTable.id, params.data.id));
  if (!obra) { res.status(404).json({ error: "Obra não encontrada" }); return; }

  // Release all locked lancamentos linked to this obra
  await db.update(lancamentosTable)
    .set({ statusAuditoria: "pendente" })
    .where(and(eq(lancamentosTable.obraId, params.data.id), eq(lancamentosTable.statusAuditoria, "travado")));

  const [updated] = await db.update(obrasTable)
    .set({ status: "concluida", dataFim: new Date().toISOString() })
    .where(eq(obrasTable.id, params.data.id))
    .returning();

  const lancamentos = await db.select().from(lancamentosTable).where(eq(lancamentosTable.obraId, params.data.id));
  res.json(computeObraSummary(updated, lancamentos));
});

// POST /obras/:id/vincular-lancamentos
router.post("/obras/:id/vincular-lancamentos", async (req, res): Promise<void> => {
  const params = VincularLancamentosParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = VincularLancamentosBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const [obra] = await db.select().from(obrasTable).where(eq(obrasTable.id, params.data.id));
  if (!obra) { res.status(404).json({ error: "Obra não encontrada" }); return; }

  if (body.data.lancamentoIds.length > 0) {
    await db.update(lancamentosTable)
      .set({
        obraId: params.data.id,
        ...(body.data.travar ? { statusAuditoria: "travado" } : {}),
      })
      .where(inArray(lancamentosTable.id, body.data.lancamentoIds));
  }

  const lancamentos = await db.select().from(lancamentosTable).where(eq(lancamentosTable.obraId, params.data.id));
  res.json({ ...computeObraSummary(obra, lancamentos), lancamentos: lancamentos.map(normalizeLancamento) });
});

export default router;
