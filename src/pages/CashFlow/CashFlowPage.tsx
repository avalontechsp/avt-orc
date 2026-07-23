import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Download,
  ChevronLeft,
  ChevronRight,
  Filter,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Search,
  X,
  Calendar,
  Layers,
  Tag,
  Wallet,
  Coins,
  CreditCard,
  Building2,
  Banknote,
  Receipt,
  ReceiptText,
  Briefcase,
  Package,
  ArrowUpCircle,
  Percent,
  Calculator,
  Settings,
  Users,
  Home,
  Zap,
  ArrowDownCircle,
  FileText,
  Landmark,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../../lib/supabase';
import type { CashEntry, CashCategory, CashEntryType, PaymentMethod } from '../../lib/types';
import {
  CASH_CATEGORY_LABELS,
  CASH_CATEGORY_GROUPS,
  PAYMENT_METHOD_LABELS,
  formatCurrencyStrict,
  formatDate,
  formatMonthYear,
  getMonthYearKey,
  parseMonthYear,
} from '../../lib/types';
import { useToastStore } from '../../hooks/useToast';
import { CashEntryFormModal } from './CashEntryFormModal';
import { ConfirmModal } from '../../components/UI/ConfirmModal';
import { SelectDropdown } from '../../components/UI/SelectDropdown';

const PAYMENT_ICONS: Record<PaymentMethod, React.ElementType> = {
  pix: Coins,
  card_paypal: CreditCard,
  ted: Building2,
  cash: Banknote,
  boleto: Receipt,
};

const CATEGORY_ICONS: Record<CashCategory, React.ElementType> = {
  services: Briefcase,
  products: Package,
  other_income: ArrowUpCircle,
  taxes: Percent,
  tributes: Landmark,
  iss: ReceiptText,
  icms: ReceiptText,
  pis_cofins: ReceiptText,
  irpj: ReceiptText,
  csll: ReceiptText,
  accounting_fees: Calculator,
  operational: Settings,
  payroll: Users,
  rent: Home,
  utilities: Zap,
  other_expenses: ArrowDownCircle,
};

