import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { Plus, Trash2, Eye, Download, ChevronDown, ChevronRight, Save, ArrowLeft, Search, X, Users, Shield } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Quote, QuoteItem, Client } from '../../lib/types';
import { calcSubtotal, calcTotal, calcItemTotal, formatCurrency, formatCurrencyStrict, generateQuoteNumber, todayISO, QUOTE_STATUS_LABELS, QUOTE_STATUS_COLORS } from '../../lib/types';
import { generatePdf } from '../../generatePdf';
import { generateQRDataURL } from '../../lib/qr';
import { useToastStore } from '../../hooks/useToast';
import { Spinner } from '../../components/UI/Loading';
import { ConfirmModal } from '../../components/UI/ConfirmModal';
import { SelectDropdown } from '../../components/UI/SelectDropdown';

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

type PdfQuoteData = { number: string; cliente: string; cliente_phone: string; cliente_cnpj: string; date: string; validity_days: number; freight: number; observations: string; status: string; items: QuoteItem[]; qr_url?: string; quote_id?: string };

const emptySubItem = (): QuoteItem => ({
  id: crypto.randomUUID(), quote_id: '', parent_item_id: null, description: '', quantity: 1, unit_price: 0, sort_order: 0, created_at: '', subItems: [],
});
const emptyItem = (): QuoteItem => ({ ...emptySubItem(), subItems: [] });

