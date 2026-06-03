import { useState } from "react";
import { useListLancamentos, getListLancamentosQueryKey, useUpdateLancamento } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORIAS_DISPLAY, formatCurrency, formatDate } from "@/lib/constants";
import { AlertTriangle, CheckCircle2, Clock, Copy, Loader2, Paperclip } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ComprovanteModal } from "./ComprovanteModal";
import { LancamentoUpdateCategoria } from "@workspace/api-client-react";

type Lancamento = {
  id: number;
  auditoriaId: number;
  data: string;
  historico: string;
  valor: number;
  tipo: string;
  categoria: string;
  statusAuditoria: string;
  comprovanteUrl?: string | null;
  comprovanteValor?: number | null;
  observacao?: string | null;
  flagDuplicata: boolean;
  flagAtipico: boolean;
  createdAt: string;
  extratoId: number;
};

const StatusIcon = ({ status, hasComprovante }: { status: string; hasComprovante: boolean }) => {
  if (!hasComprovante) return <Clock className="h-4 w-4 text-zinc-400" />;
  if (status === "conciliado") return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  if (status === "divergente") return <AlertTriangle className="h-4 w-4 text-amber-500" />;
  return <Paperclip className="h-4 w-4 text-blue-400" />;
};

export function LancamentosTable({ auditoriaId }: { auditoriaId: number }) {
  const { data: lancamentos, isLoading } = useListLancamentos(auditoriaId, {
    query: { enabled: !!auditoriaId, queryKey: getListLancamentosQueryKey(auditoriaId) }
  });

  const updateLancamento = useUpdateLancamento();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [modalLancamento, setModalLancamento] = useState<Lancamento | null>(null);

  const handleCategoryChange = (id: number, novaCategoria: LancamentoUpdateCategoria) => {
    setUpdatingId(id);
    updateLancamento.mutate(
      { id, data: { categoria: novaCategoria } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLancamentosQueryKey(auditoriaId) });
          setUpdatingId(null);
        },
        onError: () => {
          toast({ title: "Erro ao atualizar categoria", variant: "destructive" });
          setUpdatingId(null);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    );
  }

  if (!lancamentos || lancamentos.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground border rounded-md">
        Nenhum lançamento encontrado. Importe um extrato para começar.
      </div>
    );
  }

  return (
    <>
      <div className="border rounded-md bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">Data</TableHead>
                <TableHead>Histórico</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="w-24 text-center">Comprovante</TableHead>
                <TableHead className="w-[100px] text-center">Alertas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(lancamentos as Lancamento[]).map((lancamento) => (
                <TableRow
                  key={lancamento.id}
                  data-testid={`row-lancamento-${lancamento.id}`}
                  className={
                    lancamento.statusAuditoria === "divergente"
                      ? "bg-amber-50/40 dark:bg-amber-950/10"
                      : lancamento.flagDuplicata || lancamento.flagAtipico
                      ? "bg-red-50/40 dark:bg-red-950/10"
                      : ""
                  }
                >
                  <TableCell className="whitespace-nowrap text-muted-foreground text-sm">
                    {formatDate(lancamento.data)}
                  </TableCell>
                  <TableCell className="font-medium max-w-[280px] truncate" title={lancamento.historico}>
                    {lancamento.historico}
                  </TableCell>
                  <TableCell>
                    <Select
                      defaultValue={lancamento.categoria}
                      onValueChange={(val) => handleCategoryChange(lancamento.id, val as LancamentoUpdateCategoria)}
                      disabled={updatingId === lancamento.id}
                    >
                      <SelectTrigger className="w-[170px] h-8 text-xs border-transparent hover:border-input focus:border-input bg-transparent hover:bg-background" data-testid={`select-categoria-${lancamento.id}`}>
                        {updatingId === lancamento.id
                          ? <Loader2 className="h-3 w-3 animate-spin" />
                          : <SelectValue placeholder="Categoria" />}
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(CATEGORIAS_DISPLAY).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className={`text-right whitespace-nowrap font-mono ${lancamento.tipo === "credito" ? "text-emerald-600 font-medium" : ""}`}>
                    {lancamento.tipo === "credito" ? "+" : "-"} {formatCurrency(lancamento.valor)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 rounded-full hover:bg-muted"
                      title={
                        lancamento.statusAuditoria === "conciliado"
                          ? "Comprovante conciliado — clique para ver"
                          : lancamento.statusAuditoria === "divergente"
                          ? "Divergência detectada — clique para conferir"
                          : lancamento.comprovanteUrl
                          ? "Comprovante anexado — clique para ver"
                          : "Sem comprovante — clique para anexar"
                      }
                      onClick={() => setModalLancamento(lancamento)}
                      data-testid={`button-comprovante-${lancamento.id}`}
                    >
                      <StatusIcon status={lancamento.statusAuditoria} hasComprovante={!!lancamento.comprovanteUrl} />
                    </Button>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center gap-1">
                      {lancamento.flagDuplicata && (
                        <Badge variant="destructive" title="Possível duplicata" className="px-1.5 py-0">
                          <Copy className="h-3 w-3" />
                        </Badge>
                      )}
                      {lancamento.flagAtipico && (
                        <Badge title="Valor atípico" className="px-1.5 py-0 bg-amber-500 hover:bg-amber-600 text-white border-0">
                          <AlertTriangle className="h-3 w-3" />
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {modalLancamento && (
        <ComprovanteModal
          lancamento={modalLancamento}
          open={!!modalLancamento}
          onOpenChange={(open) => { if (!open) setModalLancamento(null); }}
        />
      )}
    </>
  );
}
