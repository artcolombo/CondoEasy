import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  CheckCircle2, Clock, Zap, FileText, Link2, AlertTriangle,
  Building2, RefreshCcw, ShieldCheck, Info,
} from "lucide-react";

type BankStatus = "disponivel" | "em_breve" | "conectado";

type Bank = {
  id: string;
  nome: string;
  logo: string;
  openFinance: BankStatus;
  ofxDisponivel: boolean;
  cnpjSuportado: boolean;
  descricao: string;
};

const BANKS: Bank[] = [
  {
    id: "itau",
    nome: "Itaú Unibanco",
    logo: "🏦",
    openFinance: "disponivel",
    ofxDisponivel: true,
    cnpjSuportado: true,
    descricao: "Exportação OFX disponível no Internet Banking PJ. Open Finance via API v2.",
  },
  {
    id: "bradesco",
    nome: "Bradesco",
    logo: "🏦",
    openFinance: "disponivel",
    ofxDisponivel: true,
    cnpjSuportado: true,
    descricao: "Exportação OFX disponível. Suporte a DDA para CNPJ cadastrado.",
  },
  {
    id: "santander",
    nome: "Santander",
    logo: "🏦",
    openFinance: "disponivel",
    ofxDisponivel: true,
    cnpjSuportado: true,
    descricao: "Exportação OFX disponível no portal PJ. Open Finance ativo.",
  },
  {
    id: "cora",
    nome: "Cora",
    logo: "🏦",
    openFinance: "em_breve",
    ofxDisponivel: true,
    cnpjSuportado: true,
    descricao: "Banco digital focado em PJ. Exportação OFX disponível. Open Finance em implementação.",
  },
  {
    id: "inter",
    nome: "Inter Empresas",
    logo: "🏦",
    openFinance: "em_breve",
    ofxDisponivel: true,
    cnpjSuportado: true,
    descricao: "Exportação CSV/OFX pelo app. Open Finance em desenvolvimento.",
  },
  {
    id: "sicoob",
    nome: "Sicoob / Ailos",
    logo: "🏦",
    openFinance: "em_breve",
    ofxDisponivel: true,
    cnpjSuportado: true,
    descricao: "Cooperativas de crédito. Exportação OFX pelo portal PJ.",
  },
];

