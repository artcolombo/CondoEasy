import { useState } from "react";
import {
  useListObras, useLiberarObra, useDeleteObra,
  getListObrasQueryKey, getListLancamentosQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatDate } from "@/lib/constants";
import {
  HardHat, Plus, Link2, Lock, Unlock, Trash2, CalendarRange,
  Building2, CheckCircle2, Clock, XCircle, AlertTriangle,
} from "lucide-react";
import { CreateObraDialog } from "./CreateObraDialog";
import { VincularLancamentosDialog } from "./VincularLancamentosDialog";
import type { Obra } from "@workspace/api-client-react";

const STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  planejada:    { label: "Planejada",    icon: Clock,         className: "bg-slate-50 text-slate-700 border-slate-200" },
  em_andamento: { label: "Em Andamento", icon: AlertTriangle, className: "bg-amber-50 text-amber-700 border-amber-200" },
  concluida:    { label: "Concluída",    icon: CheckCircle2,  className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelada:    { label: "Cancelada",    icon: XCircle,       className: "bg-red-50 text-red-700 border-red-200" },
};

type Props = { auditoriaId: number };

export function ObrasTab({ auditoriaId }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const liberarObra = useLiberarObra();
  const deleteObra = useDeleteObra();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [vincularObra, setVincularObra] = useState<Obra | null>(null);
  const [liberarObraId, setLiberarObraId] = useState<number | null>(null);
  const [deleteObraId, setDeleteObraId] = useState<number | null>(null);

  const { data: obras, isLoading } = useListObras(auditoriaId, {
    query: { queryKey: getListObrasQueryKey(auditoriaId) }
  });

  const handleLiberar = () => {
    if (!liberarObraId) return;
    liberarObra.mutate(
      { id: liberarObraId },
      {
        onSuccess: () => {
          toast({ title: "Obra liberada! Pagamentos desbloqueados." });
          queryClient.invalidateQueries({ queryKey: getListObrasQueryKey(auditoriaId) });
          queryClient.invalidateQueries({ queryKey: getListLancamentosQueryKey(auditoriaId) });
          setLiberarObraId(null);
        },
        onError: () => toast({ title: "Erro ao liberar obra", variant: "destructive" }),
      }
    );
  };

  const handleDelete = () => {
    if (!deleteObraId) return;
    deleteObra.mutate(
      { id: deleteObraId },
      {
        onSuccess: () => {
          toast({ title: "Obra removida" });
          queryClient.invalidateQueries({ queryKey: getListObrasQueryKey(auditoriaId) });
          queryClient.invalidateQueries({ queryKey: getListLancamentosQueryKey(auditoriaId) });
          setDeleteObraId(null);
        },
        onError: () => toast({ title: "Erro ao remover obra", variant: "destructive" }),
      }
    );
  };

  if (isLoading) {
    return <div className="space-y-4">{[...Array(2)].map((_, i) => <Skeleton key={i} className="h-36" />)}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">Obras & Projetos</h2>
          <p className="text-sm text-muted-foreground">
            Vincule pagamentos do extrato a obras e trave-os até a conclusão do serviço.
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Nova Obra
        </Button>
      </div>

      {(!obras || obras.length === 0) ? (
        <div className="border-2 border-dashed rounded-xl py-20 flex flex-col items-center gap-3 text-center">
          <div className="h-14 w-14 bg-muted rounded-full flex items-center justify-center">
            <HardHat className="h-7 w-7 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">Nenhuma obra cadastrada</p>
            <p className="text-sm text-muted-foreground mt-1">
              Cadastre obras para vincular e controlar pagamentos de projetos.
            </p>
          </div>
          <Button variant="outline" onClick={() => setIsCreateOpen(true)} className="gap-2 mt-2">
            <Plus className="h-4 w-4" /> Cadastrar primeira obra
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {obras.map(obra => {
            const cfg = STATUS_CONFIG[obra.status] ?? STATUS_CONFIG.planejada;
            const StatusIcon = cfg.icon;
            const percentual = obra.valorContratado > 0
              ? Math.min(100, (obra.totalVinculado / obra.valorContratado) * 100)
              : 0;
            const isConcluida = obra.status === "concluida";
            const isCancelada = obra.status === "cancelada";

            return (
              <Card key={obra.id} className={`transition-all ${isConcluida ? "opacity-80" : ""}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${isConcluida ? "bg-emerald-100" : "bg-amber-100"}`}>
                        <HardHat className={`h-4 w-4 ${isConcluida ? "text-emerald-600" : "text-amber-600"}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold leading-tight">{obra.nome}</h3>
                          <Badge variant="outline" className={`text-xs gap-1 ${cfg.className}`}>
                            <StatusIcon className="h-3 w-3" />
                            {cfg.label}
                          </Badge>
                        </div>
                        {obra.fornecedor && (
                          <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                            <Building2 className="h-3 w-3" /> {obra.fornecedor}
                          </p>
                        )}
                        {(obra.dataInicio || obra.dataPrevisaoFim) && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <CalendarRange className="h-3 w-3" />
                            {obra.dataInicio ? formatDate(obra.dataInicio) : "–"}
                            {" → "}
                            {obra.dataFim
                              ? <span className="text-emerald-600 font-medium">{formatDate(obra.dataFim)}</span>
                              : obra.dataPrevisaoFim ? `prev. ${formatDate(obra.dataPrevisaoFim)}` : "–"
                            }
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isConcluida && !isCancelada && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5 h-8"
                            onClick={() => setVincularObra(obra)}
                          >
                            <Link2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Vincular</span>
                          </Button>
                          <Button
                            size="sm"
                            className="gap-1.5 h-8 bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => setLiberarObraId(obra.id)}
                            disabled={obra.lancamentosCount === 0}
                          >
                            <Unlock className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Liberar</span>
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                        onClick={() => setDeleteObraId(obra.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 space-y-3">
                  {obra.descricao && (
                    <p className="text-sm text-muted-foreground">{obra.descricao}</p>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        {obra.lancamentosCount === 0
                          ? <span className="text-muted-foreground/60">Nenhum pagamento vinculado</span>
                          : <><Lock className="h-3.5 w-3.5 text-amber-500" /> {obra.lancamentosCount} pagamento(s) — {formatCurrency(obra.totalVinculado)}</>
                        }
                      </span>
                      <span className="font-medium">
                        contratado: {formatCurrency(obra.valorContratado)}
                      </span>
                    </div>
                    <Progress value={percentual} className="h-1.5" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{percentual.toFixed(0)}% do valor contratado vinculado</span>
                      {obra.totalVinculado > obra.valorContratado && (
                        <span className="text-destructive font-medium">⚠ Excede o contrato</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CreateObraDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} auditoriaId={auditoriaId} />

      {vincularObra && (
        <VincularLancamentosDialog
          open={!!vincularObra}
          onOpenChange={(v) => { if (!v) setVincularObra(null); }}
          obra={vincularObra}
          auditoriaId={auditoriaId}
        />
      )}

      {/* Liberar confirm */}
      <AlertDialog open={!!liberarObraId} onOpenChange={(v) => { if (!v) setLiberarObraId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Liberar obra?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso marca a obra como <strong>concluída</strong> e libera todos os pagamentos travados
              vinculados a ela (status volta a "Pendente" para revisão final).
              <br /><br />
              Confirme apenas se o serviço foi entregue e aceito pelo condomínio.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleLiberar}
            >
              <Unlock className="h-4 w-4 mr-2" />
              Confirmar Liberação
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteObraId} onOpenChange={(v) => { if (!v) setDeleteObraId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover obra?</AlertDialogTitle>
            <AlertDialogDescription>
              Os lançamentos vinculados serão desvinculados e terão seu status redefinido para "Pendente".
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={handleDelete}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
