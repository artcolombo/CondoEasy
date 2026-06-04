import { useState, useCallback, useRef } from "react";
import { useUploadExtrato, getListExtratosQueryKey, getGetSumarioQueryKey, getGetAuditoriaQueryKey, getListLancamentosQueryKey, getGetAlertasQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Wand2, Upload, FileText, X, CheckCircle2, AlertTriangle } from "lucide-react";
import { parseOFX, parseCSV, type ParsedLancamento } from "@/lib/parseExtrato";
import { LancamentoInputTipo } from "@workspace/api-client-react";

const DEMO_DATA = [
  { data: "2023-10-05T00:00:00Z", historico: "PAGAMENTO CONTA DE LUZ ENEL", valor: 1540.50, tipo: "debito" as LancamentoInputTipo, categoria: "energia" },
  { data: "2023-10-06T00:00:00Z", historico: "TAXA CONDOMINIAL APTO 101", valor: 850.00, tipo: "credito" as LancamentoInputTipo },
  { data: "2023-10-10T00:00:00Z", historico: "MANUTENÇÃO ELEVADOR ATLAS", valor: 2300.00, tipo: "debito" as LancamentoInputTipo, categoria: "elevadores" },
  { data: "2023-10-15T00:00:00Z", historico: "FOLHA DE PAGAMENTO - PORTARIA", valor: 4500.00, tipo: "debito" as LancamentoInputTipo, categoria: "folha_pagamento" },
  { data: "2023-10-15T00:00:00Z", historico: "FOLHA DE PAGAMENTO - LIMPEZA", valor: 3200.00, tipo: "debito" as LancamentoInputTipo, categoria: "folha_pagamento" },
  { data: "2023-10-20T00:00:00Z", historico: "COMPRA MATERIAL LIMPEZA MAX", valor: 850.75, tipo: "debito" as LancamentoInputTipo, categoria: "limpeza" },
  { data: "2023-10-22T00:00:00Z", historico: "PAGAMENTO CONTA DE AGUA SABESP", valor: 3100.20, tipo: "debito" as LancamentoInputTipo, categoria: "agua" },
  { data: "2023-10-22T00:00:00Z", historico: "PAGAMENTO CONTA DE AGUA SABESP", valor: 3100.20, tipo: "debito" as LancamentoInputTipo, categoria: "agua" },
  { data: "2023-10-25T00:00:00Z", historico: "REFORMA JARDIM - PLANTAS EXOTICAS", valor: 15000.00, tipo: "debito" as LancamentoInputTipo, categoria: "manutencao" },
];

