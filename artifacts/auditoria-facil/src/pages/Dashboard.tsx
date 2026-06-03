import { useListAuditorias, getListAuditoriasQueryKey, useGetAlertas, getGetAlertasQueryKey } from "@workspace/api-client-react";
import { useQueries } from "@tanstack/react-query";
import { StatCard } from "@/components/ui/stat-card";
import { FolderSearch, AlertTriangle, FileText, CheckCircle2 } from "lucide-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_DISPLAY } from "@/lib/constants";
import { getGetAlertasQueryOptions } from "@workspace/api-client-react";

const ALERT_ICONS: Record<string, string> = {
  sem_comprovante: "⚠",
  valor_divergente: "⚠",
  duplicata: "⚠",
  atipico: "⚠",
};

export default function Dashboard() {
  const { data: auditorias, isLoading } = useListAuditorias({
    query: { queryKey: getListAuditoriasQueryKey() }
  });

  const activeAudits = auditorias?.filter(a => a.status === "em_andamento") || [];
  const completedAudits = auditorias?.filter(a => a.status === "concluida") || [];
  const totalTransactions = auditorias?.reduce((acc, curr) => acc + (curr.totalLancamentos || 0), 0) || 0;

  // Fetch alerts for all auditorias in parallel
  const alertasQueries = useQueries({
    queries: (auditorias ?? []).map(a =>
      getGetAlertasQueryOptions(a.id, { query: { queryKey: getGetAlertasQueryKey(a.id) } })
    ),
  });

  const allAlertas = alertasQueries.flatMap(q => q.data ?? []);
  const totalAlertCount = allAlertas.reduce((sum, a) => sum + a.count, 0);
  const alertasLoading = alertasQueries.some(q => q.isLoading);

  // Group all alerts by auditoriaId for display
  const alertsByAuditoria = (auditorias ?? []).map((a, idx) => ({
    auditoria: a,
    alertas: alertasQueries[idx]?.data ?? [],
  })).filter(({ alertas }) => alertas.length > 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Visão geral das auditorias financeiras de condomínios.</p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-[120px] w-full" />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Auditorias em Andamento"
            value={activeAudits.length}
            icon={<FolderSearch className="h-4 w-4" />}
            description="Processos ativos"
          />
          <StatCard
            title="Auditorias Concluídas"
            value={completedAudits.length}
            icon={<CheckCircle2 className="h-4 w-4" />}
            description="Histórico"
          />
          <StatCard
            title="Total de Lançamentos"
            value={totalTransactions.toLocaleString("pt-BR")}
            icon={<FileText className="h-4 w-4" />}
            description="Analisados globalmente"
          />
          <div
            className={`rounded-lg border p-4 ${totalAlertCount > 0 ? "border-amber-200 bg-amber-50/40" : "bg-card"}`}
            data-testid="card-alertas-total"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">Alertas Identificados</span>
              <div className={`h-8 w-8 rounded-full flex items-center justify-center ${totalAlertCount > 0 ? "bg-amber-100 text-amber-600" : "bg-muted text-muted-foreground"}`}>
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-bold">
              {alertasLoading ? <Skeleton className="h-8 w-8" /> : totalAlertCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalAlertCount > 0 ? "Pendências na trilha de auditoria" : "Sem pendências identificadas"}
            </p>
          </div>
        </div>
      )}

      {/* Alerts panel */}
      {!alertasLoading && alertsByAuditoria.length > 0 && (
        <Card className="border-amber-200">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Painel de Alertas e Pendências
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {alertsByAuditoria.map(({ auditoria, alertas }) => (
                <div key={auditoria.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{auditoria.condominio}</span>
                    <span className="text-xs text-muted-foreground">— {auditoria.nome}</span>
                  </div>
                  <div className="space-y-1.5 pl-3 border-l-2 border-amber-200">
                    {alertas.map((alerta) => (
                      <div key={alerta.tipo} className="flex items-start gap-2">
                        <span className="text-amber-500 text-sm leading-5 mt-0.5">{ALERT_ICONS[alerta.tipo] ?? "•"}</span>
                        <span className="text-sm text-foreground">{alerta.mensagem}</span>
                        <Link href={`/auditorias/${auditoria.id}`}>
                          <Badge variant="outline" className="text-xs h-5 cursor-pointer hover:bg-muted ml-auto shrink-0">
                            Ver
                          </Badge>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Auditorias Recentes</CardTitle>
            <Link href="/auditorias" className="text-sm font-medium text-primary hover:underline">
              Ver todas
            </Link>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : auditorias && auditorias.length > 0 ? (
              <div className="space-y-4">
                {auditorias.slice(0, 5).map(auditoria => (
                  <div key={auditoria.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors" data-testid={`card-auditoria-${auditoria.id}`}>
                    <div className="flex flex-col gap-1">
                      <Link href={`/auditorias/${auditoria.id}`} className="font-semibold text-primary hover:underline">
                        {auditoria.nome}
                      </Link>
                      <span className="text-sm text-muted-foreground">{auditoria.condominio} • {auditoria.periodo}</span>
                    </div>
                    <Badge variant={auditoria.status === "concluida" ? "default" : auditoria.status === "em_andamento" ? "secondary" : "outline"}>
                      {STATUS_DISPLAY[auditoria.status] || auditoria.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>Nenhuma auditoria encontrada.</p>
                <Link href="/auditorias">
                  <Button variant="outline" className="mt-4">Criar nova auditoria</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Link href="/auditorias">
              <div className="flex items-center gap-4 p-4 border rounded-lg hover:border-primary/50 hover:bg-primary/5 cursor-pointer transition-all">
                <div className="h-10 w-10 bg-primary/10 text-primary rounded-full flex items-center justify-center">
                  <FolderSearch className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-medium text-foreground">Nova Auditoria</h3>
                  <p className="text-sm text-muted-foreground">Iniciar uma nova análise de condomínio</p>
                </div>
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
