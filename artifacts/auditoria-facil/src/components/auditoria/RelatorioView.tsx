import { useState } from "react";
import {
  useGetRelatorio, getGetRelatorioQueryKey,
  useGetAuditoria, getGetAuditoriaQueryKey,
} from "@workspace/api-client-react";
import { formatCurrency, formatDate, CATEGORIAS_DISPLAY } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Copy, FileWarning, FileText, Download, CheckCircle2 } from "lucide-react";
import { generateRelatorio } from "@/lib/generateRelatorio";

export function RelatorioView({ auditoriaId }: { auditoriaId: number }) {
  const [exporting, setExporting] = useState(false);

  const { data: relatorio, isLoading: loadingRelatorio } = useGetRelatorio(auditoriaId, {
    query: { enabled: !!auditoriaId, queryKey: getGetRelatorioQueryKey(auditoriaId) }
  });

  const { data: auditoria, isLoading: loadingAuditoria } = useGetAuditoria(auditoriaId, {
    query: { enabled: !!auditoriaId, queryKey: getGetAuditoriaQueryKey(auditoriaId) }
  });

  const isLoading = loadingRelatorio || loadingAuditoria;

  const handleExportPdf = async () => {
    if (!relatorio || !auditoria) return;
    setExporting(true);
    try {
      await generateRelatorio(relatorio, {
        nome: auditoria.nome,
        condominio: auditoria.condominio,
        periodo: auditoria.periodo,
      });
    } finally {
      setExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!relatorio || !relatorio.resumo) return null;

  const { resumo, duplicatas, atipicos, semDocumento } = relatorio;
  const totalAlertas = (duplicatas?.length ?? 0) + (atipicos?.length ?? 0) + (semDocumento?.length ?? 0);

  return (
    <div className="space-y-8 bg-card border rounded-lg p-8">
      {/* Header */}
      <div className="flex justify-between items-start border-b pb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Relatório de Auditoria</h2>
          {auditoria && (
            <p className="text-muted-foreground mt-1 text-sm">
              <span className="font-medium text-foreground">{auditoria.condominio}</span>
              {" — "}{auditoria.periodo}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-0.5">
            Gerado em {formatDate(relatorio.geradoEm || new Date().toISOString())}
          </p>
        </div>
        <Button
          onClick={handleExportPdf}
          disabled={exporting || !auditoria}
          className="gap-2"
          data-testid="button-exportar-pdf"
        >
          {exporting
            ? <><Download className="h-4 w-4 animate-bounce" /> Gerando PDF...</>
            : <><Download className="h-4 w-4" /> Exportar PDF</>}
        </Button>
      </div>

      {/* Financial summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Total de Entradas</p>
          <p className="text-xl font-bold text-emerald-600">{formatCurrency(resumo.totalCreditos)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Total de Saídas</p>
          <p className="text-xl font-bold text-destructive">{formatCurrency(resumo.totalDebitos)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Saldo do Período</p>
          <p className={`text-xl font-bold ${resumo.saldo >= 0 ? "text-emerald-600" : "text-destructive"}`}>
            {formatCurrency(resumo.saldo)}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Volume</p>
          <p className="text-xl font-bold">{resumo.totalLancamentos} lançamentos</p>
        </div>
      </div>

      {/* Alert summary badges */}
      <div className="flex flex-wrap gap-2">
        <Badge
          variant="outline"
          className={`gap-1.5 ${(resumo.semComprovanteCount ?? 0) > 0 ? "border-red-200 bg-red-50 text-red-700" : "bg-muted text-muted-foreground"}`}
        >
          <FileWarning className="h-3 w-3" />
          {resumo.semComprovanteCount ?? 0} sem comprovante
        </Badge>
        <Badge
          variant="outline"
          className={`gap-1.5 ${(resumo.divergentesCount ?? 0) > 0 ? "border-amber-200 bg-amber-50 text-amber-700" : "bg-muted text-muted-foreground"}`}
        >
          <AlertTriangle className="h-3 w-3" />
          {resumo.divergentesCount ?? 0} divergentes
        </Badge>
        <Badge
          variant="outline"
          className={`gap-1.5 ${resumo.duplicatasCount > 0 ? "border-red-200 bg-red-50 text-red-700" : "bg-muted text-muted-foreground"}`}
        >
          <Copy className="h-3 w-3" />
          {resumo.duplicatasCount} duplicatas
        </Badge>
        <Badge
          variant="outline"
          className={`gap-1.5 ${resumo.atipicoCount > 0 ? "border-amber-200 bg-amber-50 text-amber-700" : "bg-muted text-muted-foreground"}`}
        >
          <AlertTriangle className="h-3 w-3" />
          {resumo.atipicoCount} atípicos
        </Badge>
      </div>

      {/* Sem comprovante */}
      {semDocumento && semDocumento.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-destructive">
            <FileWarning className="h-5 w-5" /> Débitos sem Comprovante ({semDocumento.length})
          </h3>
          <p className="text-sm text-muted-foreground">
            Lançamentos de débito sem comprovante de pagamento anexado. Use a coluna "Comprovante" na aba Lançamentos para anexar.
          </p>
          <FlaggedTable rows={semDocumento.map(l => ({ data: l.data, historico: l.historico, valor: l.valor }))} />
        </div>
      )}

      {/* Duplicatas */}
      {duplicatas && duplicatas.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-destructive">
            <Copy className="h-5 w-5" /> Possíveis Duplicidades ({duplicatas.length})
          </h3>
          <p className="text-sm text-muted-foreground">
            Lançamentos com mesma data, valor e histórico — possíveis lançamentos em duplicidade.
          </p>
          <FlaggedTable rows={duplicatas.map(l => ({ data: l.data, historico: l.historico, valor: l.valor }))} />
        </div>
      )}

      {/* Atípicos */}
      {atipicos && atipicos.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" /> Valores Atípicos ({atipicos.length})
          </h3>
          <p className="text-sm text-muted-foreground">Gastos significativamente acima da média de sua categoria.</p>
          <div className="border rounded-md overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="text-left p-3 font-medium">Data</th>
                  <th className="text-left p-3 font-medium">Histórico</th>
                  <th className="text-left p-3 font-medium">Categoria</th>
                  <th className="text-right p-3 font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                {atipicos.map(item => (
                  <tr key={item.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="p-3 text-muted-foreground whitespace-nowrap">{formatDate(item.data)}</td>
                    <td className="p-3 max-w-[240px] truncate" title={item.historico}>{item.historico}</td>
                    <td className="p-3">{CATEGORIAS_DISPLAY[item.categoria] ?? item.categoria}</td>
                    <td className="p-3 text-right font-mono font-medium">{formatCurrency(item.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Category breakdown */}
      {resumo.distribuicaoCategorias && resumo.distribuicaoCategorias.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" /> Distribuição por Categoria
          </h3>
          <div className="border rounded-md overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="text-left p-3 font-medium">Categoria</th>
                  <th className="text-right p-3 font-medium">Total</th>
                  <th className="text-right p-3 font-medium">Lançamentos</th>
                  <th className="text-right p-3 font-medium w-36">% do total</th>
                </tr>
              </thead>
              <tbody>
                {resumo.distribuicaoCategorias.map((c: { categoria: string; total: number; count: number; percentual: number }) => (
                  <tr key={c.categoria} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="p-3 font-medium">{CATEGORIAS_DISPLAY[c.categoria] ?? c.categoria}</td>
                    <td className="p-3 text-right font-mono">{formatCurrency(c.total)}</td>
                    <td className="p-3 text-right text-muted-foreground">{c.count}</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-muted rounded-full h-1.5">
                          <div
                            className="h-1.5 rounded-full bg-primary"
                            style={{ width: `${Math.min(c.percentual, 100)}%` }}
                          />
                        </div>
                        <span className="w-10 text-right text-xs font-mono">{c.percentual.toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All-clear */}
      {totalAlertas === 0 && (
        <div className="py-12 text-center text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 rounded-md">
          <CheckCircle2 className="h-8 w-8 mx-auto mb-3" />
          <h3 className="text-lg font-semibold mb-1">Nenhum Alerta Encontrado</h3>
          <p className="text-sm">A auditoria não identificou pendências no período analisado.</p>
        </div>
      )}

      <div className="pt-6 border-t text-center text-xs text-muted-foreground">
        Relatório gerado automaticamente pelo Auditoria Fácil Condomínios
      </div>
    </div>
  );
}

function FlaggedTable({ rows }: { rows: { data: string; historico: string; valor: number }[] }) {
  return (
    <div className="border rounded-md overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 border-b">
          <tr>
            <th className="text-left p-3 font-medium">Data</th>
            <th className="text-left p-3 font-medium">Histórico</th>
            <th className="text-right p-3 font-medium">Valor</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item, idx) => (
            <tr key={idx} className="border-b last:border-0 hover:bg-muted/30">
              <td className="p-3 text-muted-foreground whitespace-nowrap">{formatDate(item.data)}</td>
              <td className="p-3 max-w-[320px] truncate" title={item.historico}>{item.historico}</td>
              <td className="p-3 text-right font-mono font-medium">{formatCurrency(item.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
