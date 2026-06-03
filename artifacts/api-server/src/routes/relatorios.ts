import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, lancamentosTable, extratosTable } from "@workspace/db";
import {
  GetSumarioParams,
  GetRelatorioParams,
  GetCategoriaTotaisParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function buildSumario(auditoriaId: number) {
  const lancamentos = await db
    .select()
    .from(lancamentosTable)
    .where(eq(lancamentosTable.auditoriaId, auditoriaId));

  const [extratoCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(extratosTable)
    .where(eq(extratosTable.auditoriaId, auditoriaId));

  let totalCreditos = 0;
  let totalDebitos = 0;
  let duplicatasCount = 0;
  let atipicoCount = 0;

  const categoriaMap: Record<string, { total: number; count: number }> = {};

  for (const l of lancamentos) {
    const valor = parseFloat(l.valor);
    if (l.tipo === "credito") totalCreditos += valor;
    else totalDebitos += valor;
    if (l.flagDuplicata === "true") duplicatasCount++;
    if (l.flagAtipico === "true") atipicoCount++;

    if (!categoriaMap[l.categoria]) categoriaMap[l.categoria] = { total: 0, count: 0 };
    if (l.tipo === "debito") {
      categoriaMap[l.categoria].total += valor;
    }
    categoriaMap[l.categoria].count++;
  }

  const totalDebitsForPercent = Object.values(categoriaMap).reduce((sum, c) => sum + c.total, 0);

  const distribuicaoCategorias = Object.entries(categoriaMap).map(([categoria, data]) => ({
    categoria,
    total: data.total,
    count: data.count,
    percentual: totalDebitsForPercent > 0 ? Math.round((data.total / totalDebitsForPercent) * 100 * 10) / 10 : 0,
  })).sort((a, b) => b.total - a.total);

  return {
    totalLancamentos: lancamentos.length,
    totalCreditos,
    totalDebitos,
    saldo: totalCreditos - totalDebitos,
    totalExtratos: extratoCount?.count ?? 0,
    duplicatasCount,
    atipicoCount,
    semDocumentoCount: 0,
    distribuicaoCategorias,
  };
}

router.get("/auditorias/:auditoriaId/sumario", async (req, res): Promise<void> => {
  const params = GetSumarioParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const sumario = await buildSumario(params.data.auditoriaId);
  res.json(sumario);
});

router.get("/auditorias/:auditoriaId/categorias-totais", async (req, res): Promise<void> => {
  const params = GetCategoriaTotaisParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const sumario = await buildSumario(params.data.auditoriaId);
  res.json(sumario.distribuicaoCategorias);
});

router.get("/auditorias/:auditoriaId/relatorio", async (req, res): Promise<void> => {
  const params = GetRelatorioParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const lancamentos = await db
    .select()
    .from(lancamentosTable)
    .where(eq(lancamentosTable.auditoriaId, params.data.auditoriaId));

  const normalized = lancamentos.map((l) => ({
    ...l,
    valor: parseFloat(l.valor),
    flagDuplicata: l.flagDuplicata === "true",
    flagAtipico: l.flagAtipico === "true",
  }));

  const duplicatas = normalized.filter((l) => l.flagDuplicata);
  const atipicos = normalized.filter((l) => l.flagAtipico);
  const semDocumento: typeof normalized = [];

  const sumario = await buildSumario(params.data.auditoriaId);

  res.json({
    auditoriaId: params.data.auditoriaId,
    geradoEm: new Date().toISOString(),
    duplicatas,
    atipicos,
    semDocumento,
    resumo: sumario,
  });
});

export default router;
