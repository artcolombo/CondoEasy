import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateAuditoria, getListAuditoriasQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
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
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

const formSchema = z.object({
  nome: z.string().min(3, "O nome deve ter pelo menos 3 caracteres"),
  condominio: z.string().min(2, "Informe o nome do condomínio"),
  periodo: z.string().min(4, "Informe o período (ex: Jan-Dez/2023)"),
  descricao: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function NovaAuditoriaDialog({ 
  open, 
  onOpenChange 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void 
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nome: "",
      condominio: "",
      periodo: "",
      descricao: "",
    },
  });

  const createAuditoria = useCreateAuditoria();

  const onSubmit = (values: FormValues) => {
    createAuditoria.mutate(
      { data: values },
      {
        onSuccess: (data) => {
          toast({
            title: "Auditoria criada",
            description: "A nova auditoria foi criada com sucesso.",
          });
          queryClient.invalidateQueries({ queryKey: getListAuditoriasQueryKey() });
          onOpenChange(false);
          form.reset();
          setLocation(`/auditorias/${data.id}`);
        },
        onError: () => {
          toast({
            title: "Erro ao criar",
            description: "Ocorreu um erro ao tentar criar a auditoria.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Nova Auditoria</DialogTitle>
          <DialogDescription>
            Crie um novo processo de auditoria preenchendo as informações básicas abaixo.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome da Auditoria</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Auditoria Anual 2023" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="condominio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Condomínio</FormLabel>
                  <FormControl>
                    <Input placeholder="Nome do condomínio" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="periodo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Período de Referência</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Janeiro a Dezembro de 2023" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição (Opcional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Detalhes adicionais..." {...field} />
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
                disabled={createAuditoria.isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={createAuditoria.isPending}>
                {createAuditoria.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Criar
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
