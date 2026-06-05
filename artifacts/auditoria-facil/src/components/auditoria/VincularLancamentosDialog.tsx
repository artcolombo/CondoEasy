import { useState } from "react";
import { useListLancamentos, useVincularLancamentos, getListObrasQueryKey, getListLancamentosQueryKey, getGetObraQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Lock, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/constants";
import { CATEGORIAS_DISPLAY } from "@/lib/constants";
import type { Obra } from "@workspace/api-client-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  obra: Obra;
  auditoriaId: number;
};

export function VincularLancamentosDialog({ open, onOpenChange, obra, auditoriaId }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const vincular = useVincularLancamentos();
  const [selected, setSelected] = useState<number[]>([]);
  const [travar, setTravar] = useState(true);
  const [search, setSearch] = useState("");

  const { data: lancamentos } = useListLancamentos(auditoriaId, {
    query: { enabled: open, queryKey: getListLancamentosQueryKey(auditoriaId) }
  });

  const disponíveis = (lancamentos ?? []).filter(l =>
    l.tipo === "debito" &&
    (l.obraId == null || l.obraId === obra.id) &&
    (
      l.historico.toLowerCase().includes(search.toLowerCase()) ||
      String(l.valor).includes(search) ||
      formatDate(l.data).includes(search)
    )
  );

  const jaVinculados = disponíveis.filter(l => l.obraId === obra.id).map(l => l.id);
  const currentlySelected = [...new Set([...selected, ...jaVinculados])];

  const toggle = (id: number) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSubmit = () => {
    const novos = selected.filter(id => !jaVinculados.includes(id));
    if (novos.length === 0 && selected.length === jaVinculados.length) {
      onOpenChange(false);
      return;
    }

    vincular.mutate(
      { id: obra.id, data: { lancamentoIds: currentlySelected, travar } },
      {
        onSuccess: () => {
          toast({ title: `${currentlySelected.length} lançamentos vinculados${travar ? " e travados" : ""}` });
          queryClient.invalidateQueries({ queryKey: getListObrasQueryKey(auditoriaId) });
          queryClient.invalidateQueries({ queryKey: getListLancamentosQueryKey(auditoriaId) });
          queryClient.invalidateQueries({ queryKey: getGetObraQueryKey(obra.id) });
          onOpenChange(false);
          setSelected([]);
        },
        onError: () => toast({ title: "Erro ao vincular lançamentos", variant: "destructive" }),
      }
    );
  };

  const total = disponíveis
    .filter(l => currentlySelected.includes(l.id))
    .reduce((sum, l) => sum + l.valor, 0);

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setSelected([]); }}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Vincular Pagamentos — {obra.nome}</DialogTitle>
          <DialogDescription>
            Selecione os débitos do extrato que correspondem a pagamentos desta obra.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por histórico ou data…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="border rounded-md overflow-hidden max-h-72 overflow-y-auto">
            {disponíveis.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                Nenhum débito disponível para vincular.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-muted sticky top-0">
                  <tr>
                    <th className="p-3 w-8"></th>
                    <th className="text-left p-3 font-medium">Data</th>
                    <th className="text-left p-3 font-medium">Histórico</th>
                    <th className="text-left p-3 font-medium">Categoria</th>
                    <th className="text-right p-3 font-medium">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {disponíveis.map(l => {
                    const isJaVinculado = jaVinculados.includes(l.id);
                    const isChecked = currentlySelected.includes(l.id);
                    return (
                      <tr key={l.id} className={`border-t cursor-pointer hover:bg-muted/30 ${isChecked ? "bg-primary/5" : ""}`} onClick={() => !isJaVinculado && toggle(l.id)}>
                        <td className="p-3">
                          <Checkbox
                            checked={isChecked}
                            disabled={isJaVinculado}
                            onCheckedChange={() => !isJaVinculado && toggle(l.id)}
                          />
                        </td>
                        <td className="p-3 text-muted-foreground whitespace-nowrap">{formatDate(l.data)}</td>
                        <td className="p-3 max-w-[180px]">
                          <div className="truncate">{l.historico}</div>
                          {isJaVinculado && <span className="text-[10px] text-primary font-medium">já vinculado</span>}
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className="text-xs">
                            {CATEGORIAS_DISPLAY[l.categoria] ?? l.categoria}
                          </Badge>
                        </td>
                        <td className="p-3 text-right font-mono text-sm">{formatCurrency(l.valor)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {currentlySelected.length > 0 && (
            <div className="flex items-center justify-between text-sm px-1">
              <span className="text-muted-foreground">{currentlySelected.length} lançamento(s) selecionado(s)</span>
              <span className="font-semibold">{formatCurrency(total)}</span>
            </div>
          )}

          <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <Lock className="h-4 w-4 text-amber-600 shrink-0" />
            <div className="flex-1">
              <Label htmlFor="travar-switch" className="text-sm font-medium text-amber-800 cursor-pointer">
                Travar pagamentos selecionados
              </Label>
              <p className="text-xs text-amber-700 mt-0.5">
                Status muda para "Travado" até a obra ser liberada
              </p>
            </div>
            <Switch
              id="travar-switch"
              checked={travar}
              onCheckedChange={setTravar}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => { onOpenChange(false); setSelected([]); }} disabled={vincular.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={currentlySelected.length === 0 || vincular.isPending}
          >
            {vincular.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirmar {selected.length > 0 ? `(${selected.length} novos)` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
