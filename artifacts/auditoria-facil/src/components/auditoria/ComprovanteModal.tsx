import { useState, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useUpdateLancamento, useRequestUploadUrl, getListLancamentosQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CATEGORIAS_DISPLAY, formatCurrency, formatDate } from "@/lib/constants";
import { CheckCircle2, AlertTriangle, Clock, Upload, FileText, X, ExternalLink } from "lucide-react";

type LancamentoWithComprovante = {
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
};

type Props = {
  lancamento: LancamentoWithComprovante;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const STATUS_CONFIG = {
  pendente: { label: "Pendente", icon: Clock, className: "bg-zinc-100 text-zinc-600 border-zinc-200" },
  conciliado: { label: "Conciliado", icon: CheckCircle2, className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  divergente: { label: "Divergente", icon: AlertTriangle, className: "bg-amber-50 text-amber-700 border-amber-200" },
};

export function ComprovanteModal({ lancamento, open, onOpenChange }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateLancamento = useUpdateLancamento();
  const requestUploadUrl = useRequestUploadUrl();

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [comprovanteValorInput, setComprovanteValorInput] = useState<string>(
    lancamento.comprovanteValor != null ? String(lancamento.comprovanteValor) : ""
  );

  const statusConfig = STATUS_CONFIG[lancamento.statusAuditoria as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pendente;
  const StatusIcon = statusConfig.icon;

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;
    setIsUploading(true);
    try {
      const { uploadURL, objectPath } = await new Promise<{ uploadURL: string; objectPath: string }>((resolve, reject) => {
        requestUploadUrl.mutate(
          { data: { name: file.name, size: file.size, contentType: file.type } },
          { onSuccess: resolve, onError: reject }
        );
      });

      await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      const servingUrl = `/api/storage${objectPath}`;
      const valorNum = comprovanteValorInput ? parseFloat(comprovanteValorInput.replace(",", ".")) : undefined;

      await new Promise<void>((resolve, reject) => {
        updateLancamento.mutate(
          {
            id: lancamento.id,
            data: {
              comprovanteUrl: servingUrl,
              ...(valorNum !== undefined && !isNaN(valorNum) ? { comprovanteValor: valorNum } : {}),
            },
          },
          {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: getListLancamentosQueryKey(lancamento.auditoriaId) });
              toast({ title: "Comprovante anexado com sucesso" });
              resolve();
            },
            onError: reject,
          }
        );
      });
    } catch {
      toast({ title: "Erro ao anexar comprovante", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  }, [requestUploadUrl, updateLancamento, queryClient, lancamento.id, lancamento.auditoriaId, comprovanteValorInput, toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  }, [handleFileUpload]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleRemoveComprovante = () => {
    updateLancamento.mutate(
      { id: lancamento.id, data: { comprovanteUrl: "", statusAuditoria: "pendente" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLancamentosQueryKey(lancamento.auditoriaId) });
          toast({ title: "Comprovante removido" });
          onOpenChange(false);
        },
      }
    );
  };

  const isPdf = lancamento.comprovanteUrl?.toLowerCase().includes(".pdf") ||
    lancamento.comprovanteUrl?.includes("application/pdf");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-full p-0 overflow-hidden">
        <div className="flex h-[600px]">
          {/* Left panel: lancamento data */}
          <div className="w-80 flex-shrink-0 border-r bg-muted/30 p-6 flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle className="text-base">Conferência de Comprovante</DialogTitle>
            </DialogHeader>

            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2">
                <Badge className={`text-xs gap-1 border ${statusConfig.className}`} variant="outline">
                  <StatusIcon className="h-3 w-3" />
                  {statusConfig.label}
                </Badge>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Data</span>
                <p className="font-medium text-sm">{formatDate(lancamento.data)}</p>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Histórico</span>
                <p className="font-medium text-sm leading-snug">{lancamento.historico}</p>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Categoria</span>
                <p className="font-medium text-sm">{CATEGORIAS_DISPLAY[lancamento.categoria] ?? lancamento.categoria}</p>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Valor no extrato</span>
                <p className={`font-mono font-semibold text-lg ${lancamento.tipo === "credito" ? "text-emerald-600" : "text-foreground"}`}>
                  {lancamento.tipo === "credito" ? "+" : "-"} {formatCurrency(lancamento.valor)}
                </p>
              </div>

              {lancamento.comprovanteUrl && (
                <div className="space-y-1.5">
                  <Label htmlFor="comp-valor" className="text-xs text-muted-foreground uppercase tracking-wide">
                    Valor no comprovante
                  </Label>
                  <Input
                    id="comp-valor"
                    value={comprovanteValorInput}
                    onChange={(e) => setComprovanteValorInput(e.target.value)}
                    placeholder="Ex: 1850.00"
                    className="h-8 text-sm font-mono"
                    data-testid="input-comprovante-valor"
                  />
                  {lancamento.comprovanteValor != null && (
                    <p className={`text-xs font-mono ${lancamento.statusAuditoria === "divergente" ? "text-amber-600" : "text-emerald-600"}`}>
                      {lancamento.statusAuditoria === "divergente"
                        ? `Divergência: ${formatCurrency(Math.abs(lancamento.valor - lancamento.comprovanteValor))}`
                        : "Valores conciliados"}
                    </p>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs w-full"
                    onClick={() => {
                      const valorNum = parseFloat(comprovanteValorInput.replace(",", "."));
                      if (!isNaN(valorNum)) {
                        updateLancamento.mutate(
                          { id: lancamento.id, data: { comprovanteValor: valorNum } },
                          { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListLancamentosQueryKey(lancamento.auditoriaId) }) }
                        );
                      }
                    }}
                    data-testid="button-salvar-valor"
                  >
                    Salvar valor
                  </Button>
                </div>
              )}

              {lancamento.comprovanteUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-destructive hover:text-destructive gap-1 px-2 h-7"
                  onClick={handleRemoveComprovante}
                  data-testid="button-remover-comprovante"
                >
                  <X className="h-3 w-3" />
                  Remover comprovante
                </Button>
              )}
            </div>
          </div>

          {/* Right panel: comprovante viewer */}
          <div className="flex-1 flex flex-col bg-background">
            {lancamento.comprovanteUrl ? (
              <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/20">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" />
                    Comprovante anexado
                  </span>
                  <a
                    href={lancamento.comprovanteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-primary flex items-center gap-1 hover:underline"
                  >
                    Abrir em nova aba <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="flex-1">
                  {isPdf ? (
                    <iframe
                      src={lancamento.comprovanteUrl}
                      className="w-full h-full border-0"
                      title="Comprovante"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full p-4">
                      <img
                        src={lancamento.comprovanteUrl}
                        alt="Comprovante"
                        className="max-w-full max-h-full object-contain rounded"
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8">
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`w-full max-w-sm h-56 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-3 transition-all cursor-pointer ${
                    isDragging
                      ? "border-primary bg-primary/5"
                      : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30"
                  }`}
                  onClick={() => document.getElementById("comprovante-file-input")?.click()}
                  data-testid="dropzone-comprovante"
                >
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                    <Upload className={`h-5 w-5 ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <div className="text-center">
                    <p className="font-medium text-sm text-foreground">
                      {isUploading ? "Enviando..." : "Arraste o comprovante aqui"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG • clique para selecionar</p>
                  </div>
                  <input
                    id="comprovante-file-input"
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={handleInputChange}
                    data-testid="input-file-comprovante"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-4 text-center max-w-xs">
                  Após anexar, informe o valor do comprovante para o sistema verificar divergências automaticamente.
                </p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
