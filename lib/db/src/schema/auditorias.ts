import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const auditoriasTable = pgTable("auditorias", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  condominio: text("condominio").notNull(),
  periodo: text("periodo").notNull(),
  descricao: text("descricao"),
  status: text("status").notNull().default("em_andamento"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAuditoriaSchema = createInsertSchema(auditoriasTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAuditoria = z.infer<typeof insertAuditoriaSchema>;
export type Auditoria = typeof auditoriasTable.$inferSelect;

export const extratosTable = pgTable("extratos", {
  id: serial("id").primaryKey(),
  auditoriaId: integer("auditoria_id").notNull().references(() => auditoriasTable.id, { onDelete: "cascade" }),
  nomeArquivo: text("nome_arquivo").notNull(),
  banco: text("banco").notNull(),
  mesReferencia: text("mes_referencia").notNull(),
  totalCreditos: text("total_creditos").notNull().default("0"),
  totalDebitos: text("total_debitos").notNull().default("0"),
  totalLancamentos: integer("total_lancamentos").notNull().default(0),
  status: text("status").notNull().default("processado"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertExtratoSchema = createInsertSchema(extratosTable).omit({ id: true, createdAt: true });
export type InsertExtrato = z.infer<typeof insertExtratoSchema>;
export type Extrato = typeof extratosTable.$inferSelect;

export const obrasTable = pgTable("obras", {
  id: serial("id").primaryKey(),
  auditoriaId: integer("auditoria_id").notNull().references(() => auditoriasTable.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  fornecedor: text("fornecedor"),
  valorContratado: text("valor_contratado").notNull(),
  status: text("status").notNull().default("planejada"),
  dataInicio: text("data_inicio"),
  dataPrevisaoFim: text("data_previsao_fim"),
  dataFim: text("data_fim"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertObraSchema = createInsertSchema(obrasTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertObra = z.infer<typeof insertObraSchema>;
export type Obra = typeof obrasTable.$inferSelect;

export const lancamentosTable = pgTable("lancamentos", {
  id: serial("id").primaryKey(),
  extratoId: integer("extrato_id").notNull().references(() => extratosTable.id, { onDelete: "cascade" }),
  auditoriaId: integer("auditoria_id").notNull().references(() => auditoriasTable.id, { onDelete: "cascade" }),
  obraId: integer("obra_id").references(() => obrasTable.id, { onDelete: "set null" }),
  data: text("data").notNull(),
  historico: text("historico").notNull(),
  valor: text("valor").notNull(),
  tipo: text("tipo").notNull(),
  categoria: text("categoria").notNull().default("outros"),
  statusAuditoria: text("status_auditoria").notNull().default("pendente"),
  comprovanteUrl: text("comprovante_url"),
  comprovanteValor: text("comprovante_valor"),
  observacao: text("observacao"),
  flagDuplicata: text("flag_duplicata").notNull().default("false"),
  flagAtipico: text("flag_atipico").notNull().default("false"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertLancamentoSchema = createInsertSchema(lancamentosTable).omit({ id: true, createdAt: true });
export type InsertLancamento = z.infer<typeof insertLancamentoSchema>;
export type Lancamento = typeof lancamentosTable.$inferSelect;
