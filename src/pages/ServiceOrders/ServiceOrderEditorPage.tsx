import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft, Users, FileText, Shield } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { ServiceOrder, Client, Quote } from '../../lib/types';
import { OS_STATUS_LABELS, OS_STATUS_COLORS, generateOSNumber, todayISO } from '../../lib/types';
import { generateQRDataURL } from '../../lib/qr';
import { useToastStore } from '../../hooks/useToast';
import { Spinner } from '../../components/UI/Loading';
import { SelectDropdown } from '../../components/UI/SelectDropdown';

interface FormData {
  number: string;
  client_id: string;
  quote_id: string;
  opened_date: string;
  expected_date: string;
  technician: string;
  status: ServiceOrder['status'];
  description: string;
  observations: string;
}

export function ServiceOrderEditorPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToastStore((s) => s.addToast);

  const [form, setForm] = useState<FormData>({
    number: generateOSNumber(), client_id: '', quote_id: '', opened_date: todayISO(), expected_date: '', technician: '', status: 'open', description: '', observations: '',
  });

  const [clients, setClients] = useState<Client[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('clients').select('*').order('name').then(({ data }) => setClients((data as Client[]) ?? []));
    supabase.from('quotes').select('id, number').order('created_at', { ascending: false }).then(({ data }) => setQuotes((data as Quote[]) ?? []));
  }, []);

  useEffect(() => {
    if (isNew) return;
    async function load() {
      const { data } = await supabase.from('service_orders').select('*').eq('id', id).maybeSingle();
      if (!data) { toast('error', 'OS não encontrada'); navigate('/ordens'); return; }
      const o = data as ServiceOrder;
      setForm({ number: o.number, client_id: o.client_id ?? '', quote_id: o.quote_id ?? '', opened_date: o.opened_date, expected_date: o.expected_date ?? '', technician: o.technician, status: o.status, description: o.description, observations: o.observations });
      setQrUrl(await generateQRDataURL(o.id));
      setLoading(false);
    }
    load();
  }, [id]);

  const handleSave = useCallback(async () => {
    if (!form.number.trim()) { toast('warning', 'Número é obrigatório'); return; }
    setSaving(true);
    try {
      const payload = { number: form.number, client_id: form.client_id || null, quote_id: form.quote_id || null, opened_date: form.opened_date, expected_date: form.expected_date || null, technician: form.technician, status: form.status, description: form.description, observations: form.observations };
      if (isNew) {
        const { data, error } = await supabase.from('service_orders').insert(payload).select().single();
        if (error) throw error;
        toast('success', 'OS criada');
        navigate(`/ordens/${(data as ServiceOrder).id}`, { replace: true });
      } else {
        const { error } = await supabase.from('service_orders').update(payload).eq('id', id);
        if (error) throw error;
        toast('success', 'OS atualizada');
      }
    } catch { toast('error', 'Erro ao salvar OS'); } finally { setSaving(false); }
  }, [form, id, isNew, navigate, toast]);

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  const clientOptions = clients.map((c) => ({ value: c.id, label: c.name, icon: <Users className="w-3.5 h-3.5" /> }));
  const quoteOptions = quotes.map((q) => ({ value: q.id, label: q.number, icon: <FileText className="w-3.5 h-3.5" /> }));
  const statusOptions = Object.entries(OS_STATUS_LABELS).map(([k, v]) => ({ value: k, label: v, icon: <Shield className="w-3.5 h-3.5" /> }));

  return (
    <div className="space-y-5 pb-20">
      {/* Sticky header */}
      <div className="sticky top-12 lg:top-0 z-30 -mx-4 lg:-mx-6 px-4 lg:px-6 py-2.5 bg-slate-900/95 backdrop-blur-lg border-b border-slate-700/30 shadow-lg shadow-black/20">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => navigate('/ordens')} className="btn-icon shrink-0"><ArrowLeft className="w-4 h-4" /></button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-white truncate">{isNew ? 'Nova OS' : form.number}</h1>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full border ${OS_STATUS_COLORS[form.status]}`}>{OS_STATUS_LABELS[form.status]}</span>
              </div>
            </div>
          </div>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-1 text-[11px] py-1.5 px-2.5">
            <Save className="w-3 h-3" /> {saving ? '...' : 'Salvar'}
          </button>
        </div>
      </div>

      {qrUrl && (
        <div className="card p-3 flex items-center gap-3 animate-slide-up">
          <img src={qrUrl} alt="QR Code" className="w-12 h-12 rounded-lg border border-slate-700/30" />
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium flex items-center gap-1"><Shield className="w-3 h-3" /> Validação</p>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">{id}</p>
          </div>
        </div>
      )}

      <section className="card p-4 animate-slide-up">
        <h2 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-3">Informações</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] text-slate-500 mb-1">Número da OS</label>
            <input className="input-field font-mono text-xs" value={form.number} onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))} />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1">Cliente</label>
            <SelectDropdown value={form.client_id} options={clientOptions} onChange={(v) => setForm((f) => ({ ...f, client_id: v }))} placeholder="Selecione..." />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1">Orçamento Vinculado</label>
            <SelectDropdown value={form.quote_id} options={quoteOptions} onChange={(v) => setForm((f) => ({ ...f, quote_id: v }))} placeholder="Nenhum" />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1">Data de Abertura</label>
            <input type="date" className="input-field text-xs" value={form.opened_date} onChange={(e) => setForm((f) => ({ ...f, opened_date: e.target.value }))} />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1">Data Prevista</label>
            <input type="date" className="input-field text-xs" value={form.expected_date} onChange={(e) => setForm((f) => ({ ...f, expected_date: e.target.value }))} />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1">Responsável Técnico</label>
            <input className="input-field text-xs" value={form.technician} onChange={(e) => setForm((f) => ({ ...f, technician: e.target.value }))} placeholder="Nome do técnico" />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1">Status</label>
            <SelectDropdown value={form.status} options={statusOptions} onChange={(v) => setForm((f) => ({ ...f, status: v as ServiceOrder['status'] }))} placeholder="Status" />
          </div>
        </div>
      </section>

      <section className="card p-4 animate-slide-up">
        <h2 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2">Descrição do Serviço</h2>
        <textarea className="input-field-rect h-24 resize-none text-xs" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Descreva o serviço a ser realizado..." />
      </section>

      <section className="card p-4 animate-slide-up">
        <h2 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2">Observações</h2>
        <textarea className="input-field-rect h-16 resize-none text-xs" value={form.observations} onChange={(e) => setForm((f) => ({ ...f, observations: e.target.value }))} placeholder="Observações adicionais..." />
      </section>
    </div>
  );
}
