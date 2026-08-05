import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import {
  Plus, Trash2, Eye, Download, ChevronDown, ChevronRight, Save,
  ArrowLeft, Search, X, Users, ShieldCheck, FileText, Package,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Quote, QuoteItem, Client } from '../../lib/types';
import {
  calcSubtotal, calcTotal, calcItemTotal, formatCurrencyStrict,
  generateQuoteNumber, todayISO, QUOTE_STATUS_LABELS, QUOTE_STATUS_COLORS,
} from '../../lib/types';
import { generatePdf } from '../../generatePdf';
import { generateQRDataURL } from '../../lib/qr';
import { useToastStore } from '../../hooks/useToast';
import { Spinner } from '../../components/UI/Loading';
import { ConfirmModal } from '../../components/UI/ConfirmModal';
import { SelectDropdown } from '../../components/UI/SelectDropdown';
import { CurrencyInput } from '../../components/UI/CurrencyInput';
import { ValidationPanel } from '../../components/Validation/ValidationPanel';

interface FormData {
  number: string;
  client_id: string;
  date: string;
  validity_days: number;
  freight: number;
  observations: string;
  status: Quote['status'];
  items: QuoteItem[];
}

type PdfQuoteData = {
  number: string; cliente: string; cliente_phone: string; cliente_cnpj: string;
  date: string; validity_days: number; freight: number; observations: string;
  status: string; items: QuoteItem[]; qr_url?: string; quote_id?: string;
};

const emptySubItem = (): QuoteItem => ({
  id: crypto.randomUUID(), quote_id: '', parent_item_id: null,
  description: '', quantity: 1, unit_price: 0, sort_order: 0,
  created_at: '', subItems: [],
});
const emptyItem = (): QuoteItem => ({ ...emptySubItem(), subItems: [] });