export function CashFlowPage() {
  const [entries, setEntries] = useState<CashEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(getMonthYearKey(new Date()));
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CashEntry | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<CashEntryType | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<CashCategory | 'all'>('all');
  const [filterPayment, setFilterPayment] = useState<PaymentMethod | 'all'>('all');
  const [showFilters, setShowFilters] = useState(false);

  const toast = useToastStore((s) => s.addToast);

  const fetchEntries = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('cash_entries')
      .select('*, client:clients(id, name), service_order:service_orders(id, number)')
      .order('entry_date', { ascending: false });

    if (error) {
      toast('error', 'Erro ao carregar lançamentos');
    } else {
      setEntries(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const months = useMemo(() => {
    const uniqueMonths = new Set<string>();
    entries.forEach((e) => {
      // Convert date "YYYY-MM-01" to "YYYY-MM"
      const monthKey = e.reference_month.substring(0, 7);
      uniqueMonths.add(monthKey);
    });
    const sorted = Array.from(uniqueMonths).sort((a, b) => b.localeCompare(a));
    if (!sorted.includes(selectedMonth)) sorted.unshift(selectedMonth);
    return sorted;
  }, [entries, selectedMonth]);

  // Filter entries by selected month (comparing YYYY-MM format)
  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      const entryMonth = e.reference_month.substring(0, 7);
      if (entryMonth !== selectedMonth) return false;
      if (filterType !== 'all' && e.type !== filterType) return false;
      if (filterCategory !== 'all' && e.category !== filterCategory) return false;
      if (filterPayment !== 'all' && e.payment_method !== filterPayment) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (
          !e.description.toLowerCase().includes(q) &&
          !e.document_number.toLowerCase().includes(q) &&
          !e.client?.name?.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [entries, selectedMonth, filterType, filterCategory, filterPayment, searchQuery]);

  const monthOptions = months.map((m) => ({
    value: m,
    label: formatMonthYear(m),
    icon: <Calendar className="w-3.5 h-3.5" />,
  }));

  const typeOptions = [
    { value: 'all', label: 'Todos os tipos', icon: <Layers className="w-3.5 h-3.5" /> },
    { value: 'income', label: 'Entradas', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { value: 'expense', label: 'Saídas', icon: <TrendingDown className="w-3.5 h-3.5" /> },
  ];

  const categoryGroups = [
    {
      label: 'Entradas',
      options: CASH_CATEGORY_GROUPS.income.map((cat) => ({
        value: cat,
        label: CASH_CATEGORY_LABELS[cat],
        icon: (() => { const I = CATEGORY_ICONS[cat]; return <I className="w-3.5 h-3.5" />; })(),
      })),
    },
    {
      label: 'Saídas',
      options: CASH_CATEGORY_GROUPS.expense.map((cat) => ({
        value: cat,
        label: CASH_CATEGORY_LABELS[cat],
        icon: (() => { const I = CATEGORY_ICONS[cat]; return <I className="w-3.5 h-3.5" />; })(),
      })),
    },
  ];

  const allCategoryOptions = [
    { value: 'all', label: 'Todas as categorias', icon: <Tag className="w-3.5 h-3.5" /> },
    ...categoryGroups.flatMap((g) => g.options),
  ];

  const paymentOptions = [
    { value: 'all', label: 'Todas as formas', icon: <Wallet className="w-3.5 h-3.5" /> },
    ...(Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({
      value,
      label,
      icon: (() => { const I = PAYMENT_ICONS[value as PaymentMethod]; return <I className="w-3.5 h-3.5" />; })(),
    })) as { value: string; label: string; icon: React.ReactNode }[]),
  ];

  const totals = useMemo(() => {
    const income = filteredEntries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
    const expense = filteredEntries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    return { income, expense, balance: income - expense };
  }, [filteredEntries]);

  const groupedByDate = useMemo(() => {
    const groups: Record<string, CashEntry[]> = {};
    filteredEntries.forEach((e) => {
      const date = e.entry_date;
      if (!groups[date]) groups[date] = [];
      groups[date].push(e);
    });
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
  }, [filteredEntries]);

  const handleMonthNav = (direction: 'prev' | 'next') => {
    const current = parseMonthYear(selectedMonth);
    if (direction === 'prev') current.setMonth(current.getMonth() - 1);
    else current.setMonth(current.getMonth() + 1);
    setSelectedMonth(getMonthYearKey(current));
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from('cash_entries').delete().eq('id', deleteId);
    if (error) toast('error', 'Erro ao excluir lançamento');
    else {
      toast('success', 'Lançamento excluído');
      fetchEntries();
    }
    setDeleteId(null);
  };

  const exportToExcel = () => {
    const monthDate = parseMonthYear(selectedMonth);
    const monthName = monthDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

    const rows = filteredEntries.map((e) => ({
      Data: formatDate(e.entry_date),
      Tipo: e.type === 'income' ? 'Entrada' : 'Saída',
      Categoria: CASH_CATEGORY_LABELS[e.category],
      Descrição: e.description,
      Valor: e.type === 'income' ? e.amount : -e.amount,
      'Forma de Pagamento': PAYMENT_METHOD_LABELS[e.payment_method],
      'Nº Documento': e.document_number || '-',
      Cliente: e.client?.name || '-',
      'Dedutível IR': e.is_tax_deductible ? 'Sim' : 'Não',
      Observações: e.notes || '-',
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 12 }, { wch: 8 }, { wch: 18 }, { wch: 30 }, { wch: 15 },
      { wch: 18 }, { wch: 15 }, { wch: 20 }, { wch: 12 }, { wch: 25 },
    ];

    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
      const cell = ws[XLSX.utils.encode_cell({ r: R, c: 4 })];
      if (cell && typeof cell.v === 'number') {
        cell.z = '"R$"#,##0.00_);[Red]\\("R$"#,##0.00\\)';
      }
    }
    XLSX.utils.book_append_sheet(wb, ws, 'Fluxo de Caixa');

    // Summary
    const byPayment: Record<string, { income: number; expense: number }> = {};
    filteredEntries.forEach((e) => {
      if (!byPayment[e.payment_method]) byPayment[e.payment_method] = { income: 0, expense: 0 };
      e.type === 'income'
        ? (byPayment[e.payment_method].income += e.amount)
        : (byPayment[e.payment_method].expense += e.amount);
    });

    const byCategory: Record<string, { income: number; expense: number }> = {};
    filteredEntries.forEach((e) => {
      if (!byCategory[e.category]) byCategory[e.category] = { income: 0, expense: 0 };
      e.type === 'income'
        ? (byCategory[e.category].income += e.amount)
        : (byCategory[e.category].expense += e.amount);
    });

    const summaryRows = [
      { 'Resumo do Mês': monthName, '': '' },
      { 'Resumo do Mês': '', '': '' },
      { 'Resumo do Mês': 'Total de Entradas', '': totals.income },
      { 'Resumo do Mês': 'Total de Saídas', '': totals.expense },
      { 'Resumo do Mês': 'Saldo do Mês', '': totals.balance },
      { 'Resumo do Mês': '', '': '' },
      { 'Resumo do Mês': 'Resumo por Forma de Pagamento', '': '' },
      ...Object.entries(byPayment).map(([pm, vals]) => ({
        'Resumo do Mês': `  ${PAYMENT_METHOD_LABELS[pm as PaymentMethod]}`,
        '': vals.income - vals.expense,
      })),
      { 'Resumo do Mês': '', '': '' },
      { 'Resumo do Mês': 'Resumo por Categoria', '': '' },
      ...Object.entries(byCategory)
        .sort(([, a], [, b]) => b.income + b.expense - a.income - a.expense)
        .flatMap(([cat, vals]) => [
          ...(vals.income > 0
            ? [{ 'Resumo do Mês': `  ${CASH_CATEGORY_LABELS[cat as CashCategory]} (Entrada)`, '': vals.income }]
            : []),
          ...(vals.expense > 0
            ? [{ 'Resumo do Mês': `  ${CASH_CATEGORY_LABELS[cat as CashCategory]} (Saída)`, '': -vals.expense }]
            : []),
        ]),
    ];

    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 35 }, { wch: 18 }];
    for (let R = 1; R <= summaryRows.length; ++R) {
      const cell = wsSummary[XLSX.utils.encode_cell({ r: R, c: 1 })];
      if (cell && typeof cell.v === 'number') cell.z = '"R$"#,##0.00_);[Red]\\("R$"#,##0.00\\)';
    }
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo');

    // Monthly comparison
    const monthlyData = months.map((m) => {
      const me = entries.filter((e) => e.reference_month.substring(0, 7) === m);
      const income = me.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
      const expense = me.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
      return { Mês: formatMonthYear(m), Entradas: income, Saídas: expense, Saldo: income - expense };
    });

    const wsMonthly = XLSX.utils.json_to_sheet(monthlyData);
    wsMonthly['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    for (let R = 2; R <= monthlyData.length + 1; ++R) {
      ['B', 'C', 'D'].forEach((col) => {
        const cell = wsMonthly[`${col}${R}`];
        if (cell && typeof cell.v === 'number') cell.z = '"R$"#,##0.00_);[Red]\\("R$"#,##0.00\\)';
      });
    }
    XLSX.utils.book_append_sheet(wb, wsMonthly, 'Comparativo Mensal');

    XLSX.writeFile(wb, `fluxo-caixa-${selectedMonth}.xlsx`);
    toast('success', 'Planilha exportada com sucesso');
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('all');
    setFilterCategory('all');
    setFilterPayment('all');
  };

  const hasActiveFilters = searchQuery || filterType !== 'all' || filterCategory !== 'all' || filterPayment !== 'all';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Fluxo de Caixa</h1>
          <p className="text-xs text-zinc-500 mt-0.5">Controle de entradas e saídas para contabilidade</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportToExcel} className="btn-ghost flex items-center gap-2">
            <Download className="w-4 h-4" />
            Exportar Excel
          </button>
          <button onClick={() => { setEditingEntry(null); setShowForm(true); }} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Novo Lançamento
          </button>
        </div>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-center gap-4 bg-zinc-900/50 border border-zinc-800/60 rounded-xl py-2">
        <button onClick={() => handleMonthNav('prev')} className="btn-icon">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <SelectDropdown
          value={selectedMonth}
          options={monthOptions}
          onChange={(v) => setSelectedMonth(v)}
          leftIcon={<Calendar className="w-3.5 h-3.5" />}
          className="min-w-[180px]"
        />
        <button onClick={() => handleMonthNav('next')} className="btn-icon">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-emerald-950/30 border border-emerald-800/30 rounded-xl p-4 group hover:border-emerald-700/50 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-950/50 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-emerald-400/70">Total Entradas</p>
              <p className="text-lg font-bold text-emerald-400">{formatCurrencyStrict(totals.income)}</p>
            </div>
          </div>
        </div>

        <div className="bg-red-950/30 border border-red-800/30 rounded-xl p-4 group hover:border-red-700/50 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-950/50 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingDown className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-xs text-red-400/70">Total Saídas</p>
              <p className="text-lg font-bold text-red-400">{formatCurrencyStrict(totals.expense)}</p>
            </div>
          </div>
        </div>

        <div className={`border rounded-xl p-4 group transition-colors ${
          totals.balance >= 0
            ? 'bg-blue-950/30 border-blue-800/30 hover:border-blue-700/50'
            : 'bg-orange-950/30 border-orange-800/30 hover:border-orange-700/50'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform ${
              totals.balance >= 0 ? 'bg-blue-950/50' : 'bg-orange-950/50'
            }`}>
              <DollarSign className={`w-5 h-5 ${totals.balance >= 0 ? 'text-blue-400' : 'text-orange-400'}`} />
            </div>
            <div>
              <p className={`text-xs ${totals.balance >= 0 ? 'text-blue-400/70' : 'text-orange-400/70'}`}>Saldo do Mês</p>
              <p className={`text-lg font-bold ${totals.balance >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                {formatCurrencyStrict(totals.balance)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition">
            <Filter className="w-4 h-4" />
            Filtros
            {hasActiveFilters && <span className="px-1.5 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full">Ativos</span>}
          </button>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="text-xs text-zinc-500 hover:text-red-400 transition flex items-center gap-1">
              <X className="w-3 h-3" /> Limpar
            </button>
          )}
        </div>

        {showFilters && (
          <div className="space-y-3 pt-3 border-t border-zinc-800/60">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por descrição, documento ou cliente..."
                className="input-field w-full pl-10"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <SelectDropdown
                value={filterType}
                options={typeOptions}
                onChange={(v) => setFilterType(v as CashEntryType | 'all')}
                leftIcon={<Layers className="w-3.5 h-3.5" />}
                className="w-full"
              />
              <SelectDropdown
                value={filterCategory}
                options={allCategoryOptions}
                onChange={(v) => setFilterCategory(v as CashCategory | 'all')}
                leftIcon={<Tag className="w-3.5 h-3.5" />}
                className="w-full"
              />
              <SelectDropdown
                value={filterPayment}
                options={paymentOptions}
                onChange={(v) => setFilterPayment(v as PaymentMethod | 'all')}
                leftIcon={<Wallet className="w-3.5 h-3.5" />}
                className="w-full"
              />
            </div>
          </div>
        )}
      </div>

      {/* Entries List */}
      {loading ? (
        <div className="text-center py-12 text-zinc-500">Carregando...</div>
      ) : filteredEntries.length === 0 ? (
        <div className="text-center py-12 bg-zinc-900/30 border border-zinc-800/60 rounded-xl">
          <p className="text-zinc-500 mb-2">Nenhum lançamento encontrado</p>
          <p className="text-xs text-zinc-600">
            {hasActiveFilters ? 'Tente ajustar os filtros' : 'Clique em "Novo Lançamento" para começar'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([date, dateEntries]) => (
            <div key={date}>
              <h3 className="text-xs font-semibold text-zinc-500 mb-2 px-1">{formatDate(date)}</h3>
              <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl overflow-hidden divide-y divide-zinc-800/40">
                {dateEntries.map((entry) => {
                  const PaymentIcon = PAYMENT_ICONS[entry.payment_method];
                  const CategoryIcon = CATEGORY_ICONS[entry.category];
                  return (
                    <div key={entry.id} className="flex items-center justify-between p-4 hover:bg-zinc-800/30 transition group">
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          entry.type === 'income' ? 'bg-emerald-950/50 text-emerald-400' : 'bg-red-950/50 text-red-400'
                        }`}>
                          {entry.type === 'income' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-white truncate">{entry.description}</p>
                          <div className="flex items-center gap-2 mt-1 text-xs text-zinc-500 flex-wrap">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${
                              entry.type === 'income' ? 'bg-emerald-950/50 text-emerald-400' : 'bg-red-950/50 text-red-400'
                            }`}>
                              <CategoryIcon className="w-3 h-3" />
                              {CASH_CATEGORY_LABELS[entry.category]}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-800/50 text-zinc-400">
                              <PaymentIcon className="w-3 h-3" />
                              {PAYMENT_METHOD_LABELS[entry.payment_method]}
                            </span>
                            {entry.document_number && (
                              <span className="text-zinc-500 flex items-center gap-1">
                                <FileText className="w-3 h-3" />{entry.document_number}
                              </span>
                            )}
                          </div>
                          {entry.client && (
                            <p className="text-[11px] text-zinc-600 mt-0.5 flex items-center gap-1">
                              <Users className="w-3 h-3" />{entry.client.name}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {entry.is_tax_deductible && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-blue-950/30 text-blue-400 border border-blue-800/30">
                            Dedutível IR
                          </span>
                        )}
                        <p className={`text-base font-mono font-semibold shrink-0 ${
                          entry.type === 'income' ? 'text-emerald-400' : 'text-red-400'
                        }`}>
                          {entry.type === 'income' ? '+' : '-'}{formatCurrencyStrict(entry.amount)}
                        </p>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditingEntry(entry); setShowForm(true); }} className="btn-icon-sm">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setDeleteId(entry.id)} className="btn-icon-sm text-zinc-500 hover:text-red-400">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <CashEntryFormModal
          entry={editingEntry}
          onClose={() => { setShowForm(false); setEditingEntry(null); }}
          onSaved={() => { setShowForm(false); setEditingEntry(null); fetchEntries(); }}
        />
      )}

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir lançamento?"
        description="Esta ação não pode ser desfeita. O lançamento será permanentemente removido."
        variant="delete"
        confirmLabel="Excluir"
      />
    </div>
  );
}
