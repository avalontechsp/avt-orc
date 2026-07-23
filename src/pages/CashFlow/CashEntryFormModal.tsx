import { useState, useEffect } from 'react';
import {
  X,
  TrendingUp,
  TrendingDown,
  Briefcase,
  Package,
  ArrowUpCircle,
  Percent,
  Landmark,
  ReceiptText,
  Calculator,
  Settings,
  Users,
  Home,
  Zap,
  ArrowDownCircle,
  Coins,
  CreditCard,
  Building2,
  Banknote,
  Receipt,
  FileText,
  User,
  Calendar,
  DollarSign,
  MessageSquare,
  Tag,
  Check,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type {
  CashEntry,
  CreateCashEntry,
  CashCategory,
  CashEntryType,
  PaymentMethod,
  Client,
} from '../../lib/types';
import {
  CASH_CATEGORY_LABELS,
  CASH_CATEGORY_GROUPS,
  PAYMENT_METHOD_LABELS,
  formatCurrencyStrict,
  getMonthYearKey,
} from '../../lib/types';
import { useToastStore } from '../../hooks/useToast';
import { ConfirmModal } from '../../components/UI/ConfirmModal';
import { SelectDropdown } from '../../components/UI/SelectDropdown';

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

const PAYMENT_ICONS: Record<PaymentMethod, React.ElementType> = {
  pix: Coins,
  card_paypal: CreditCard,
  ted: Building2,
  cash: Banknote,
  boleto: Receipt,
};

interface Props {
  entry: CashEntry | null;
  onClose: () => void;
  onSaved: () => void;
}

function normalizeReferenceMonth(value?: string | null) {
  if (!value) return getMonthYearKey(new Date());
  return value.slice(0, 7); // "YYYY-MM-01" -> "YYYY-MM"
}

export function CashEntryFormModal({ entry, onClose, onSaved }: Props) {
  const [form, setForm] = useState<CreateCashEntry>({
    type: entry?.type ?? 'income',
    category: entry?.category ?? 'services',
    description: entry?.description ?? '',
    amount: entry?.amount ?? 0,
    payment_method: entry?.payment_method ?? 'pix',
    entry_date: entry?.entry_date ?? new Date().toISOString().split('T')[0],
    reference_month: normalizeReferenceMonth(entry?.reference_month),
    document_number: entry?.document_number ?? '',
    notes: entry?.notes ?? '',
    is_tax_deductible: entry?.is_tax_deductible ?? false,
    client_id: entry?.client_id ?? null,
    service_order_id: entry?.service_order_id ?? null,
  });

  const [clients, setClients] = useState<Client[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const toast = useToastStore((s) => s.addToast);

  useEffect(() => {
    supabase
      .from('clients')
      .select('id, name')
      .order('name')
      .then(({ data }) => {
        if (data) setClients(data);
      });
  }, []);

  useEffect(() => {
    const validCategories = CASH_CATEGORY_GROUPS[form.type];
    if (!validCategories.includes(form.category)) {
      setForm((f) => ({ ...f, category: validCategories[0] }));
    }
  }, [form.type]);

  const update = <K extends keyof CreateCashEntry>(
    key: K,
    value: CreateCashEntry[K]
  ) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleAmountChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    const value = parseFloat(digits) / 100;
    setForm((f) => ({ ...f, amount: isNaN(value) ? 0 : value }));
  };

  const handleSave = async () => {
    if (!form.description.trim()) {
      toast('warning', 'Descrição é obrigatória');
      return;
    }

    if (form.amount <= 0) {
      toast('warning', 'Valor deve ser maior que zero');
      return;
    }

    if (!form.reference_month) {
      toast('warning', 'Mês de referência é obrigatório');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        reference_month: `${form.reference_month}-01`,
      };

      if (entry) {
        const { error } = await supabase
          .from('cash_entries')
          .update(payload)
          .eq('id', entry.id);

        if (error) throw error;
        toast('success', 'Lançamento atualizado');
      } else {
        const { error } = await supabase.from('cash_entries').insert(payload);

        if (error) throw error;
        toast('success', 'Lançamento criado');
      }

      onSaved();
    } catch (err) {
      console.error('Error saving entry:', err);
      toast('error', 'Erro ao salvar lançamento');
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = entry
    ? JSON.stringify(form) !==
      JSON.stringify({
        type: entry.type,
        category: entry.category,
        description: entry.description,
        amount: entry.amount,
        payment_method: entry.payment_method,
        entry_date: entry.entry_date,
        reference_month: normalizeReferenceMonth(entry.reference_month),
        document_number: entry.document_number ?? '',
        notes: entry.notes ?? '',
        is_tax_deductible: entry.is_tax_deductible,
        client_id: entry.client_id,
        service_order_id: entry.service_order_id,
      })
    : form.description !== '' || form.amount !== 0;

  const incomeCategories = CASH_CATEGORY_GROUPS.income.map((cat) => ({
    value: cat,
    label: CASH_CATEGORY_LABELS[cat],
    icon: (() => {
      const I = CATEGORY_ICONS[cat];
      return <I className="w-3.5 h-3.5" />;
    })(),
  }));

  const expenseCategories = CASH_CATEGORY_GROUPS.expense.map((cat) => ({
    value: cat,
    label: CASH_CATEGORY_LABELS[cat],
    icon: (() => {
      const I = CATEGORY_ICONS[cat];
      return <I className="w-3.5 h-3.5" />;
    })(),
  }));

  const categoryGroups =
    form.type === 'income'
      ? [{ label: 'Entradas', options: incomeCategories }]
      : [{ label: 'Saídas', options: expenseCategories }];

  const paymentOptions = (
    Object.entries(PAYMENT_METHOD_LABELS) as [PaymentMethod, string][]
  ).map(([value, label]) => ({
    value,
    label,
    icon: (() => {
      const I = PAYMENT_ICONS[value];
      return <I className="w-3.5 h-3.5" />;
    })(),
  }));

  const clientOptions = [
    {
      value: '',
      label: 'Nenhum cliente',
      icon: <User className="w-3.5 h-3.5" />,
    },
    ...clients.map((c) => ({
      value: c.id,
      label: c.name,
      icon: <User className="w-3.5 h-3.5" />,
    })),
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
        onClick={() => (hasChanges ? setConfirmClose(true) : onClose())}
      >
        <div
          className="bg-zinc-950/95 border border-zinc-800/70 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/60">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  form.type === 'income'
                    ? 'bg-emerald-950/50'
                    : 'bg-red-950/50'
                }`}
              >
                {form.type === 'income' ? (
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-red-400" />
                )}
              </div>
              <h3 className="text-sm font-semibold text-white">
                {entry ? 'Editar Lançamento' : 'Novo Lançamento'}
              </h3>
            </div>

            <button
              onClick={() => (hasChanges ? setConfirmClose(true) : onClose())}
              className="btn-icon"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto scrollbar-thin">
            <div className="flex gap-2">
              {(['income', 'expense'] as CashEntryType[]).map((t) => {
                const Icon = t === 'income' ? TrendingUp : TrendingDown;

                return (
                  <button
                    key={t}
                    onClick={() => update('type', t)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition border flex items-center justify-center gap-2 ${
                      form.type === t
                        ? t === 'income'
                          ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/50'
                          : 'bg-red-950/40 text-red-400 border-red-800/50'
                        : 'bg-zinc-900/50 text-zinc-500 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {t === 'income' ? 'Entrada' : 'Saída'}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1.5">
                Categoria
              </label>
              <SelectDropdown
                value={form.category}
                groups={categoryGroups}
                onChange={(v) => update('category', v as CashCategory)}
                leftIcon={<Tag className="w-3.5 h-3.5" />}
                className="w-full"
              />
            </div>

            <div>
              <input
                className="input-field w-full"
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Descrição do lançamento *"
              />
            </div>

            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500 pointer-events-none" />
              <input
                className="input-field pl-10 w-full font-mono text-lg font-semibold"
                value={formatCurrencyStrict(form.amount)}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="R$ 0,00"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1.5">
                Forma de Pagamento
              </label>
              <SelectDropdown
                value={form.payment_method}
                options={paymentOptions}
                onChange={(v) => update('payment_method', v as PaymentMethod)}
                leftIcon={(() => {
                  const I = PAYMENT_ICONS[form.payment_method];
                  return <I className="w-3.5 h-3.5" />;
                })()}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <label className="block text-xs text-zinc-500 mb-1.5">
                  Data do Lançamento
                </label>
                <input
                  type="date"
                  className="input-field w-full pl-10"
                  value={form.entry_date}
                  onChange={(e) => update('entry_date', e.target.value)}
                />
                <Calendar className="absolute left-3 top-[34px] -translate-y-1/2 w-4 h-4 text-red-500 pointer-events-none" />
              </div>

              <div className="relative">
                <label className="block text-xs text-zinc-500 mb-1.5">
                  Mês de Referência
                </label>
                <input
                  type="month"
                  className="input-field w-full pl-10"
                  value={form.reference_month}
                  onChange={(e) => update('reference_month', e.target.value)}
                />
                <Calendar className="absolute left-3 top-[34px] -translate-y-1/2 w-4 h-4 text-red-500 pointer-events-none" />
              </div>
            </div>

            <div className="relative">
              <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500 pointer-events-none" />
              <input
                className="input-field pl-10 w-full"
                value={form.document_number}
                onChange={(e) => update('document_number', e.target.value)}
                placeholder="Número do documento (NF, Recibo, etc.)"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1.5">
                Cliente
              </label>
              <SelectDropdown
                value={form.client_id ?? ''}
                options={clientOptions}
                onChange={(v) => update('client_id', v || null)}
                leftIcon={<User className="w-3.5 h-3.5" />}
                className="w-full"
              />
            </div>

            {form.type === 'expense' && (
              <label className="flex items-center gap-3 cursor-pointer group">
                <div
                  className={`w-5 h-5 rounded flex items-center justify-center border transition ${
                    form.is_tax_deductible
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-zinc-900 border-zinc-700 group-hover:border-zinc-600'
                  }`}
                >
                  {form.is_tax_deductible && <Check className="w-3 h-3" />}
                </div>
                <input
                  type="checkbox"
                  checked={form.is_tax_deductible}
                  onChange={(e) =>
                    update('is_tax_deductible', e.target.checked)
                  }
                  className="sr-only"
                />
                <span className="text-xs text-zinc-400">
                  Dedutível para imposto de renda
                </span>
              </label>
            )}

            <div className="relative">
              <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-zinc-600 pointer-events-none" />
              <textarea
                className="input-field-rect h-16 resize-none w-full pl-10"
                value={form.notes}
                onChange={(e) => update('notes', e.target.value)}
                placeholder="Observações adicionais..."
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-zinc-800/60 bg-zinc-950/50">
            <button
              onClick={() => (hasChanges ? setConfirmClose(true) : onClose())}
              className="btn-ghost"
            >
              Cancelar
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary flex items-center gap-2"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-red-400" />
                  {entry ? 'Salvar' : 'Criar'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        onConfirm={() => {
          setConfirmClose(false);
          onClose();
        }}
        title="Descartar alterações?"
        description="Você tem alterações não salvas. Deseja realmente sair?"
        variant="delete"
        confirmLabel="Descartar"
      />
    </>
  );
}

function Plus({ className }: { className?: string }) {
  return <span className={className}>+</span>;
}