export function QuoteEditorPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToastStore((s) => s.addToast);

  const [form, setForm] = useState<FormData>({
    number: generateQuoteNumber(),
    client_id: '',
    date: todayISO(),
    validity_days: 15,
    freight: 0,
    observations: '',
    status: 'draft',
    items: [emptyItem()],
  });

  const [clients, setClients] = useState<Client[]>([]);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState('');
  const [showClientDrop, setShowClientDrop] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [clientDropPos, setClientDropPos] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 0 });
  const clientRef = useRef<HTMLDivElement>(null);
  const clientDropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.from('clients').select('*').order('name').then(({ data }) => setClients((data as Client[]) ?? []));
  }, []);

  useEffect(() => {
    if (isNew) { setExpandedItems(new Set([form.items[0].id])); return; }
    async function load() {
      const { data: quote } = await supabase.from('quotes').select('*').eq('id', id).maybeSingle();
      if (!quote) { toast('error', 'Orçamento não encontrado'); navigate('/orcamentos'); return; }
      const q = quote as Quote;
      const { data: allItems } = await supabase.from('quote_items').select('*').eq('quote_id', id).order('sort_order');
      const raw = (allItems as QuoteItem[]) ?? [];
      const parents = raw.filter((i) => !i.parent_item_id);
      const built = parents.map((p) => ({ ...p, subItems: raw.filter((i) => i.parent_item_id === p.id).map((s) => ({ ...s, subItems: [] })) }));
      setForm({
        number: q.number, client_id: q.client_id ?? '', date: q.date,
        validity_days: q.validity_days, freight: Number(q.freight),
        observations: q.observations, status: q.status,
        items: built.length ? built : [emptyItem()],
      });
      setExpandedItems(new Set(built.length ? [built[0].id] : []));
      setQrUrl(await generateQRDataURL(q.id));
      setLoading(false);
    }
    load();
  }, [id]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (clientRef.current?.contains(target) || clientDropRef.current?.contains(target)) return;
      setShowClientDrop(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selectedClient = clients.find((c) => c.id === form.client_id);
  const filteredClients = clients.filter((c) =>
    c.name.toLowerCase().includes(clientSearch.toLowerCase()) || c.cpf_cnpj.includes(clientSearch)
  );

  const updateField = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  }, []);
  const updateItem = useCallback((itemId: string, field: keyof QuoteItem, value: string | number) => {
    setForm((f) => ({ ...f, items: f.items.map((it) => (it.id === itemId ? { ...it, [field]: value } : it)) }));
  }, []);
  const updateSubItem = useCallback((parentId: string, subId: string, field: keyof QuoteItem, value: string | number) => {
    setForm((f) => ({
      ...f,
      items: f.items.map((it) => it.id === parentId
        ? { ...it, subItems: it.subItems!.map((s) => (s.id === subId ? { ...s, [field]: value } : s)) }
        : it),
    }));
  }, []);

  const addItem = useCallback(() => {
    const n = emptyItem();
    setForm((f) => ({ ...f, items: [...f.items, n] }));
    setExpandedItems((s) => new Set(s).add(n.id));
  }, []);
  const removeItem = useCallback((itemId: string) => {
    setForm((f) => ({ ...f, items: f.items.length > 1 ? f.items.filter((it) => it.id !== itemId) : f.items }));
    setExpandedItems((s) => { const n = new Set(s); n.delete(itemId); return n; });
  }, []);
  const addSubItem = useCallback((parentId: string) => {
    setForm((f) => ({
      ...f,
      items: f.items.map((it) => it.id === parentId ? { ...it, subItems: [...(it.subItems ?? []), emptySubItem()] } : it),
    }));
  }, []);
  const removeSubItem = useCallback((parentId: string, subId: string) => {
    setForm((f) => ({
      ...f,
      items: f.items.map((it) => it.id === parentId ? { ...it, subItems: (it.subItems ?? []).filter((s) => s.id !== subId) } : it),
    }));
  }, []);
  const toggleExpand = useCallback((itemId: string) => {
    setExpandedItems((s) => { const n = new Set(s); if (n.has(itemId)) n.delete(itemId); else n.add(itemId); return n; });
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      let quoteId = id;
      if (isNew) {
        const { data, error } = await supabase.from('quotes').insert({
          number: form.number, client_id: form.client_id || null, date: form.date,
          validity_days: form.validity_days, freight: form.freight,
          observations: form.observations, status: form.status,
        }).select().single();
        if (error) throw error;
        quoteId = (data as Quote).id;
        toast('success', 'Orçamento salvo');
      } else {
        const { error } = await supabase.from('quotes').update({
          number: form.number, client_id: form.client_id || null, date: form.date,
          validity_days: form.validity_days, freight: form.freight,
          observations: form.observations, status: form.status,
        }).eq('id', id);
        if (error) throw error;
        await supabase.from('quote_items').delete().eq('quote_id', id);
        toast('success', 'Orçamento atualizado');
      }
      for (let i = 0; i < form.items.length; i++) {
        const item = form.items[i];
        const { data: newItem } = await supabase.from('quote_items').insert({
          quote_id: quoteId, description: item.description, quantity: item.quantity,
          unit_price: item.unit_price, sort_order: i,
        }).select().single();
        if (newItem && item.subItems?.length) {
          for (let j = 0; j < item.subItems.length; j++) {
            const sub = item.subItems[j];
            await supabase.from('quote_items').insert({
              quote_id: quoteId, parent_item_id: (newItem as QuoteItem).id,
              description: sub.description, quantity: sub.quantity,
              unit_price: sub.unit_price, sort_order: j,
            });
          }
        }
      }
      if (isNew && quoteId) {
        navigate(`/orcamentos/${quoteId}`, { replace: true });
        setQrUrl(await generateQRDataURL(quoteId));
      }
    } catch { toast('error', 'Erro ao salvar orçamento'); }
    finally { setSaving(false); }
  }, [form, id, isNew, navigate, toast]);

  const buildPdfData = useCallback((): PdfQuoteData => ({
    ...form,
    cliente: selectedClient?.name ?? '',
    cliente_phone: selectedClient?.phone ?? '',
    cliente_cnpj: selectedClient?.cpf_cnpj ?? '',
    qr_url: qrUrl ?? undefined,
    quote_id: id,
  }), [form, selectedClient, qrUrl, id]);

  const handlePreview = useCallback(() => {
    const storedLogo = localStorage.getItem('avt_logo') || undefined;
    const doc = generatePdf(buildPdfData(), storedLogo);
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(url);
    setShowPreview(true);
  }, [buildPdfData, previewUrl]);

  const handleDownload = useCallback(() => {
    const storedLogo = localStorage.getItem('avt_logo') || undefined;
    generatePdf(buildPdfData(), storedLogo).save(`orcamento_${form.number}.pdf`);
  }, [buildPdfData, form.number]);

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  const subtotal = calcSubtotal(form.items);
  const total = calcTotal(form.items, form.freight);

  const statusOptions = Object.entries(QUOTE_STATUS_LABELS).map(([k, v]) => ({
    value: k, label: v,
  }));

  return (
    <div className="space-y-6 pb-24">

      {/* ============== FLOATING HEADER ============== */}
      <div className="sticky top-12 lg:top-0 z-40 -mx-4 lg:-mx-8">
        <div className="bg-black/70 backdrop-blur-2xl border-b border-zinc-900">
          <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-3">
            <div className="flex items-center justify-between gap-3">

              {/* LEFT: back + title */}
              <div className="flex items-center gap-3 min-w-0">
                <button onClick={() => navigate('/orcamentos')} className="btn-icon-ghost" title="Voltar">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-sm sm:text-base font-semibold text-white tracking-tight truncate">
                      {isNew ? 'Novo Orçamento' : form.number}
                    </h1>
                    <span className={`badge ${QUOTE_STATUS_COLORS[form.status]}`}>
                      {QUOTE_STATUS_LABELS[form.status]}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 hidden sm:block">
                    {isNew ? 'Criando novo orçamento' : `Última edição · ${form.date}`}
                  </p>
                </div>
              </div>

              {/* RIGHT: actions */}
              <div className="flex items-center gap-1 shrink-0">
                <div className="hidden md:flex items-center gap-1 mr-2 pr-2 border-r border-zinc-800">
                  <div className="text-right">
                    <p className="text-[10px] text-zinc-500 uppercase tracking-wider leading-none">Total</p>
                    <p className="text-sm font-semibold font-mono text-white leading-tight">
                      {formatCurrencyStrict(total)}
                    </p>
                  </div>
                </div>

                <button onClick={handlePreview} className="btn-ghost">
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Preview</span>
                </button>

                <button onClick={handleDownload} className="btn-ghost">
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">PDF</span>
                </button>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="btn-accent"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============== MAIN GRID ============== */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5 min-w-0">

          {/* INFO SECTION */}
          <section className="card p-5 animate-slide-up">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-4 h-4 text-red-400" />
              <h2 className="section-title">Informações do Orçamento</h2>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="col-span-2 lg:col-span-1">
                <label className="field-label">Número</label>
                <input
                  className="input-field font-mono"
                  value={form.number}
                  onChange={(e) => updateField('number', e.target.value)}
                />
              </div>

              <div className="col-span-2 lg:col-span-2 relative" ref={clientRef}>
                <label className="field-label">Cliente</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500 pointer-events-none" />
                  <input
                    className="input-field pl-9"
                    placeholder="Buscar cliente por nome ou CPF/CNPJ..."
                    value={selectedClient ? selectedClient.name : clientSearch}
                    onChange={(e) => {
                      setClientSearch(e.target.value);
                      updateField('client_id', '');
                      setShowClientDrop(true);
                      if (clientRef.current) {
                        const r = clientRef.current.getBoundingClientRect();
                        setClientDropPos({ top: r.bottom + 4, left: r.left, width: r.width });
                      }
                    }}
                    onFocus={() => {
                      setShowClientDrop(true);
                      if (clientRef.current) {
                        const r = clientRef.current.getBoundingClientRect();
                        setClientDropPos({ top: r.bottom + 4, left: r.left, width: r.width });
                      }
                    }}
                  />
                  {selectedClient && (
                    <button
                      onClick={() => { updateField('client_id', ''); setClientSearch(''); }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {showClientDrop && !selectedClient && filteredClients.length > 0 && createPortal(
                  <div
                    ref={clientDropRef}
                    style={{ position: 'fixed', top: clientDropPos.top, left: clientDropPos.left, width: clientDropPos.width, zIndex: 9999 }}
                    className="bg-zinc-950/98 border border-zinc-800 rounded-xl shadow-2xl max-h-64 overflow-auto backdrop-blur-xl animate-fade-in py-1"
                  >
                    {filteredClients.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => { updateField('client_id', c.id); setClientSearch(''); setShowClientDrop(false); }}
                        className="w-full text-left px-3 py-2.5 text-sm text-zinc-200 hover:bg-zinc-900 transition-colors flex items-center gap-2.5"
                      >
                        <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                          <Users className="w-3.5 h-3.5 text-zinc-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">{c.name}</p>
                          {c.cpf_cnpj && <p className="text-[10px] text-zinc-500 font-mono">{c.cpf_cnpj}</p>}
                        </div>
                      </button>
                    ))}
                  </div>,
                  document.body
                )}
              </div>

              <div>
                <label className="field-label">Data</label>
                <input
                  type="date"
                  className="input-field"
                  value={form.date}
                  onChange={(e) => updateField('date', e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Validade (dias)</label>
                <input
                  type="number"
                  className="input-field"
                  value={form.validity_days}
                  onChange={(e) => updateField('validity_days', Number(e.target.value))}
                  min={1}
                />
              </div>

              <div className="col-span-2 lg:col-span-1">
                <label className="field-label">Status</label>
                <SelectDropdown
                  className="w-full"
                  value={form.status}
                  options={statusOptions}
                  onChange={(v) => updateField('status', v as Quote['status'])}
                  placeholder="Status"
                />
              </div>
            </div>
          </section>

          {/* ITEMS SECTION */}
          <section className="card p-5 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-red-400" />
                <h2 className="section-title">Itens do Orçamento</h2>
                <span className="badge badge-neutral ml-1">{form.items.length}</span>
              </div>
              <button onClick={addItem} className="btn-secondary">
                <Plus className="w-3.5 h-3.5" />
                Adicionar item
              </button>
            </div>

            <div className="space-y-2.5">
              {form.items.map((item, index) => {
                const expanded = expandedItems.has(item.id);
                const iTotal = calcItemTotal(item);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-zinc-800/70 bg-zinc-950/40 overflow-hidden transition-all hover:border-zinc-700/60"
                  >
                    {/* MAIN ROW */}
                    <div className="p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <button
                          onClick={() => toggleExpand(item.id)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-500 hover:text-white transition-colors rounded-md hover:bg-zinc-900"
                        >
                          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        </button>
                        <span className="text-[10px] font-mono text-zinc-600 w-6">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <input
                          className="input-field flex-1"
                          placeholder="Descrição do item"
                          value={item.description}
                          onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        />
                        <button
                          onClick={() => setConfirmDelete(item.id)}
                          className="btn-icon-danger"
                          title="Remover item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pl-8">
                        <div>
                          <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">Qtd.</label>
                          <input
                            type="number"
                            className="input-field text-center font-mono"
                            value={item.quantity || ''}
                            onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))}
                            min={1}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">Unitário</label>
                          <CurrencyInput
                            value={item.unit_price}
                            onChange={(v) => updateItem(item.id, 'unit_price', v)}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">Total</label>
                          <div className="h-[38px] rounded-lg border border-zinc-800/60 bg-zinc-900/30 px-3 flex items-center justify-end">
                            <span className="text-sm font-mono font-semibold text-white">
                              {iTotal === 0 ? <span className="text-zinc-500 font-normal">Incluso</span> : formatCurrencyStrict(iTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* SUB ITEMS */}
                    {expanded && (
                      <div className="border-t border-zinc-800/70 bg-black/30 px-3 py-3">
                        <div className="flex items-center justify-between mb-2 pl-8">
                          <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">
                            Componentes
                          </span>
                          <button
                            onClick={() => addSubItem(item.id)}
                            className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            Adicionar
                          </button>
                        </div>

                        {item.subItems?.map((sub) => (
                          <div key={sub.id} className="grid grid-cols-[1fr_70px_130px_130px_28px] gap-1.5 items-center mb-1.5 pl-8">
                            <input
                              className="input-field text-xs"
                              placeholder="Componente"
                              value={sub.description}
                              onChange={(e) => updateSubItem(item.id, sub.id, 'description', e.target.value)}
                            />
                            <input
                              type="number"
                              className="input-field text-xs text-center font-mono"
                              value={sub.quantity || ''}
                              onChange={(e) => updateSubItem(item.id, sub.id, 'quantity', Number(e.target.value))}
                              min={1}
                            />
                            <CurrencyInput
                              value={sub.unit_price}
                              onChange={(v) => updateSubItem(item.id, sub.id, 'unit_price', v)}
                            />
                            <div className="text-xs text-right font-mono text-zinc-400">
                              {sub.unit_price === 0 ? <span className="text-zinc-600">Incluso</span> : formatCurrencyStrict(sub.quantity * sub.unit_price)}
                            </div>
                            <button
                              onClick={() => removeSubItem(item.id, sub.id)}
                              className="btn-icon-danger"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}

                        {(!item.subItems || item.subItems.length === 0) && (
                          <p className="text-[11px] text-zinc-600 text-center py-2 pl-8">
                            Nenhum componente adicionado
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* FREIGHT + OBSERVATIONS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="card p-5 animate-slide-up">
              <h2 className="section-title mb-3">Frete</h2>
              <CurrencyInput
                value={form.freight}
                onChange={(v) => updateField('freight', v)}
              />
              <p className="text-[11px] text-zinc-500 mt-2">Valor adicional aplicado ao total</p>
            </section>

            <section className="card p-5 animate-slide-up">
              <h2 className="section-title mb-3">Observações</h2>
              <textarea
                className="input-field h-24 resize-none"
                placeholder="Notas, condições especiais, prazo de entrega..."
                value={form.observations}
                onChange={(e) => updateField('observations', e.target.value)}
              />
            </section>
          </div>
        </div>

        {/* ============== RIGHT SIDEBAR ============== */}
        <aside className="space-y-5 xl:sticky xl:top-[88px] xl:self-start">
          {/* SUMMARY */}
          <section className="card p-5 animate-slide-up">
            <h2 className="section-title mb-4">Resumo Financeiro</h2>
            <div className="space-y-2.5">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Subtotal</span>
                <span className="text-zinc-200 font-mono tabular-nums">{formatCurrencyStrict(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Frete</span>
                <span className="text-zinc-200 font-mono tabular-nums">{formatCurrencyStrict(form.freight)}</span>
              </div>
              <div className="h-px bg-zinc-800" />
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Total</span>
                <span className="text-2xl font-bold text-white font-mono tabular-nums">
                  {formatCurrencyStrict(total)}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 pt-1">
                {form.items.length} {form.items.length === 1 ? 'item' : 'itens'} · Validade {form.validity_days} dias
              </p>
            </div>
          </section>

          {/* VALIDATION SECTION */}
          <section className="card p-5 animate-slide-up">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-red-400" />
              <h2 className="section-title">Validação</h2>
            </div>

            {qrUrl ? (
              <div className="space-y-3">
                <div className="rounded-lg bg-white p-2 w-fit mx-auto">
                  <img src={qrUrl} alt="QR de validação" className="w-24 h-24" />
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider">ID do documento</p>
                  <p className="text-[10px] font-mono text-zinc-400 break-all mt-1">{id}</p>
                </div>
                <button
                  onClick={() => setShowValidation(true)}
                  className="btn-secondary w-full"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Abrir área de validação
                </button>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto mb-2">
                  <ShieldCheck className="w-5 h-5 text-zinc-600" />
                </div>
                <p className="text-xs text-zinc-500 mb-3">
                  QR de validação disponível após salvar
                </p>
                <button
                  onClick={() => setShowValidation(true)}
                  className="btn-ghost text-xs"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Validar outro documento
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* PREVIEW MODAL */}
      {showPreview && previewUrl && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in"
          onClick={() => setShowPreview(false)}
        >
          <div
            className="bg-zinc-950 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-red-400" /> Preview do PDF
              </h3>
              <div className="flex items-center gap-2">
                <button onClick={handleDownload} className="btn-accent">
                  <Download className="w-3.5 h-3.5" />
                  Baixar PDF
                </button>
                <button onClick={() => setShowPreview(false)} className="btn-icon">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-3 bg-black/40">
              <iframe src={previewUrl} className="w-full h-[75vh] rounded-lg border border-zinc-800" title="Preview" />
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => { if (confirmDelete) removeItem(confirmDelete); setConfirmDelete(null); }}
        title="Remover item?"
        description="Este item e seus sub-itens serão removidos do orçamento."
        variant="delete"
      />

      <ValidationPanel open={showValidation} onClose={() => setShowValidation(false)} />
    </div>
  );
}
