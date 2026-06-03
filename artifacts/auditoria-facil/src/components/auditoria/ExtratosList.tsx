import { useListExtratos, getListExtratosQueryKey, useDeleteExtrato, getGetAuditoriaQueryKey, getGetSumarioQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/constants";
import { FileDown, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export function ExtratosList({ auditoriaId }: { auditoriaId: number }) {
  const { data: extratos, isLoading } = useListExtratos(auditoriaId, {
    query: {
      enabled: !!auditoriaId,
      queryKey: getListExtratosQueryKey(auditoriaId)
    }
  });

  const deleteExtrato = useDeleteExtrato();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleDelete = (extratoId: number) => {
    if (confirm("Deseja remover este extrato? Os lançamentos vinculados também serão removidos.")) {
      deleteExtrato.mutate(
        { auditoriaId, extratoId },
        {
          onSuccess: () => {
            toast({ title: "Extrato removido" });
            queryClient.invalidateQueries({ queryKey: getListExtratosQueryKey(auditoriaId) });
            queryClient.invalidateQueries({ queryKey: getGetSumarioQueryKey(auditoriaId) });
            queryClient.invalidateQueries({ queryKey: getGetAuditoriaQueryKey(auditoriaId) });
          },
          onError: () => {
            toast({ title: "Erro ao remover", variant: "destructive" });
          }
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (!extratos || extratos.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground border rounded-md">
        Nenhum extrato importado.
      </div>
    );
  }

  return (
    <div className="border rounded-md bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Arquivo</TableHead>
            <TableHead>Mês Ref.</TableHead>
            <TableHead>Banco</TableHead>
            <TableHead className="text-right">Créditos</TableHead>
            <TableHead className="text-right">Débitos</TableHead>
            <TableHead className="text-right">Itens</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-[60px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {extratos.map((extrato) => (
            <TableRow key={extrato.id}>
              <TableCell className="font-medium flex items-center gap-2">
                <FileDown className="h-4 w-4 text-muted-foreground" />
                {extrato.nomeArquivo}
              </TableCell>
              <TableCell>{extrato.mesReferencia}</TableCell>
              <TableCell>{extrato.banco}</TableCell>
              <TableCell className="text-right font-mono text-emerald-600">{formatCurrency(extrato.totalCreditos)}</TableCell>
              <TableCell className="text-right font-mono text-destructive">{formatCurrency(extrato.totalDebitos)}</TableCell>
              <TableCell className="text-right">{extrato.totalLancamentos}</TableCell>
              <TableCell>
                <Badge variant={extrato.status === 'processado' ? 'default' : 'secondary'}>
                  {extrato.status}
                </Badge>
              </TableCell>
              <TableCell>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                  onClick={() => handleDelete(extrato.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
