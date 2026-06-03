import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, lancamentosTable, extratosTable } from "@workspace/db";
import {
  GetSumarioParams,
  GetRelatorioParams,
  GetCategoriaTotaisParams,
  GetAlertasParams,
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
  let semComprovanteCount = 0;
  let divergentesCount = 0;

  const categoriaMap: Record<string, { total: number; count: number }> = {};

  for (const l of lancamentos) {
    const valor = parseFloat(l.valor);
    if (l.tipo === "credito") totalCreditos += valor;
    else totalDebitos += valor;
    if (l.flagDuplicata === "true") duplicatasCount++;
    if (l.flagAtipico === "true") atipicoCount++;
    if (l.tipo === "debito" && !l.comprovanteUrl) semComprovanteCount++;
    if (l.statusAuditoria === "divergente") divergentesCount++;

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
    semComprovanteCount,
    divergentesCount,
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

router.get("/auditorias/:auditoriaId/alertas", async (req, res): Promise<void> => {
  const params = GetAlertasParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const lancamentos = await db
    .select()
    .from(lancamentosTable)
    .where(eq(lancamentosTable.auditoriaId, params.data.auditoriaId));

  const alertas = [];

  const semComprovante = lancamentos.filter(l => l.tipo === "debito" && !l.comprovanteUrl);
  if (semComprovante.length > 0) {
    alertas.push({
      tipo: "sem_comprovante",
      mensagem: `${semComprovante.length} débito${semComprovante.length > 1 ? "s" : ""} no extrato não possuem comprovante anexo.`,
      count: semComprovante.length,
      lancamentos: semComprovante.map(normalizeLancamento),
    });
  }

  const divergentes = lancamentos.filter(l => l.statusAuditoria === "divergente");
  if (divergentes.length > 0) {
    alertas.push({
      tipo: "valor_divergente",
      mensagem: `${divergentes.length} comprovante${divergentes.length > 1 ? "s" : ""} ${divergentes.length > 1 ? "possuem valores divergentes" : "possui valor divergente"} do extrato.`,
      count: divergentes.length,
      lancamentos: divergentes.map(normalizeLancamento),
    });
  }

  const duplicatas = lancamentos.filter(l => l.flagDuplicata === "true");
  if (duplicatas.length > 0) {
    alertas.push({
      tipo: "duplicata",
      mensagem: `${duplicatas.length} possível${duplicatas.length > 1 ? "is duplicata" : " duplicata"} identificada${duplicatas.length > 1 ? "s" : ""} no extrato.`,
      count: duplicatas.length,
      lancamentos: duplicatas.map(normalizeLancamento),
    });
  }

  const atipicos = lancamentos.filter(l => l.flagAtipico === "true");
  if (atipicos.length > 0) {
    alertas.push({
      tipo: "atipico",
      mensagem: `${atipicos.length} lançamento${atipicos.length > 1 ? "s" : ""} com valor atípico identificado${atipicos.length > 1 ? "s" : ""}.`,
      count: atipicos.length,
      lancamentos: atipicos.map(normalizeLancamento),
    });
  }

  res.json(alertas);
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

  const normalized = lancamentos.map(normalizeLancamento);

  const duplicatas = normalized.filter((l) => l.flagDuplicata);
  const atipicos = normalized.filter((l) => l.flagAtipico);
  const semDocumento = normalized.filter((l) => l.tipo === "debito" && !l.comprovanteUrl);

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
