export const CATEGORIAS_DISPLAY: Record<string, string> = {
  agua: 'Água',
  energia: 'Energia Elétrica',
  elevadores: 'Elevadores',
  limpeza: 'Limpeza',
  seguranca: 'Segurança',
  manutencao: 'Manutenção',
  tributos: 'Tributos/Impostos',
  fornecedores: 'Fornecedores',
  folha_pagamento: 'Folha de Pagamento',
  outros: 'Outros',
};

export const STATUS_DISPLAY: Record<string, string> = {
  em_andamento: 'Em Andamento',
  concluida: 'Concluída',
  arquivada: 'Arquivada',
};

export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
};
