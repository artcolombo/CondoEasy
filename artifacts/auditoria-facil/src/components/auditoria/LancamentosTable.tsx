import { useListLancamentos, getListLancamentosQueryKey, useUpdateLancamento } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIAS_DISPLAY, formatCurrency, formatDate } from "@/lib/constants";
import { AlertTriangle, Copy, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { LancamentoUpdateCategoria } from "@workspace/api-client-react";

export function LancamentosTable({ auditoriaId }: { auditoriaId: number }) {
  const { data: lancamentos, isLoading } = useListLancamentos(auditoriaId, {
    query: {
      enabled: !!auditoriaId,
      queryKey: getListLancamentosQueryKey(auditoriaId)
    }
  });

  const updateLancamento = useUpdateLancamento();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [updatingId, setUpdatingId] = useState<number | null>(null);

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
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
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
    <div className="border rounded-md bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">Data</TableHead>
              <TableHead>Histórico</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead className="w-[120px] text-center">Alertas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lancamentos.map((lancamento) => (
              <TableRow key={lancamento.id} className={lancamento.flagDuplicata || lancamento.flagAtipico ? "bg-red-50/50 dark:bg-red-950/10" : ""}>
                <TableCell className="whitespace-nowrap text-muted-foreground text-sm">
                  {formatDate(lancamento.data)}
                </TableCell>
                <TableCell className="font-medium max-w-[300px] truncate" title={lancamento.historico}>
                  {lancamento.historico}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Select 
                      defaultValue={lancamento.categoria} 
                      onValueChange={(val) => handleCategoryChange(lancamento.id, val as LancamentoUpdateCategoria)}
                      disabled={updatingId === lancamento.id}
                    >
                      <SelectTrigger className="w-[180px] h-8 text-xs border-transparent hover:border-input focus:border-input bg-transparent hover:bg-background">
                        {updatingId === lancamento.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <SelectValue placeholder="Categoria" />
                        )}
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(CATEGORIAS_DISPLAY).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </TableCell>
                <TableCell className={`text-right whitespace-nowrap font-mono ${lancamento.tipo === 'credito' ? 'text-emerald-600 font-medium' : ''}`}>
                  {lancamento.tipo === 'credito' ? '+' : '-'} {formatCurrency(lancamento.valor)}
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex justify-center gap-1">
                    {lancamento.flagDuplicata && (
                      <Badge variant="destructive" title="Possível duplicata" className="px-1.5 py-0">
                        <Copy className="h-3 w-3" />
                      </Badge>
                    )}
                    {lancamento.flagAtipico && (
                      <Badge variant="destructive" title="Valor atípico" className="px-1.5 py-0 bg-amber-500 hover:bg-amber-600 text-white">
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
  );
}