const STATUS_BADGE: Record<BankStatus, { label: string; className: string }> = {
  conectado: { label: "Conectado", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  disponivel: { label: "Disponível", className: "bg-blue-50 text-blue-700 border-blue-200" },
  em_breve: { label: "Em breve", className: "bg-zinc-50 text-zinc-500 border-zinc-200" },
};

function BankCard({ bank }: { bank: Bank }) {
  const [showInfo, setShowInfo] = useState(false);
  const statusConfig = STATUS_BADGE[bank.openFinance];

  return (
    <Card className="relative">
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-xl">
              {bank.logo}
            </div>
            <div>
              <p className="font-semibold text-sm">{bank.nome}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {bank.ofxDisponivel && (
                  <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                    <FileText className="h-3 w-3" /> OFX/CSV
                  </span>
                )}
                {bank.cnpjSuportado && (
                  <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                    <Building2 className="h-3 w-3" /> PJ
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant="outline" className={`text-xs ${statusConfig.className}`}>
              {bank.openFinance === "disponivel" && <Zap className="h-3 w-3 mr-1" />}
              {bank.openFinance === "em_breve" && <Clock className="h-3 w-3 mr-1" />}
              {bank.openFinance === "conectado" && <CheckCircle2 className="h-3 w-3 mr-1" />}
              {statusConfig.label}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs px-2 text-muted-foreground"
              onClick={() => setShowInfo(!showInfo)}
            >
              <Info className="h-3 w-3 mr-1" /> Detalhes
            </Button>
          </div>
        </div>
        {showInfo && (
          <p className="mt-3 text-xs text-muted-foreground border-t pt-3 leading-relaxed">
            {bank.descricao}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function ConexoesBancarias() {
  return (
    <div className="space-y-10 max-w-4xl animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Conexões Bancárias</h1>
        <p className="text-muted-foreground mt-2">
          Integre o Auditoria Fácil diretamente com a conta bancária do condomínio para importar lançamentos automaticamente.
        </p>
      </div>

      {/* OFX/CSV — available now */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full bg-emerald-100 flex items-center justify-center">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <h2 className="text-lg font-semibold">Importação por Arquivo — Disponível Agora</h2>
        </div>
        <Card className="border-emerald-200 bg-emerald-50/30">
          <CardContent className="pt-5 space-y-3">
            <p className="text-sm text-foreground leading-relaxed">
              Todos os grandes bancos brasileiros permitem exportar o extrato da conta PJ nos formatos <strong>OFX</strong> ou <strong>CSV</strong>.
              Basta baixar o arquivo no Internet Banking e arrastá-lo para a tela de importação — o sistema parseia automaticamente, sem necessidade de configuração.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="flex items-start gap-2 text-sm">
                <FileText className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Formato OFX</p>
                  <p className="text-xs text-muted-foreground">Padrão FEBRABAN, exportado por Itaú, Bradesco, Santander</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <FileText className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Formato CSV</p>
                  <p className="text-xs text-muted-foreground">Cora, Inter, Sicoob e demais bancos digitais</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <RefreshCcw className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Detecção automática</p>
                  <p className="text-xs text-muted-foreground">Categoria, duplicatas e valores atípicos detectados na importação</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* DDA */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
            <Zap className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <h2 className="text-lg font-semibold">DDA — Débito Direto Autorizado</h2>
        </div>
        <Card className="border-blue-200 bg-blue-50/20">
          <CardContent className="pt-5 space-y-3">
            <p className="text-sm text-foreground leading-relaxed">
              O DDA é um serviço bancário que permite ao condomínio visualizar todos os boletos emitidos contra seu CNPJ antes do vencimento.
              Quando o boleto é pago e compensado no extrato, o sistema pode cruzar o <strong>código de barras do DDA</strong> com o lançamento correspondente e conciliar automaticamente — dispensando o upload do comprovante PDF para fornecedores como SABESP, CPFL, Thyssenkrupp, etc.
            </p>
            <div className="rounded-lg border border-blue-200 bg-white p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Como funciona a conciliação DDA</p>
              <div className="space-y-2">
                {[
                  { step: "1", text: "O banco disponibiliza os boletos recebidos via DDA para o CNPJ do condomínio" },
                  { step: "2", text: "O Auditoria Fácil importa o extrato via OFX — cada lançamento traz o código de identificação do boleto" },
                  { step: "3", text: "O sistema cruza o código de barras do DDA com o lançamento de débito no extrato" },
                  { step: "4", text: "O lançamento é marcado como \"Conciliado\" automaticamente — sem upload manual de PDF" },
                ].map(({ step, text }) => (
                  <div key={step} className="flex items-start gap-2.5 text-sm">
                    <span className="h-5 w-5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{step}</span>
                    <span className="text-muted-foreground leading-snug">{text}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-start gap-2 text-xs text-muted-foreground bg-amber-50 border border-amber-100 rounded p-3">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
              <span>A integração DDA requer que a conta PJ do condomínio tenha o serviço de DDA ativo no banco e que o banco ofereça API de acesso a esse serviço. Entre em contato para verificar compatibilidade.</span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Open Finance */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full bg-violet-100 flex items-center justify-center">
            <Link2 className="h-3.5 w-3.5 text-violet-600" />
          </div>
          <h2 className="text-lg font-semibold">Open Finance Brasil — Integração Direta</h2>
        </div>
        <Card className="border-violet-200 bg-violet-50/20">
          <CardContent className="pt-5 space-y-3">
            <p className="text-sm text-foreground leading-relaxed">
              O Open Finance Brasil (regulamentado pelo Banco Central) permite que plataformas de auditoria leiam os lançamentos bancários em tempo real, com consentimento do correntista.
              Em vez de exportar um arquivo OFX manualmente, os lançamentos entram automaticamente assim que são compensados.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-start gap-2 text-sm">
                <ShieldCheck className="h-4 w-4 text-violet-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Consentimento do correntista</p>
                  <p className="text-xs text-muted-foreground">O síndico autoriza o acesso via app do banco — pode revogar a qualquer momento</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <Zap className="h-4 w-4 text-violet-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Dados em tempo real</p>
                  <p className="text-xs text-muted-foreground">Lançamentos sincronizados diariamente sem ação manual</p>
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2 text-xs text-muted-foreground bg-violet-50 border border-violet-100 rounded p-3">
              <Info className="h-3.5 w-3.5 text-violet-500 mt-0.5 shrink-0" />
              <span>A integração via Open Finance requer registro como Instituição Participante no Banco Central (Diretório de Participantes). Esta funcionalidade está em roadmap — enquanto isso, use a importação OFX/CSV disponível agora.</span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Banks grid */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Status por Banco</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BANKS.map(bank => <BankCard key={bank.id} bank={bank} />)}
        </div>
      </section>

      {/* FAQ */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Dúvidas Frequentes</h2>
        <Accordion type="single" collapsible className="border rounded-lg divide-y">
          <AccordionItem value="ofx-how" className="px-4 border-0">
            <AccordionTrigger className="text-sm font-medium py-4">Como exporto o extrato OFX do meu banco?</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground pb-4 space-y-2">
              <p><strong>Itaú:</strong> Internet Banking PJ → Conta Corrente → Extratos → Exportar → Formato OFX</p>
              <p><strong>Bradesco:</strong> Internet Banking PJ → Conta → Extratos → Download → OFX</p>
              <p><strong>Santander:</strong> Portal PJ → Conta → Extratos → Exportar → OFX</p>
              <p><strong>Cora / Inter:</strong> App ou portal → Extrato → Baixar CSV</p>
              <p>Selecione o período desejado (geralmente mensal) e salve o arquivo. Depois, arraste-o para a tela de importação de extrato.</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="dda-req" className="px-4 border-0">
            <AccordionTrigger className="text-sm font-medium py-4">O condomínio precisa ter conta PJ para usar o DDA?</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground pb-4">
              Sim. O DDA é um serviço da conta corrente PJ (CNPJ). O condomínio precisa ter o DDA ativado junto ao banco e o CNPJ cadastrado como beneficiário. A maioria dos bancos ativa gratuitamente mediante solicitação pelo gerente de conta.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="open-finance-timeline" className="px-4 border-0">
            <AccordionTrigger className="text-sm font-medium py-4">Quando a integração Open Finance estará disponível?</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground pb-4">
              A integração direta via Open Finance Brasil requer credenciamento regulatório no Banco Central (processo que leva alguns meses). Enquanto isso, a importação OFX/CSV cobre 100% dos casos de uso — basta exportar o arquivo do Internet Banking mensalmente e arrastar para o sistema.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
    </div>
  );
}
