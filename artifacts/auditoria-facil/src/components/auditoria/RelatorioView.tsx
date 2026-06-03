import { useGetRelatorio, getGetRelatorioQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatDate, CATEGORIAS_DISPLAY } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";
import { Printer, AlertTriangle, Copy, FileWarning } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RelatorioView({ auditoriaId }: { auditoriaId: number }) {
  const { data: relatorio, isLoading } = useGetRelatorio(auditoriaId, {
    query: {
      enabled: !!auditoriaId,
      queryKey: getGetRelatorioQueryKey(auditoriaId)
    }
  });

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!relatorio || !relatorio.resumo) return null;

  return (
    <div className="space-y-8 bg-card border rounded-lg p-8 print:border-none print:p-0">
      <div className="flex justify-between items-start border-b pb-6 print:border-b-2 print:border-black">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Relatório de Auditoria</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Gerado em {formatDate(relatorio.geradoEm || new Date().toISOString())}
          </p>
        </div>
        <Button onClick={handlePrint} variant="outline" className="print:hidden">
          <Printer className="mr-2 h-4 w-4" /> Imprimir / PDF
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Total de Entradas</p>
          <p className="text-xl font-bold text-emerald-600">{formatCurrency(relatorio.resumo.totalCreditos)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Total de Saídas</p>
          <p className="text-xl font-bold text-destructive">{formatCurrency(relatorio.resumo.totalDebitos)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Saldo do Período</p>
          <p className="text-xl font-bold">{formatCurrency(relatorio.resumo.saldo)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Volume de Itens</p>
          <p className="text-xl font-bold">{relatorio.resumo.totalLancamentos} lançamentos</p>
        </div>
      </div>

      {relatorio.duplicatas && relatorio.duplicatas.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-destructive">
            <Copy className="h-5 w-5" /> Possíveis Duplicidades ({relatorio.duplicatas.length})
          </h3>
          <div className="border rounded-md">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="text-left p-3 font-medium">Data</th>
                  <th className="text-left p-3 font-medium">Histórico</th>
                  <th className="text-right p-3 font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                {relatorio.duplicatas.map(item => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="p-3 text-muted-foreground">{formatDate(item.data)}</td>
                    <td className="p-3">{item.historico}</td>
                    <td className="p-3 text-right font-mono">{formatCurrency(item.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {relatorio.atipicos && relatorio.atipicos.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" /> Valores Atípicos ({relatorio.atipicos.length})
          </h3>
          <p className="text-sm text-muted-foreground">Gastos significativamente acima da média de sua categoria.</p>
          <div className="border rounded-md">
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
                {relatorio.atipicos.map(item => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="p-3 text-muted-foreground">{formatDate(item.data)}</td>
                    <td className="p-3">{item.historico}</td>
                    <td className="p-3">{CATEGORIAS_DISPLAY[item.categoria] || item.categoria}</td>
                    <td className="p-3 text-right font-mono">{formatCurrency(item.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Hide empty sections to keep report clean */}
      {relatorio.duplicatas?.length === 0 && relatorio.atipicos?.length === 0 && (
        <div className="py-12 text-center text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 rounded-md">
          <h3 className="text-lg font-semibold mb-1">Nenhum Alerta Encontrado</h3>
          <p className="text-sm">A auditoria não identificou lançamentos duplicados ou atípicos no período.</p>
        </div>
      )}
      
      <div className="mt-12 pt-8 border-t text-center text-sm text-muted-foreground print:block hidden">
        Relatório gerado pelo Auditoria Fácil Condomínios
      </div>
    </div>
  );
}
