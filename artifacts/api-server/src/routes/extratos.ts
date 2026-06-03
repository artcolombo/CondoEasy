import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, extratosTable, lancamentosTable } from "@workspace/db";
import {
  ListExtratosParams,
  UploadExtratoParams,
  UploadExtratoBody,
  GetExtratoParams,
  DeleteExtratoParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function classifyCategoria(historico: string): string {
  const h = historico.toLowerCase();
  if (h.includes("agua") || h.includes("água") || h.includes("sabesp") || h.includes("copasa")) return "agua";
  if (h.includes("energia") || h.includes("light") || h.includes("cpfl") || h.includes("cemig") || h.includes("enel") || h.includes("eletropaulo")) return "energia";
  if (h.includes("elevador") || h.includes("thyssenkrupp") || h.includes("schindler") || h.includes("otis")) return "elevadores";
  if (h.includes("limpeza") || h.includes("porteiro") || h.includes("zelador") || h.includes("faxina")) return "limpeza";
  if (h.includes("segurança") || h.includes("seguranca") || h.includes("vigilancia") || h.includes("portaria")) return "seguranca";
  if (h.includes("manutencao") || h.includes("manutenção") || h.includes("reparo") || h.includes("conserto")) return "manutencao";
  if (h.includes("iptu") || h.includes("tributo") || h.includes("imposto") || h.includes("taxa")) return "tributos";
  if (h.includes("salario") || h.includes("salário") || h.includes("folha") || h.includes("funcionario") || h.includes("funcionário") || h.includes("holerite")) return "folha_pagamento";
  if (h.includes("fornecedor") || h.includes("empresa") || h.includes("servico") || h.includes("serviço")) return "fornecedores";
  return "outros";
}

function detectDuplicate(lancamentos: Array<{ data: string; valor: string; historico: string }>, idx: number): boolean {
  const current = lancamentos[idx];
  for (let i = 0; i < lancamentos.length; i++) {
    if (i === idx) continue;
    const other = lancamentos[i];
    if (
      other.data === current.data &&
      other.valor === current.valor &&
      other.historico.toLowerCase() === current.historico.toLowerCase()
    ) {
      return true;
    }
  }
  return false;
}

router.get("/auditorias/:auditoriaId/extratos", async (req, res): Promise<void> => {
  const params = ListExtratosParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const extratos = await db
    .select()
    .from(extratosTable)
    .where(eq(extratosTable.auditoriaId, params.data.auditoriaId))
    .orderBy(extratosTable.createdAt);

  res.json(extratos.map(e => ({
    ...e,
    totalCreditos: parseFloat(e.totalCreditos),
    totalDebitos: parseFloat(e.totalDebitos),
  })));
});

router.post("/auditorias/:auditoriaId/extratos", async (req, res): Promise<void> => {
  const pathParams = UploadExtratoParams.safeParse(req.params);
  if (!pathParams.success) {
    res.status(400).json({ error: pathParams.error.message });
    return;
  }

  const body = UploadExtratoBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { nomeArquivo, banco, mesReferencia, lancamentos } = body.data;
  const auditoriaId = pathParams.data.auditoriaId;

  let totalCreditos = 0;
  let totalDebitos = 0;

  const lancamentosProcessados = lancamentos.map((l, idx) => {
    const categoria = l.categoria ?? classifyCategoria(l.historico);
    const valor = Math.abs(Number(l.valor));
    if (l.tipo === "credito") totalCreditos += valor;
    else totalDebitos += valor;
    return { ...l, valor: String(valor), categoria };
  });

  const [extrato] = await db.insert(extratosTable).values({
    auditoriaId,
    nomeArquivo,
    banco,
    mesReferencia,
    totalCreditos: String(totalCreditos),
    totalDebitos: String(totalDebitos),
    totalLancamentos: lancamentos.length,
    status: "processado",
  }).returning();

  if (lancamentosProcessados.length > 0) {
    const insertValues = lancamentosProcessados.map((l, idx) => {
      const asList = lancamentosProcessados.map(x => ({
        data: x.data,
        valor: x.valor,
        historico: x.historico,
      }));
      return {
        extratoId: extrato.id,
        auditoriaId,
        data: l.data,
        historico: l.historico,
        valor: l.valor,
        tipo: l.tipo,
        categoria: l.categoria,
        flagDuplicata: detectDuplicate(asList, idx) ? "true" : "false",
        flagAtipico: "false",
      };
    });

    await db.insert(lancamentosTable).values(insertValues);
  }

  res.status(201).json({
    ...extrato,
    totalCreditos: parseFloat(extrato.totalCreditos),
    totalDebitos: parseFloat(extrato.totalDebitos),
  });
});

router.get("/auditorias/:auditoriaId/extratos/:extratoId", async (req, res): Promise<void> => {
  const params = GetExtratoParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [extrato] = await db
    .select()
    .from(extratosTable)
    .where(
      and(
        eq(extratosTable.id, params.data.extratoId),
        eq(extratosTable.auditoriaId, params.data.auditoriaId)
      )
    );

  if (!extrato) {
    res.status(404).json({ error: "Extrato não encontrado" });
    return;
  }

  const lancamentos = await db
    .select()
    .from(lancamentosTable)
    .where(eq(lancamentosTable.extratoId, extrato.id))
    .orderBy(lancamentosTable.data);

  res.json({
    ...extrato,
    totalCreditos: parseFloat(extrato.totalCreditos),
    totalDebitos: parseFloat(extrato.totalDebitos),
    lancamentos: lancamentos.map(l => ({
      ...l,
      valor: parseFloat(l.valor),
      flagDuplicata: l.flagDuplicata === "true",
      flagAtipico: l.flagAtipico === "true",
    })),
  });
});

router.delete("/auditorias/:auditoriaId/extratos/:extratoId", async (req, res): Promise<void> => {
  const params = DeleteExtratoParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(extratosTable)
    .where(
      and(
        eq(extratosTable.id, params.data.extratoId),
        eq(extratosTable.auditoriaId, params.data.auditoriaId)
      )
    )
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Extrato não encontrado" });
    return;
  }

  res.sendStatus(204);
});

export default router;
