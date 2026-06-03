import { useState } from "react";
import { useListAuditorias, getListAuditoriasQueryKey, useCreateAuditoria, useDeleteAuditoria } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FolderSearch, Plus, Search, MoreHorizontal, Trash2, ArrowRight } from "lucide-react";
import { STATUS_DISPLAY, formatDate } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { NovaAuditoriaDialog } from "@/components/auditoria/NovaAuditoriaDialog";

export default function AuditoriasList() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isNovaAuditoriaOpen, setIsNovaAuditoriaOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: auditorias, isLoading } = useListAuditorias({
    query: { queryKey: getListAuditoriasQueryKey() }
  });

  const deleteAuditoria = useDeleteAuditoria();

  const handleDelete = (id: number) => {
    if (confirm("Tem certeza que deseja excluir esta auditoria? Esta ação não pode ser desfeita.")) {
      deleteAuditoria.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Auditoria excluída com sucesso" });
          queryClient.invalidateQueries({ queryKey: getListAuditoriasQueryKey() });
        },
        onError: () => {
          toast({ title: "Erro ao excluir", variant: "destructive" });
        }
      });
    }
  };

  const filteredAuditorias = auditorias?.filter(a => 
    a.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.condominio.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Auditorias</h1>
          <p className="text-muted-foreground">
            Gerencie todas as auditorias financeiras.
          </p>
        </div>
        <Button onClick={() => setIsNovaAuditoriaOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Nova Auditoria
        </Button>
      </div>

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Buscar por nome ou condomínio..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Condomínio</TableHead>
              <TableHead>Período</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Lançamentos</TableHead>
              <TableHead>Criado em</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
                </TableRow>
              ))
            ) : filteredAuditorias?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  Nenhuma auditoria encontrada.
                </TableCell>
              </TableRow>
            ) : (
              filteredAuditorias?.map((auditoria) => (
                <TableRow key={auditoria.id}>
                  <TableCell className="font-medium">
                    <Link href={`/auditorias/${auditoria.id}`} className="hover:underline hover:text-primary transition-colors">
                      {auditoria.nome}
                    </Link>
                  </TableCell>
                  <TableCell>{auditoria.condominio}</TableCell>
                  <TableCell>{auditoria.periodo}</TableCell>
                  <TableCell>
                    <Badge variant={auditoria.status === 'concluida' ? 'default' : auditoria.status === 'em_andamento' ? 'secondary' : 'outline'}>
                      {STATUS_DISPLAY[auditoria.status] || auditoria.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">{auditoria.totalLancamentos || 0}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{formatDate(auditoria.createdAt)}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Abrir menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Ações</DropdownMenuLabel>
                        <Link href={`/auditorias/${auditoria.id}`}>
                          <DropdownMenuItem className="cursor-pointer">
                            <ArrowRight className="mr-2 h-4 w-4" /> Acessar
                          </DropdownMenuItem>
                        </Link>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          className="text-destructive focus:bg-destructive/10 cursor-pointer"
                          onClick={() => handleDelete(auditoria.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      
      <NovaAuditoriaDialog 
        open={isNovaAuditoriaOpen} 
        onOpenChange={setIsNovaAuditoriaOpen} 
      />
    </div>
  );
}