function formatCurrency(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

type Props = { open: boolean; onOpenChange: (open: boolean) => void; auditoriaId: number };

export function UploadExtratoDialog({ open, onOpenChange, auditoriaId }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const uploadExtrato = useUploadExtrato();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [banco, setBanco] = useState("");
  const [mesReferencia, setMesReferencia] = useState("");
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [parsedFile, setParsedFile] = useState<{ name: string; lancamentos: ParsedLancamento[] } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const reset = () => {
    setBanco("");
    setMesReferencia("");
    setJsonText("");
    setJsonError(null);
    setParsedFile(null);
    setParseError(null);
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListExtratosQueryKey(auditoriaId) });
    queryClient.invalidateQueries({ queryKey: getGetSumarioQueryKey(auditoriaId) });
    queryClient.invalidateQueries({ queryKey: getGetAuditoriaQueryKey(auditoriaId) });
    queryClient.invalidateQueries({ queryKey: getListLancamentosQueryKey(auditoriaId) });
    queryClient.invalidateQueries({ queryKey: getGetAlertasQueryKey(auditoriaId) });
  };

  const parseFile = useCallback(async (file: File) => {
    setParseError(null);
    setParsedFile(null);
    const content = await file.text();
    const ext = file.name.split(".").pop()?.toLowerCase();
    let parsed: ParsedLancamento[] = [];

    if (ext === "ofx" || ext === "qfx") {
      parsed = parseOFX(content);
    } else if (ext === "csv" || ext === "txt") {
      parsed = parseCSV(content);
    } else if (ext === "json") {
      try {
        const json = JSON.parse(content);
        parsed = Array.isArray(json) ? json : [];
      } catch {
        setParseError("Arquivo JSON inválido.");
        return;
      }
    } else {
      setParseError("Formato não suportado. Use OFX, CSV ou JSON.");
      return;
    }

    if (parsed.length === 0) {
      setParseError("Nenhum lançamento encontrado no arquivo. Verifique o formato.");
      return;
    }

    setParsedFile({ name: file.name, lancamentos: parsed });

    if (!banco) {
      const nameLower = file.name.toLowerCase();
      if (nameLower.includes("itau") || nameLower.includes("itaú")) setBanco("Itaú");
      else if (nameLower.includes("bradesco")) setBanco("Bradesco");
      else if (nameLower.includes("santander")) setBanco("Santander");
      else if (nameLower.includes("cora")) setBanco("Cora");
      else if (nameLower.includes("inter")) setBanco("Inter");
      else if (nameLower.includes("sicoob")) setBanco("Sicoob");
    }
  }, [banco]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) parseFile(file);
  }, [parseFile]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
  };

  const submitFromFile = () => {
    if (!parsedFile || !banco || !mesReferencia) return;
    uploadExtrato.mutate(
      { auditoriaId, data: { nomeArquivo: parsedFile.name, banco, mesReferencia, lancamentos: parsedFile.lancamentos as any } },
      {
        onSuccess: () => {
          toast({ title: `${parsedFile.lancamentos.length} lançamentos importados com sucesso` });
          invalidateAll();
          onOpenChange(false);
          reset();
        },
        onError: () => toast({ title: "Erro ao importar extrato", variant: "destructive" }),
      }
    );
  };

  const submitFromJson = () => {
    setJsonError(null);
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
      if (!Array.isArray(parsed)) throw new Error("Deve ser um array JSON.");
    } catch (e: any) {
      setJsonError(e.message);
      return;
    }
    uploadExtrato.mutate(
      { auditoriaId, data: { nomeArquivo: `extrato_${mesReferencia.replace("/", "_")}_manual.json`, banco, mesReferencia, lancamentos: parsed } },
      {
        onSuccess: () => {
          toast({ title: "Extrato importado com sucesso" });
          invalidateAll();
          onOpenChange(false);
          reset();
        },
        onError: () => toast({ title: "Erro ao importar extrato", variant: "destructive" }),
      }
    );
  };

  const loadDemo = () => {
    setBanco("Itaú");
    setMesReferencia("10/2023");
    setJsonText(JSON.stringify(DEMO_DATA, null, 2));
  };

  const creditCount = parsedFile?.lancamentos.filter(l => l.tipo === "credito").length ?? 0;
  const debitCount = parsedFile?.lancamentos.filter(l => l.tipo === "debito").length ?? 0;

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle>Importar Extrato Bancário</DialogTitle>
          <DialogDescription>
            Arraste um arquivo OFX/CSV exportado do banco ou cole os dados em JSON.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="arquivo" className="mt-2">
          <TabsList className="w-full grid grid-cols-2">
            <TabsTrigger value="arquivo">Arquivo OFX / CSV</TabsTrigger>
            <TabsTrigger value="json">JSON Manual</TabsTrigger>
          </TabsList>

          {/* FILE TAB */}
          <TabsContent value="arquivo" className="space-y-4 pt-2">
            {!parsedFile ? (
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-3 py-12 cursor-pointer transition-all ${
                  isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30"
                }`}
                data-testid="dropzone-extrato"
              >
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                  <Upload className={`h-5 w-5 ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div className="text-center">
                  <p className="font-medium text-sm">Arraste o extrato do banco aqui</p>
                  <p className="text-xs text-muted-foreground mt-1">OFX, QFX, CSV, TXT • ou clique para selecionar</p>
                </div>
                <div className="flex gap-2">
                  {["OFX", "QFX", "CSV", "TXT"].map(fmt => (
                    <Badge key={fmt} variant="outline" className="text-xs">{fmt}</Badge>
                  ))}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".ofx,.qfx,.csv,.txt,.json"
                  className="hidden"
                  onChange={handleFileInput}
                />
              </div>
            ) : (
              <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="font-medium text-sm">{parsedFile.name}</span>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setParsedFile(null)}>
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 border gap-1" variant="outline">
                    <CheckCircle2 className="h-3 w-3" /> {creditCount} entradas
                  </Badge>
                  <Badge className="bg-red-50 text-red-700 border-red-200 border gap-1" variant="outline">
                    <AlertTriangle className="h-3 w-3" /> {debitCount} saídas
                  </Badge>
                  <Badge variant="outline">{parsedFile.lancamentos.length} total</Badge>
                </div>
                <div className="border rounded-md overflow-hidden max-h-44 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted sticky top-0">
                      <tr>
                        <th className="text-left p-2 font-medium">Data</th>
                        <th className="text-left p-2 font-medium">Histórico</th>
                        <th className="text-right p-2 font-medium">Valor</th>
                        <th className="text-right p-2 font-medium">Tipo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedFile.lancamentos.slice(0, 60).map((l, idx) => (
                        <tr key={idx} className="border-t">
                          <td className="p-2 text-muted-foreground whitespace-nowrap">{formatDate(l.data)}</td>
                          <td className="p-2 max-w-[200px] truncate">{l.historico}</td>
                          <td className={`p-2 text-right font-mono ${l.tipo === "credito" ? "text-emerald-600" : ""}`}>
                            {formatCurrency(l.valor)}
                          </td>
                          <td className="p-2 text-right">
                            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${l.tipo === "credito" ? "text-emerald-600 border-emerald-200" : ""}`}>
                              {l.tipo === "credito" ? "entrada" : "saída"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parsedFile.lancamentos.length > 60 && (
                  <p className="text-xs text-muted-foreground text-center">
                    Pré-visualizando 60 de {parsedFile.lancamentos.length} lançamentos
                  </p>
                )}
              </div>
            )}

            {parseError && (
              <p className="text-sm text-destructive flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" /> {parseError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="file-banco">Banco</Label>
                <Input id="file-banco" value={banco} onChange={e => setBanco(e.target.value)} placeholder="Ex: Itaú, Bradesco" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="file-mes">Mês de Referência</Label>
                <Input id="file-mes" value={mesReferencia} onChange={e => setMesReferencia(e.target.value)} placeholder="MM/AAAA" />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => { onOpenChange(false); reset(); }} disabled={uploadExtrato.isPending}>
                Cancelar
              </Button>
              <Button
                onClick={submitFromFile}
                disabled={!parsedFile || !banco || !mesReferencia || uploadExtrato.isPending}
                data-testid="button-importar-arquivo"
              >
                {uploadExtrato.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {parsedFile ? `Importar ${parsedFile.lancamentos.length} lançamentos` : "Importar"}
              </Button>
            </DialogFooter>
          </TabsContent>

          {/* JSON TAB */}
          <TabsContent value="json" className="space-y-4 pt-2">
            <div className="flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={loadDemo} className="gap-2 text-primary">
                <Wand2 className="h-4 w-4" /> Carregar dados demo
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="json-banco">Banco</Label>
                <Input id="json-banco" value={banco} onChange={e => setBanco(e.target.value)} placeholder="Ex: Itaú" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="json-mes">Mês de Referência</Label>
                <Input id="json-mes" value={mesReferencia} onChange={e => setMesReferencia(e.target.value)} placeholder="MM/AAAA" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="json-text">Lançamentos (JSON)</Label>
              <Textarea
                id="json-text"
                value={jsonText}
                onChange={e => { setJsonText(e.target.value); setJsonError(null); }}
                placeholder='[{ "data": "2024-01-08T00:00:00Z", "historico": "DEB AUT SABESP", "valor": 1850, "tipo": "debito" }]'
                className="font-mono h-52 text-sm"
              />
              {jsonError && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> {jsonError}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => { onOpenChange(false); reset(); }} disabled={uploadExtrato.isPending}>
                Cancelar
              </Button>
              <Button
                onClick={submitFromJson}
                disabled={!jsonText || !banco || !mesReferencia || uploadExtrato.isPending}
                data-testid="button-importar-json"
              >
                {uploadExtrato.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Importar
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