export function QuoteEditorPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToastStore((s) => s.addToast);

  const [form, setForm] = useState<FormData>({
    number: generateQuoteNumber(), client_id: '', date: todayISO(), validity_days: 15, freight: 0, observations: '', status: 'draft', items: [emptyItem()],
  });

  const [clients, setClients] = useState<Client[]>([]);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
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
      setForm({ number: q.number, client_id: q.client_id ?? '', date: q.date, validity_days: q.validity_days, freight: Number(q.freight), observations: q.observations, status: q.status, items: built.length ? built : [emptyItem()] });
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
  const filteredClients = clients.filter((c) => c.name.toLowerCase().includes(clientSearch.toLowerCase()) || c.cpf_cnpj.includes(clientSearch));

  const updateField = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => { setForm((f) => ({ ...f, [key]: value })); }, []);
  const updateItem = useCallback((itemId: string, field: keyof QuoteItem, value: string | number) => { setForm((f) => ({ ...f, items: f.items.map((it) => (it.id === itemId ? { ...it, [field]: value } : it)) })); }, []);
  const updateSubItem = useCallback((parentId: string, subId: string, field: keyof QuoteItem, value: string | number) => { setForm((f) => ({ ...f, items: f.items.map((it) => it.id === parentId ? { ...it, subItems: it.subItems!.map((s) => (s.id === subId ? { ...s, [field]: value } : s)) } : it) })); }, []);

  const addItem = useCallback(() => { const n = emptyItem(); setForm((f) => ({ ...f, items: [...f.items, n] })); setExpandedItems((s) => new Set(s).add(n.id)); }, []);
  const removeItem = useCallback((itemId: string) => { setForm((f) => ({ ...f, items: f.items.length > 1 ? f.items.filter((it) => it.id !== itemId) : f.items })); setExpandedItems((s) => { const n = new Set(s); n.delete(itemId); return n; }); }, []);
  const addSubItem = useCallback((parentId: string) => { setForm((f) => ({ ...f, items: f.items.map((it) => it.id === parentId ? { ...it, subItems: [...(it.subItems ?? []), emptySubItem()] } : it) })); }, []);
  const removeSubItem = useCallback((parentId: string, subId: string) => { setForm((f) => ({ ...f, items: f.items.map((it) => it.id === parentId ? { ...it, subItems: (it.subItems ?? []).filter((s) => s.id !== subId) } : it) })); }, []);
  const toggleExpand = useCallback((itemId: string) => { setExpandedItems((s) => { const n = new Set(s); if (n.has(itemId)) n.delete(itemId); else n.add(itemId); return n; }); }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      let quoteId = id;
      if (isNew) {
        const { data, error } = await supabase.from('quotes').insert({ number: form.number, client_id: form.client_id || null, date: form.date, validity_days: form.validity_days, freight: form.freight, observations: form.observations, status: form.status }).select().single();
        if (error) throw error;
        quoteId = (data as Quote).id;
        toast('success', 'Orçamento salvo');
      } else {
        const { error } = await supabase.from('quotes').update({ number: form.number, client_id: form.client_id || null, date: form.date, validity_days: form.validity_days, freight: form.freight, observations: form.observations, status: form.status }).eq('id', id);
        if (error) throw error;
        await supabase.from('quote_items').delete().eq('quote_id', id);
        toast('success', 'Orçamento atualizado');
      }
      for (let i = 0; i < form.items.length; i++) {
        const item = form.items[i];
        const { data: newItem } = await supabase.from('quote_items').insert({ quote_id: quoteId, description: item.description, quantity: item.quantity, unit_price: item.unit_price, sort_order: i }).select().single();
        if (newItem && item.subItems?.length) {
          for (let j = 0; j < item.subItems.length; j++) {
            const sub = item.subItems[j];
            await supabase.from('quote_items').insert({ quote_id: quoteId, parent_item_id: (newItem as QuoteItem).id, description: sub.description, quantity: sub.quantity, unit_price: sub.unit_price, sort_order: j });
          }
        }
      }
      if (isNew && quoteId) { navigate(`/orcamentos/${quoteId}`, { replace: true }); setQrUrl(await generateQRDataURL(quoteId)); }
    } catch { toast('error', 'Erro ao salvar orçamento'); } finally { setSaving(false); }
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

  const statusOptions = Object.entries(QUOTE_STATUS_LABELS).map(([k, v]) => ({ value: k, label: v, icon: <Shield className="w-3.5 h-3.5" /> }));

  return (
    <div className="space-y-5 pb-20">
      {/* Sticky header */}
<div
  className="
    sticky top-12 lg:top-0 z-40
    -mx-4 lg:-mx-6 px-4 lg:px-6 py-3

    bg-gradient-to-b from-black/60 via-black/40 to-black/30
    backdrop-blur-2xl

    border-b border-white/5
    shadow-[0_1px_0_rgba(255,255,255,0.04)]
  "
>
  <div className="flex items-center justify-between gap-2">

    {/* LEFT SIDE */}
    <div className="flex items-center gap-2 min-w-0">

      <button
        onClick={() => navigate('/orcamentos')}
        className="btn-icon shrink-0"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>

      <div className="min-w-0">
        <div className="flex items-center gap-2">

          <h1 className="text-sm font-semibold text-white/90 tracking-tight truncate">
            {isNew ? 'Novo Orçamento' : form.number}
          </h1>

          <span
            className={`
              text-[10px] px-2 py-0.5 rounded-full
              border backdrop-blur-md
              ${QUOTE_STATUS_COLORS[form.status]}
            `}
          >
            {QUOTE_STATUS_LABELS[form.status]}
          </span>

        </div>
      </div>
    </div>

    {/* RIGHT SIDE ACTIONS */}
    <div className="flex items-center gap-1.5 shrink-0">

      <button
        onClick={handlePreview}
        className="
          btn-ghost flex items-center gap-1
          text-[11px] py-1.5 px-2.5
        "
      >
        <Eye className="w-3 h-3" />
        <span className="hidden sm:inline">Preview</span>
      </button>

      <button
        onClick={handleDownload}
        className="
          btn-ghost flex items-center gap-1
          text-[11px] py-1.5 px-2.5
        "
      >
        <Download className="w-3 h-3" />
        <span className="hidden sm:inline">PDF</span>
      </button>

      <button
        onClick={handleSave}
        disabled={saving}
        className="
          btn-primary flex items-center gap-1
          text-[11px] py-1.5 px-2.5
        "
      >
        <Save className="w-3 h-3" />
        {saving ? '...' : 'Salvar'}
      </button>

    </div>

  </div>
</div>

      {/* QR Code */}
      {qrUrl && (
        <div className="card p-3 flex items-center gap-3 animate-slide-up">
          <img src={qrUrl} alt="QR Code" className="w-12 h-12 rounded-lg border border-slate-700/30" />
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium flex items-center gap-1"><Shield className="w-3 h-3" /> Validação</p>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">{id}</p>
          </div>
        </div>
      )}

      {/* Info */}
      <section className="card p-4 animate-slide-up">
        <h2 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-3">Informações</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div>
            <label className="text-[11px] block text-white font-bold mb-1">Nº Orçamento</label>
            <input className="input-field font-mono text-xs" value={form.number} onChange={(e) => updateField('number', e.target.value)} />
          </div>
          <div ref={clientRef}>
            <label className="text-[11px] block text-white font-bold mb-1">Cliente</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                className="input-field pl-9 text-xs"
                placeholder="Buscar cliente..."
                value={selectedClient ? selectedClient.name : clientSearch}
                onChange={(e) => { setClientSearch(e.target.value); updateField('client_id', ''); setShowClientDrop(true); if (clientRef.current) { const r = clientRef.current.getBoundingClientRect(); setClientDropPos({ top: r.bottom + 4, left: r.left, width: r.width }); } }}
                onFocus={() => { setShowClientDrop(true); if (clientRef.current) { const r = clientRef.current.getBoundingClientRect(); setClientDropPos({ top: r.bottom + 4, left: r.left, width: r.width }); } }}
              />
            </div>
            {showClientDrop && !selectedClient && filteredClients.length > 0 && createPortal(
              <div
                ref={clientDropRef}
                style={{ position: 'fixed', top: clientDropPos.top, left: clientDropPos.left, width: clientDropPos.width, zIndex: 9999 }}
                className="bg-zinc-950/95 border border-zinc-800/70 rounded-2xl shadow-2xl max-h-48 overflow-auto backdrop-blur-xl animate-fade-in"
              >
                {filteredClients.map((c) => (
                  <button key={c.id} onClick={() => { updateField('client_id', c.id); setClientSearch(''); setShowClientDrop(false); }} className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900/60 transition-colors flex items-center gap-2">
                    <Users className="w-3 h-3 text-zinc-500" />
                    <span className="font-medium">{c.name}</span>
                    {c.cpf_cnpj && <span className="text-zinc-500 ml-auto font-mono">{c.cpf_cnpj}</span>}
                  </button>
                ))}
              </div>,
              document.body
            )}
          </div>
          <div>
            <label className="text-[11px] block text-white font-bold mb-1">Data</label>
            <input type="date" className="input-field text-xs" value={form.date} onChange={(e) => updateField('date', e.target.value)} />
          </div>
          <div>
            <label className="text-[11px] block text-white font-bold mb-1">Validade (Dias)</label>
            <input type="number" className="input-field text-xs" value={form.validity_days} onChange={(e) => updateField('validity_days', Number(e.target.value))} min={1} />
          </div>
          <div>
            <label className="text-[11px] block text-white font-bold mb-1">Status</label>
            <SelectDropdown value={form.status} options={statusOptions} onChange={(v) => updateField('status', v as Quote['status'])} placeholder="Status" />
          </div>
        </div>
      </section>

      {/* Items - SaaS Premium Layout */}
<section className="card p-4 animate-slide-up">
  <div className="flex items-center justify-between mb-3">
    <h2 className="text-xs font-semibold text-white/80 uppercase tracking-wider">
      Itens
    </h2>

    <button
      onClick={addItem}
      className="btn-ghost flex items-center gap-1 text-xs py-1.5"
    >
      <Plus className="w-3 h-3" />
      Item
    </button>
  </div>

  <div className="space-y-3">
    {form.items.map((item, index) => {
      const expanded = expandedItems.has(item.id);
      const iTotal = calcItemTotal(item);

      return (
        <div
          key={item.id}
          className="
            border border-white/5
            bg-black/20
            rounded-2xl
            overflow-hidden
            hover:border-white/10
            transition-all
          "
        >
          {/* MAIN ROW */}
          <div className="p-3">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_90px_120px_120px_40px] gap-2 items-center">

              {/* DESCRIPTION */}
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] text-white/30 font-mono w-5 shrink-0">
                  {index + 1}
                </span>

                <button
                  onClick={() => toggleExpand(item.id)}
                  className="text-white/40 hover:text-red-400 transition-colors shrink-0"
                >
                  {expanded ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>

                <input
                  className="input-field text-xs"
                  placeholder="Descrição do item"
                  value={item.description}
                  onChange={(e) =>
                    updateItem(item.id, 'description', e.target.value)
                  }
                />
              </div>

              {/* QTD */}
              <div>
                <label className="text-[10px] text-white/40 block mb-1">
                  Quantidade
                </label>
                <input
                  type="number"
                  className="input-field text-xs text-center"
                  value={item.quantity || ''}
                  onChange={(e) =>
                    updateItem(item.id, 'quantity', Number(e.target.value))
                  }
                  min={1}
                />
              </div>

              {/* UNIT PRICE (MASCARADO VISUAL) */}
              <div>
                <label className="text-[10px] text-white/40 block mb-1">
                  Unitário
                </label>

                <input
                  type="number"
                  step="0.01"
                  className="input-field text-xs text-right font-mono"
                  value={item.unit_price || ''}
                  onChange={(e) =>
                    updateItem(item.id, 'unit_price', Number(e.target.value))
                  }
                  min={0}
                  placeholder="0,00"
                />
              </div>

              {/* TOTAL */}
              <div>
                <label className="text-[10px] text-white/40 block mb-1">
                  Total
                </label>

                <div className="text-xs text-right font-mono text-white/70 py-2">
                  {formatCurrency(iTotal)}
                </div>
              </div>

              {/* DELETE */}
              <div className="flex justify-center">
                <button
                  onClick={() => setConfirmDelete(item.id)}
                  className="btn-icon-danger p-1"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* INFO LINE */}
            {item.unit_price === 0 && (
              <p className="text-[10px] text-red-400 mt-2 ml-7">
                Valor 0 = incluso no orçamento
              </p>
            )}
          </div>

          {/* SUB ITEMS */}
          {expanded && (
            <div className="border-t border-white/5 px-3 py-3 bg-black/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-white/70 font-medium uppercase tracking-wider">
                  Componentes
                </span>

                <button
                  onClick={() => addSubItem(item.id)}
                  className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1"
                >
                  <Plus className="w-2.5 h-2.5" />
                  sub-item
                </button>
              </div>

              {item.subItems?.map((sub) => (
                <div
                  key={sub.id}
                  className="grid grid-cols-1 md:grid-cols-[1fr_80px_100px_100px_40px] gap-2 items-center mb-2"
                >
                  <input
                    className="input-field text-[10px]"
                    placeholder="Componente"
                    value={sub.description}
                    onChange={(e) =>
                      updateSubItem(item.id, sub.id, 'description', e.target.value)
                    }
                  />

                  <input
                    type="number"
                    className="input-field text-[10px] text-center"
                    value={sub.quantity || ''}
                    onChange={(e) =>
                      updateSubItem(item.id, sub.id, 'quantity', Number(e.target.value))
                    }
                    min={1}
                  />

                  <input
                    type="number"
                    step="0.01"
                    className="input-field text-[10px] text-right font-mono"
                    value={sub.unit_price || ''}
                    onChange={(e) =>
                      updateSubItem(item.id, sub.id, 'unit_price', Number(e.target.value))
                    }
                    min={0}
                  />

                  <div className="text-[10px] text-right font-mono text-white/50">
                    {sub.unit_price === 0
                      ? 'Incluso'
                      : formatCurrencyStrict(sub.quantity * sub.unit_price)}
                  </div>

                  <button
                    onClick={() => removeSubItem(item.id, sub.id)}
                    className="btn-icon-danger p-1"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}

              {(!item.subItems || item.subItems.length === 0) && (
                <p className="text-[9px] text-white/30 text-center py-2">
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

      {/* Freight + Observations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <section className="card p-4 animate-slide-up">
          <h2 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2">Frete</h2>
          <input type="number" step="0.01" className="input-field font-mono text-xs" value={form.freight || ''} onChange={(e) => updateField('freight', Number(e.target.value))} min={0} placeholder="R$ 0,00" />
        </section>
        <section className="card p-4 animate-slide-up">
          <h2 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2">Observações</h2>
          <textarea className="input-field-rect h-16 resize-none text-xs" placeholder="Observações..." value={form.observations} onChange={(e) => updateField('observations', e.target.value)} />
        </section>
      </div>

      {/* Summary */}
      <section className="card p-4 border-red-900/20 animate-slide-up">
        <h2 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-3">Resumo</h2>
        <div className="space-y-1.5 max-w-xs ml-auto">
          <div className="flex justify-between text-xs"><span className="text-slate-500">Subtotal</span><span className="text-slate-300 font-mono">{formatCurrencyStrict(subtotal)}</span></div>
          <div className="flex justify-between text-xs"><span className="text-slate-500">Frete</span><span className="text-slate-300 font-mono">{formatCurrencyStrict(form.freight)}</span></div>
          <div className="h-px bg-red-800/30" />
          <div className="flex justify-between items-baseline">
            <span className="text-sm font-semibold text-white">Total</span>
            <span className="text-lg font-bold bg-gradient-to-r from-red-400 to-red-500 bg-clip-text text-transparent font-mono">{formatCurrencyStrict(total)}</span>
          </div>
        </div>
      </section>

      {/* Preview Modal */}
      {showPreview && previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={() => setShowPreview(false)}>
          <div className="bg-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-700/50 animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-700/50">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2"><Eye className="w-4 h-4 text-red-400" /> Preview</h3>
              <div className="flex items-center gap-2">
                <button onClick={handleDownload} className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5"><Download className="w-3 h-3" /> Baixar</button>
                <button onClick={() => setShowPreview(false)} className="btn-icon"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-2 bg-slate-900/50"><iframe src={previewUrl} className="w-full h-[70vh] rounded-xl border border-slate-700/30" title="Preview" /></div>
          </div>
        </div>
      )}

      <ConfirmModal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => { if (confirmDelete) removeItem(confirmDelete); setConfirmDelete(null); }} title="Remover item?" description="Este item e seus sub-itens serão removidos do orçamento." variant="delete" />
    </div>
  );
}
