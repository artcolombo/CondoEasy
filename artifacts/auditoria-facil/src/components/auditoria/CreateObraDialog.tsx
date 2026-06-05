import { useState } from "react";
import { useCreateObra, getListObrasQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; auditoriaId: number };

export function CreateObraDialog({ open, onOpenChange, auditoriaId }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createObra = useCreateObra();

  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [fornecedor, setFornecedor] = useState("");
  const [valorContratado, setValorContratado] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataPrevisaoFim, setDataPrevisaoFim] = useState("");

  const reset = () => {
    setNome(""); setDescricao(""); setFornecedor("");
    setValorContratado(""); setDataInicio(""); setDataPrevisaoFim("");
  };

  const handleSubmit = () => {
    const valor = parseFloat(valorContratado.replace(",", "."));
    if (!nome || isNaN(valor)) return;

    createObra.mutate(
      {
        auditoriaId,
        data: {
          nome,
          descricao: descricao || undefined,
          fornecedor: fornecedor || undefined,
          valorContratado: valor,
          dataInicio: dataInicio || undefined,
          dataPrevisaoFim: dataPrevisaoFim || undefined,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Obra criada com sucesso" });
          queryClient.invalidateQueries({ queryKey: getListObrasQueryKey(auditoriaId) });
          onOpenChange(false);
          reset();
        },
        onError: () => toast({ title: "Erro ao criar obra", variant: "destructive" }),
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Nova Obra / Projeto</DialogTitle>
          <DialogDescription>
            Cadastre um projeto ou serviço para vincular e travar pagamentos do extrato.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="obra-nome">Nome da obra *</Label>
            <Input
              id="obra-nome"
              value={nome}
              onChange={e => setNome(e.target.value)}
              placeholder="Ex: Reforma da fachada, Pintura elevadores"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="obra-fornecedor">Fornecedor / Empresa</Label>
            <Input
              id="obra-fornecedor"
              value={fornecedor}
              onChange={e => setFornecedor(e.target.value)}
              placeholder="Ex: Construtora ABC Ltda"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="obra-valor">Valor contratado (R$) *</Label>
            <Input
              id="obra-valor"
              type="number"
              min="0"
              step="0.01"
              value={valorContratado}
              onChange={e => setValorContratado(e.target.value)}
              placeholder="0,00"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="obra-inicio">Data de início</Label>
              <Input
                id="obra-inicio"
                type="date"
                value={dataInicio}
                onChange={e => setDataInicio(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="obra-previsao">Previsão de conclusão</Label>
              <Input
                id="obra-previsao"
                type="date"
                value={dataPrevisaoFim}
                onChange={e => setDataPrevisaoFim(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="obra-descricao">Descrição / Observações</Label>
            <Textarea
              id="obra-descricao"
              value={descricao}
              onChange={e => setDescricao(e.target.value)}
              placeholder="Detalhes sobre o escopo, condições de pagamento, etc."
              className="h-24 resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => { onOpenChange(false); reset(); }} disabled={createObra.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!nome || !valorContratado || createObra.isPending}
          >
            {createObra.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Criar Obra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
