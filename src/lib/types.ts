export interface Client {
  id: string;
  name: string;
  cpf_cnpj: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Quote {
  id: string;
  number: string;
  client_id: string | null;
  date: string;
  validity_days: number;
  freight: number;
  observations: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
  client?: Client;
}

export interface QuoteItem {
  id: string;
  quote_id: string;
  parent_item_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  sort_order: number;
  created_at: string;
  subItems?: QuoteItem[];
}

export interface ServiceOrder {
  id: string;
  number: string;
  client_id: string | null;
  quote_id: string | null;
  opened_date: string;
  expected_date: string | null;
  technician: string;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  description: string;
  observations: string;
  created_at: string;
  updated_at: string;
  client?: Client;
  quote?: Quote;
}

export type CreateClient = Omit<Client, 'id' | 'created_at' | 'updated_at'>;
export type CreateQuote = Omit<Quote, 'id' | 'created_at' | 'updated_at' | 'client'>;
export type CreateQuoteItem = Omit<QuoteItem, 'id' | 'created_at' | 'subItems'>;
export type CreateServiceOrder = Omit<ServiceOrder, 'id' | 'created_at' | 'updated_at' | 'client' | 'quote'>;

export const OS_STATUS_LABELS: Record<ServiceOrder['status'], string> = {
  open: 'Aberta',
  in_progress: 'Em andamento',
  completed: 'Concluída',
  cancelled: 'Cancelada',
};

export const OS_STATUS_COLORS: Record<ServiceOrder['status'], string> = {
  open: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  in_progress: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  completed: 'bg-green-500/20 text-green-400 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export const QUOTE_STATUS_LABELS: Record<Quote['status'], string> = {
  draft: 'Rascunho',
  sent: 'Enviado',
  approved: 'Aprovado',
  rejected: 'Rejeitado',
};

export const QUOTE_STATUS_COLORS: Record<Quote['status'], string> = {
  draft: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  sent: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  approved: 'bg-green-500/20 text-green-400 border-green-500/30',
  rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export function formatCurrency(value: number): string {
  if (value === 0) return 'Incluso';
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatCurrencyStrict(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('pt-BR');
}

export function calcItemTotal(item: QuoteItem): number {
  const base = item.unit_price * item.quantity;
  const subs = (item.subItems ?? []).reduce((s, sub) => s + sub.unit_price * sub.quantity, 0);
  return base + subs;
}

export function calcSubtotal(items: QuoteItem[]): number {
  return items.reduce((sum, item) => sum + calcItemTotal(item), 0);
}

export function calcTotal(items: QuoteItem[], freight: number): number {
  return calcSubtotal(items) + freight;
}

export function generateQuoteNumber(): string {
  const n = Math.floor(Math.random() * 9000) + 1000;
  return `AVT-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`;
}

export function generateOSNumber(): string {
  const n = Math.floor(Math.random() * 9000) + 1000;
  return `OS-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`;
}

export function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

// Cash Flow Types
export type CashEntryType = 'income' | 'expense';

export type CashCategory =
  // Income
  | 'services'
  | 'products'
  | 'other_income'
  // Expenses
  | 'taxes'
  | 'tributes'
  | 'iss'
  | 'icms'
  | 'pis_cofins'
  | 'irpj'
  | 'csll'
  | 'accounting_fees'
  | 'operational'
  | 'payroll'
  | 'rent'
  | 'utilities'
  | 'other_expenses';

export type PaymentMethod = 'pix' | 'card_paypal' | 'ted' | 'cash' | 'boleto';

export interface CashEntry {
  id: string;
  type: CashEntryType;
  category: CashCategory;
  description: string;
  amount: number;
  payment_method: PaymentMethod;
  entry_date: string;
  reference_month: string;
  document_number: string;
  notes: string;
  is_tax_deductible: boolean;
  client_id: string | null;
  service_order_id: string | null;
  created_at: string;
  updated_at: string;
  client?: Client;
  service_order?: ServiceOrder;
}

export type CreateCashEntry = Omit<CashEntry, 'id' | 'created_at' | 'updated_at' | 'client' | 'service_order'>;

export const CASH_TYPE_LABELS: Record<CashEntryType, string> = {
  income: 'Entrada',
  expense: 'Saída',
};

export const CASH_CATEGORY_LABELS: Record<CashCategory, string> = {
  services: 'Serviços',
  products: 'Produtos',
  other_income: 'Outras Entradas',
  taxes: 'Impostos',
  tributes: 'Tributos',
  iss: 'ISS',
  icms: 'ICMS',
  pis_cofins: 'PIS/COFINS',
  irpj: 'IRPJ',
  csll: 'CSLL',
  accounting_fees: 'Honorários Contábeis',
  operational: 'Operacional',
  payroll: 'Folha de Pagamento',
  rent: 'Aluguel',
  utilities: 'Utilidades',
  other_expenses: 'Outras Despesas',
};

export const CASH_CATEGORY_GROUPS: Record<'income' | 'expense', CashCategory[]> = {
  income: ['services', 'products', 'other_income'],
  expense: [
    'taxes',
    'tributes',
    'iss',
    'icms',
    'pis_cofins',
    'irpj',
    'csll',
    'accounting_fees',
    'operational',
    'payroll',
    'rent',
    'utilities',
    'other_expenses',
  ],
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: 'PIX',
  card_paypal: 'Cartão (PayPal)',
  ted: 'TED/Transferência',
  cash: 'Dinheiro',
  boleto: 'Boleto',
};

export function formatMonthYear(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr + '-01T00:00:00');
  return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

export function getMonthYearKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function parseMonthYear(key: string): Date {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1);
}
