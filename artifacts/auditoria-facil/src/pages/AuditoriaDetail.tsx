import { useState } from "react";
import { useParams } from "wouter";
import { useGetAuditoria, getGetAuditoriaQueryKey, useGetSumario, getGetSumarioQueryKey, useGetCategoriaTotais, getGetCategoriaTotaisQueryKey } from "@workspace/api-client-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowDownRight, ArrowUpRight, Upload, Scale, AlertTriangle, FileText, BarChart3, ListTree, HardHat } from "lucide-react";
import { formatCurrency, STATUS_DISPLAY } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

import { UploadExtratoDialog } from "@/components/auditoria/UploadExtratoDialog";
import { ExtratosList } from "@/components/auditoria/ExtratosList";
import { LancamentosTable } from "@/components/auditoria/LancamentosTable";
import { RelatorioView } from "@/components/auditoria/RelatorioView";
import { CategoryChart } from "@/components/auditoria/CategoryChart";
import { ObrasTab } from "@/components/auditoria/ObrasTab";

export default function AuditoriaDetail() {
  const { id } = useParams();
  const auditoriaId = parseInt(id || "0", 10);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const { data: auditoria, isLoading: loadingAuditoria } = useGetAuditoria(auditoriaId, {
    query: {
      enabled: !!auditoriaId,
      queryKey: getGetAuditoriaQueryKey(auditoriaId)
    }
  });

  const { data: sumario, isLoading: loadingSumario } = useGetSumario(auditoriaId, {
    query: {
      enabled: !!auditoriaId,
      queryKey: getGetSumarioQueryKey(auditoriaId)
    }
  });

  const { data: categoriasData, isLoading: loadingCategorias } = useGetCategoriaTotais(auditoriaId, {
    query: {
      enabled: !!auditoriaId,
      queryKey: getGetCategoriaTotaisQueryKey(auditoriaId)
    }
  });

  if (loadingAuditoria) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-[500px]" />
      </div>
    );
  }

  if (!auditoria) {
    return <div className="text-center py-20 text-muted-foreground">Auditoria não encontrada.</div>;
  }

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold tracking-tight">{auditoria.nome}</h1>
            <Badge variant={auditoria.status === 'concluida' ? 'default' : auditoria.status === 'em_andamento' ? 'secondary' : 'outline'}>
              {STATUS_DISPLAY[auditoria.status]}
            </Badge>
          </div>
          <p className="text-muted-foreground flex items-center gap-2">
            <span>{auditoria.condominio}</span>
            <span>•</span>
            <span>Ref: {auditoria.periodo}</span>
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button onClick={() => setIsUploadOpen(true)} className="gap-2">
            <Upload className="h-4 w-4" /> Importar Extrato
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Créditos"
          value={loadingSumario ? "..." : formatCurrency(sumario?.totalCreditos || 0)}
          icon={<ArrowUpRight className="h-4 w-4" />}
          className="bg-card"
        />
        <StatCard
          title="Total Débitos"
          value={loadingSumario ? "..." : formatCurrency(sumario?.totalDebitos || 0)}
          icon={<ArrowDownRight className="h-4 w-4" />}
          className="bg-card"
        />
        <StatCard
          title="Saldo Período"
          value={loadingSumario ? "..." : formatCurrency(sumario?.saldo || 0)}
          icon={<Scale className="h-4 w-4" />}
          className="bg-card"
        />
        <StatCard
          title="Alertas Identificados"
          value={loadingSumario ? "..." : ((sumario?.duplicatasCount || 0) + (sumario?.atipicoCount || 0))}
          icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
          className={(sumario?.duplicatasCount || 0) + (sumario?.atipicoCount || 0) > 0 ? "border-amber-200 bg-amber-50/10" : "bg-card"}
        />
      </div>

      <Tabs defaultValue="lancamentos" className="w-full">
        <TabsList className="grid w-full grid-cols-5 lg:w-[750px] mb-6">
          <TabsTrigger value="lancamentos" className="gap-2"><ListTree className="h-4 w-4" /> Lançamentos</TabsTrigger>
          <TabsTrigger value="obras" className="gap-2"><HardHat className="h-4 w-4" /> Obras</TabsTrigger>
          <TabsTrigger value="graficos" className="gap-2"><BarChart3 className="h-4 w-4" /> Análise</TabsTrigger>
          <TabsTrigger value="extratos" className="gap-2"><FileText className="h-4 w-4" /> Extratos</TabsTrigger>
          <TabsTrigger value="relatorio" className="gap-2"><AlertTriangle className="h-4 w-4" /> Relatório</TabsTrigger>
        </TabsList>
        
        <TabsContent value="lancamentos" className="space-y-4">
          <LancamentosTable auditoriaId={auditoriaId} />
        </TabsContent>

        <TabsContent value="obras" className="space-y-4">
          <ObrasTab auditoriaId={auditoriaId} />
        </TabsContent>
        
        <TabsContent value="graficos">
          <Card>
            <CardHeader>
              <CardTitle>Distribuição de Despesas</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingCategorias ? (
                <div className="h-[300px] flex items-center justify-center"><Skeleton className="h-[250px] w-[250px] rounded-full" /></div>
              ) : (
                <CategoryChart data={categoriasData || []} />
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="extratos" className="space-y-4">
          <ExtratosList auditoriaId={auditoriaId} />
        </TabsContent>
        
        <TabsContent value="relatorio">
          <RelatorioView auditoriaId={auditoriaId} />
        </TabsContent>
      </Tabs>

      <UploadExtratoDialog 
        open={isUploadOpen} 
        onOpenChange={setIsUploadOpen} 
        auditoriaId={auditoriaId} 
      />
    </div>
  );
}
