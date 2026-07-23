import { useEffect, useState } from 'react';
import { Plus, Users, Search, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Client } from '../../lib/types';
import { useToastStore } from '../../hooks/useToast';
import { Spinner, EmptyState } from '../../components/UI/Loading';
import { ClientFormModal } from './ClientFormModal';
import { ConfirmModal } from '../../components/UI/ConfirmModal';

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const toast = useToastStore((s) => s.addToast);

  const load = async () => {
    const { data } = await supabase.from('clients').select('*').order('name');
    setClients((data as Client[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('clients').delete().eq('id', id);
    if (error) toast('error', 'Erro ao excluir cliente');
    else { toast('success', 'Cliente excluído'); load(); }
    setDeleteId(null);
  };

  const filtered = clients.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.cpf_cnpj.includes(search) || c.phone.includes(search)
  );

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Clientes</h1>
          <p className="text-xs text-slate-500 mt-0.5">{clients.length} cadastrados</p>
        </div>
        <button onClick={() => { setEditing(null); setFormOpen(true); }} className="btn-primary flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Novo
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, CPF/CNPJ ou telefone..." className="input-field pl-10" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title={search ? 'Nenhum resultado' : 'Nenhum cliente'} description={search ? 'Tente outra busca' : 'Cadastre seu primeiro cliente'} action={!search && <button onClick={() => setFormOpen(true)} className="btn-primary flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Novo Cliente</button>} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((c) => (
            <div key={c.id} className="card p-4 hover:border-slate-600/40 transition-all group animate-slide-up">
              <div className="flex items-start justify-between mb-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate">{c.name}</h3>
                  {c.cpf_cnpj && <p className="text-[10px] text-slate-500 font-mono">{c.cpf_cnpj}</p>}
                </div>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => { setEditing(c); setFormOpen(true); }} className="btn-icon p-1"><Pencil className="w-3 h-3" /></button>
                  <button onClick={() => setDeleteId(c.id)} className="btn-icon-danger p-1"><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>
              <div className="space-y-0.5 text-[11px] text-slate-400">
                {c.phone && <p>{c.phone}</p>}
                {c.email && <p>{c.email}</p>}
                {c.address && <p className="truncate">{c.address}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {formOpen && <ClientFormModal client={editing} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); load(); }} />}

      <ConfirmModal open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteId && handleDelete(deleteId)} title="Excluir cliente?" description="Todos os dados deste cliente serão removidos permanentemente. Orçamentos e OS vinculados manterão o histórico." variant="delete" />
    </div>
  );
}
