import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Relatorio } from "@workspace/api-client-react";

type AuditoriaInfo = {
  nome: string;
  condominio: string;
  periodo: string;
};

function brl(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function dt(isoDate: string) {
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

const CATEGORIAS: Record<string, string> = {
  manutencao: "Manutenção",
  agua: "Água",
  energia: "Energia Elétrica",
  administracao: "Administração",
  limpeza: "Limpeza",
  seguranca: "Segurança",
  jardinagem: "Jardinagem",
  fundo_reserva: "Fundo de Reserva",
  obras: "Obras",
  outros: "Outros",
};

export function generateRelatorio(relatorio: Relatorio, auditoria: AuditoriaInfo) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentW = pageW - margin * 2;

  // ─── HEADER ────────────────────────────────────────────────────────────────
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageW, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("RELATÓRIO DE AUDITORIA FINANCEIRA", margin, 12);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Auditoria Fácil Condomínios`, margin, 20);

  doc.setTextColor(148, 163, 184); // slate-400
  const geradoEm = relatorio.geradoEm ? dt(relatorio.geradoEm) : new Date().toLocaleDateString("pt-BR");
  doc.text(`Gerado em ${geradoEm}`, pageW - margin, 20, { align: "right" });

  // ─── AUDITORIA INFO ────────────────────────────────────────────────────────
  doc.setTextColor(15, 23, 42);
  let y = 38;

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(auditoria.nome, margin, y);
  y += 6;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text(`${auditoria.condominio}  ·  Período: ${auditoria.periodo}`, margin, y);
  y += 10;

  // thin separator line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  // ─── RESUMO FINANCEIRO ─────────────────────────────────────────────────────
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Resumo Financeiro", margin, y);
  y += 4;

  const resumo = relatorio.resumo!;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    head: [["Indicador", "Valor"]],
    body: [
      ["Total de Entradas (Créditos)", brl(resumo.totalCreditos)],
      ["Total de Saídas (Débitos)", brl(resumo.totalDebitos)],
      ["Saldo do Período", brl(resumo.saldo)],
      ["Total de Lançamentos", String(resumo.totalLancamentos)],
      ["Lançamentos sem Comprovante", String(resumo.semComprovanteCount ?? 0)],
      ["Lançamentos Divergentes", String(resumo.divergentesCount ?? 0)],
      ["Possíveis Duplicatas", String(resumo.duplicatasCount)],
      ["Valores Atípicos", String(resumo.atipicoCount)],
    ],
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9, fontStyle: "bold", cellPadding: 3 },
    bodyStyles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: { 0: { cellWidth: contentW * 0.65 }, 1: { cellWidth: contentW * 0.35, halign: "right", fontStyle: "bold" } },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    theme: "grid",
  });

  y = (doc as any).lastAutoTable.finalY + 10;

  // ─── DISTRIBUIÇÃO POR CATEGORIA ────────────────────────────────────────────
  if (resumo.distribuicaoCategorias && resumo.distribuicaoCategorias.length > 0) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Distribuição de Despesas por Categoria", margin, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      tableWidth: contentW,
      head: [["Categoria", "Total", "Nº Lançamentos", "% do Total"]],
      body: resumo.distribuicaoCategorias.map((c: { categoria: string; total: number; count: number; percentual: number }) => [
        CATEGORIAS[c.categoria] ?? c.categoria,
        brl(c.total),
        String(c.count),
        `${c.percentual.toFixed(1)}%`,
      ]),
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9, fontStyle: "bold", cellPadding: 3 },
      bodyStyles: { fontSize: 9, cellPadding: 2.5 },
      columnStyles: {
        0: { cellWidth: contentW * 0.40 },
        1: { cellWidth: contentW * 0.25, halign: "right" },
        2: { cellWidth: contentW * 0.20, halign: "center" },
        3: { cellWidth: contentW * 0.15, halign: "right" },
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      theme: "grid",
    });

    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // ─── HELPER: section table ─────────────────────────────────────────────────
  function addFlaggedSection(
    title: string,
    subtitle: string | null,
    headerColor: [number, number, number],
    rows: Array<[string, string, string, string?]>,
    hasCategory: boolean
  ) {
    if (!rows.length) return;

    if (y > 240) { doc.addPage(); y = 20; }

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`${title} (${rows.length})`, margin, y);
    y += 4;

    if (subtitle) {
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(100, 116, 139);
      doc.text(subtitle, margin, y);
      y += 4;
    }

    const head = hasCategory
      ? [["Data", "Histórico", "Categoria", "Valor"]]
      : [["Data", "Histórico", "Valor"]];

    const body = hasCategory
      ? rows.map(r => [r[0], r[1], r[3] ?? "", r[2]])
      : rows.map(r => [r[0], r[1], r[2]]);

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      tableWidth: contentW,
      head,
      body,
      headStyles: { fillColor: headerColor, textColor: 255, fontSize: 9, fontStyle: "bold", cellPadding: 3 },
      bodyStyles: { fontSize: 8.5, cellPadding: 2.5 },
      columnStyles: hasCategory
        ? {
            0: { cellWidth: 22 },
            1: { cellWidth: contentW - 22 - 34 - 28 },
            2: { cellWidth: 34 },
            3: { cellWidth: 28, halign: "right" },
          }
        : {
            0: { cellWidth: 22 },
            1: { cellWidth: contentW - 22 - 28 },
            2: { cellWidth: 28, halign: "right" },
          },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      theme: "grid",
    });

    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // ─── SEM COMPROVANTE ───────────────────────────────────────────────────────
  addFlaggedSection(
    "Débitos sem Comprovante",
    "Lançamentos de débito que não possuem comprovante de pagamento anexado.",
    [180, 60, 60],
    (relatorio.semDocumento ?? []).map(l => [dt(l.data), l.historico, brl(l.valor), undefined]),
    false
  );

  // ─── DUPLICATAS ────────────────────────────────────────────────────────────
  addFlaggedSection(
    "Possíveis Duplicidades",
    "Lançamentos com mesma data, valor e histórico — possíveis lançamentos em duplicidade.",
    [180, 60, 60],
    (relatorio.duplicatas ?? []).map(l => [dt(l.data), l.historico, brl(l.valor), undefined]),
    false
  );

  // ─── ATÍPICOS ──────────────────────────────────────────────────────────────
  addFlaggedSection(
    "Valores Atípicos",
    "Gastos significativamente acima da média da sua categoria no período.",
    [180, 120, 0],
    (relatorio.atipicos ?? []).map(l => [dt(l.data), l.historico, brl(l.valor), CATEGORIAS[l.categoria] ?? l.categoria]),
    true
  );

  // ─── FOOTER ────────────────────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(148, 163, 184);
    doc.line(margin, pageH - 12, pageW - margin, pageH - 12);
    doc.text("Auditoria Fácil Condomínios — documento gerado automaticamente", margin, pageH - 7);
    doc.text(`Página ${i} de ${pageCount}`, pageW - margin, pageH - 7, { align: "right" });
  }

  // ─── SAVE ──────────────────────────────────────────────────────────────────
  const filename = `auditoria-${auditoria.condominio.replace(/\s+/g, "-").toLowerCase()}-${auditoria.periodo.replace(/\s+/g, "-")}.pdf`;
  doc.save(filename);
}
