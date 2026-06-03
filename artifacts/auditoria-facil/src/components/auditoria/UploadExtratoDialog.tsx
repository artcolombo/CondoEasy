import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useUploadExtrato, getListExtratosQueryKey, getGetSumarioQueryKey, getGetAuditoriaQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Wand2 } from "lucide-react";
import { LancamentoInputTipo } from "@workspace/api-client-react";

const formSchema = z.object({
  nomeArquivo: z.string().min(1, "Obrigatório"),
  banco: z.string().min(1, "Obrigatório"),
  mesReferencia: z.string().min(1, "Obrigatório"),
  lancamentosJson: z.string().min(1, "Insira os lançamentos em formato JSON")
});

type FormValues = z.infer<typeof formSchema>;

const DEMO_DATA = [
  {
    data: "2023-10-05T00:00:00Z",
    historico: "PAGAMENTO CONTA DE LUZ ENEL",
    valor: 1540.50,
    tipo: "debito" as LancamentoInputTipo,
    categoria: "energia"
  },
  {
    data: "2023-10-06T00:00:00Z",
    historico: "TAXA CONDOMINIAL APTO 101",
    valor: 850.00,
    tipo: "credito" as LancamentoInputTipo
  },
  {
    data: "2023-10-10T00:00:00Z",
    historico: "MANUTENÇÃO ELEVADOR ATLAS",
    valor: 2300.00,
    tipo: "debito" as LancamentoInputTipo,
    categoria: "elevadores"
  },
  {
    data: "2023-10-15T00:00:00Z",
    historico: "FOLHA DE PAGAMENTO - PORTARIA",
    valor: 4500.00,
    tipo: "debito" as LancamentoInputTipo,
    categoria: "folha_pagamento"
  },
  {
    data: "2023-10-15T00:00:00Z",
    historico: "FOLHA DE PAGAMENTO - LIMPEZA",
    valor: 3200.00,
    tipo: "debito" as LancamentoInputTipo,
    categoria: "folha_pagamento"
  },
  {
    data: "2023-10-20T00:00:00Z",
    historico: "COMPRA MATERIAL LIMPEZA MAX",
    valor: 850.75,
    tipo: "debito" as LancamentoInputTipo,
    categoria: "limpeza"
  },
  {
    data: "2023-10-22T00:00:00Z",
    historico: "PAGAMENTO CONTA DE AGUA SABESP",
    valor: 3100.20,
    tipo: "debito" as LancamentoInputTipo,
    categoria: "agua"
  },
  {
    data: "2023-10-22T00:00:00Z",
    historico: "PAGAMENTO CONTA DE AGUA SABESP",
    valor: 3100.20,
    tipo: "debito" as LancamentoInputTipo,
    categoria: "agua"
  },
  {
    data: "2023-10-25T00:00:00Z",
    historico: "REFORMA JARDIM - PLANTAS EXOTICAS",
    valor: 15000.00,
    tipo: "debito" as LancamentoInputTipo,
    categoria: "manutencao"
  }
];

export function UploadExtratoDialog({ 
  open, 
  onOpenChange,
  auditoriaId
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
  auditoriaId: number;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nomeArquivo: "",
      banco: "",
      mesReferencia: "",
      lancamentosJson: "",
    },
  });

  const uploadExtrato = useUploadExtrato();

  const loadDemoData = () => {
    form.setValue("nomeArquivo", "extrato_outubro_2023.csv");
    form.setValue("banco", "Itaú");
    form.setValue("mesReferencia", "10/2023");
    form.setValue("lancamentosJson", JSON.stringify(DEMO_DATA, null, 2));
  };

  const onSubmit = (values: FormValues) => {
    try {
      const lancamentosParsed = JSON.parse(values.lancamentosJson);
      
      if (!Array.isArray(lancamentosParsed)) {
        throw new Error("Os lançamentos devem ser um array JSON válido.");
      }

      uploadExtrato.mutate(
        { 
          auditoriaId, 
          data: {
            nomeArquivo: values.nomeArquivo,
            banco: values.banco,
            mesReferencia: values.mesReferencia,
            lancamentos: lancamentosParsed
          }
        },
        {
          onSuccess: () => {
            toast({
              title: "Extrato carregado",
              description: "Os dados foram importados com sucesso.",
            });
            queryClient.invalidateQueries({ queryKey: getListExtratosQueryKey(auditoriaId) });
            queryClient.invalidateQueries({ queryKey: getGetSumarioQueryKey(auditoriaId) });
            queryClient.invalidateQueries({ queryKey: getGetAuditoriaQueryKey(auditoriaId) });
            onOpenChange(false);
            form.reset();
          },
          onError: () => {
            toast({
              title: "Erro no upload",
              description: "Não foi possível carregar o extrato.",
              variant: "destructive",
            });
          },
        }
      );
    } catch (e: any) {
      toast({
        title: "JSON Inválido",
        description: e.message || "Verifique o formato dos dados.",
        variant: "destructive"
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Importar Extrato</DialogTitle>
          <DialogDescription>
            Carregue os dados do extrato bancário para análise.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <div className="flex justify-end mb-2">
              <Button type="button" variant="outline" size="sm" onClick={loadDemoData} className="gap-2 text-primary">
                <Wand2 className="h-4 w-4" />
                Carregar dados demo
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="nomeArquivo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Arquivo / Referência</FormLabel>
                    <FormControl>
                      <Input placeholder="extrato.csv" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="banco"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Banco</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Itaú, Bradesco" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="mesReferencia"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mês de Referência</FormLabel>
                  <FormControl>
                    <Input placeholder="MM/AAAA" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="lancamentosJson"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dados dos Lançamentos (JSON)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="[{ data, historico, valor, tipo, categoria }]" 
                      className="font-mono h-48 text-sm"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter className="pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={uploadExtrato.isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={uploadExtrato.isPending}>
                {uploadExtrato.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Importar
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
