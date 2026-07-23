import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ClipboardList, Trash2, Pencil, Check, CheckSquare } from 'lucide-react';

import { supabase } from '../../lib/supabase';
import type { Quote, QuoteItem, Client } from '../../lib/types';
import { calcSubtotal, calcTotal } from '../../lib/types';

import { useToastStore } from '../../hooks/useToast';
import { Spinner, EmptyState } from '../../components/UI/Loading';
import { ConfirmModal } from '../../components/UI/ConfirmModal';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value || 0);

interface QuoteWithItems extends Quote {
  items?: QuoteItem[];
}

export function QuotesPage() {
  const [quotes, setQuotes] = useState<QuoteWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDeleteSelected, setConfirmDeleteSelected] = useState(false);

  const toast = useToastStore((s) => s.addToast);

  const load = async () => {
    const { data, error } = await supabase
      .from('quotes')
      .select('*, client:clients(name)')
      .order('created_at', { ascending: false });

    if (error) {
      toast('error', 'Erro ao carregar orçamentos');
      setLoading(false);
      return;
    }

    const quotesData = (data as Quote[]) ?? [];

    // Fetch all quote_items for these quotes in a single query
    const quoteIds = quotesData.map((q) => q.id);
    let itemsByQuote: Record<string, QuoteItem[]> = {};

    if (quoteIds.length > 0) {
      const { data: itemsData } = await supabase
        .from('quote_items')
        .select('*')
        .in('quote_id', quoteIds)
        .order('sort_order');

      if (itemsData) {
        itemsByQuote = (itemsData as QuoteItem[]).reduce((acc, item) => {
          if (!acc[item.quote_id]) acc[item.quote_id] = [];
          acc[item.quote_id].push(item);
          return acc;
        }, {} as Record<string, QuoteItem[]>);
      }
    }

    // Attach items to each quote
    const quotesWithItems: QuoteWithItems[] = quotesData.map((q) => ({
      ...q,
      items: itemsByQuote[q.id] ?? [],
    }));

    setQuotes(quotesWithItems);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === quotes.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(quotes.map((q) => q.id)));
    }
  };

  const handleDeleteOne = async (id: string) => {
    const { error } = await supabase
      .from('quotes')
      .delete()
      .eq('id', id);

    if (!error) {
      toast('success', 'Excluído');
      load();
    }

    setDeleteId(null);
  };

  const handleDeleteSelected = async () => {
    const ids = Array.from(selected);

    const { error } = await supabase
      .from('quotes')
      .delete()
      .in('id', ids);

    if (!error) {
      toast('success', `${ids.length} excluídos`);
      setSelected(new Set());
      setSelectionMode(false);
      load();
    }

    setConfirmDeleteSelected(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">
            Orçamentos
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {quotes.length} registros
          </p>
        </div>

        <div className="flex items-center gap-2">

          {/* SELECT MODE */}
          <button
            onClick={() => {
              setSelectionMode((v) => !v);
              setSelected(new Set());
            }}
            className="h-8 px-3 rounded-full border border-zinc-800 bg-zinc-950/60 text-xs text-white flex items-center gap-1.5 hover:border-zinc-700 transition"
          >
            <CheckSquare className="w-3 h-3" />
            Selecionar
          </button>

          <Link
            to="/orcamentos/novo"
            className="h-8 px-3 rounded-full border border-zinc-800 bg-zinc-950/60 text-xs text-white flex items-center gap-1.5 hover:border-zinc-700 transition"
          >
            <Plus className="w-3 h-3" />
            Novo
          </Link>

        </div>
      </div>

      {/* ACTION BAR (bulk) */}
      {selectionMode && selected.size > 0 && (
        <div className="flex items-center justify-between bg-zinc-950/40 border border-zinc-800 rounded-xl px-3 py-2">
          <button
            onClick={selectAll}
            className="text-xs text-zinc-300 hover:text-white"
          >
            {selected.size === quotes.length
              ? 'Desmarcar todos'
              : 'Selecionar todos'}
          </button>

          <button
            onClick={() => setConfirmDeleteSelected(true)}
            className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            Excluir ({selected.size})
          </button>
        </div>
      )}

      {/* EMPTY */}
      {quotes.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Nenhum orçamento"
          description="Crie seu primeiro orçamento"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">

          {quotes.map((q) => {
            const clientName = (q.client as Client)?.name || 'Cliente não definido';
            const isSelected = selected.has(q.id);

            return (
              <div
                key={q.id}
                className={`
                  group rounded-2xl border p-4 transition
                  bg-zinc-950/40
                  ${isSelected ? 'border-red-500/50' : 'border-zinc-800/60 hover:border-zinc-700/60'}
                `}
              >

                {/* TOP */}
                <div className="flex items-start justify-between">

                  {/* CHECKBOX */}
                  {selectionMode && (
                    <button
                      onClick={() => toggleSelect(q.id)}
                      className="mt-1 mr-2"
                    >
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center ${
                          isSelected
                            ? 'bg-red-500 border-red-500'
                            : 'border-zinc-600'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                    </button>
                  )}

                  <Link to={`/orcamentos/${q.id}`} className="flex-1">

    <div className="flex items-start justify-between gap-3">

      <p className="text-sm font-mono text-white">
        {q.number}
      </p>

      <span
        className={`px-2 py-0.5 rounded-full text-[10px] font-medium border whitespace-nowrap ${
          q.status === 'draft'
            ? 'bg-zinc-800 text-zinc-300 border-zinc-700'
            : q.status === 'sent'
            ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
            : q.status === 'approved'
            ? 'bg-green-500/10 text-green-400 border-green-500/30'
            : q.status === 'rejected'
            ? 'bg-red-500/10 text-red-400 border-red-500/30'
            : 'bg-zinc-800 text-zinc-300 border-zinc-700'
        }`}
      >
        {{
          draft: 'Rascunho',
          sent: 'Enviado',
          approved: 'Aprovado',
          rejected: 'Rejeitado',
        }[q.status] ?? q.status}
      </span>

    </div>

    <p className="text-sm text-zinc-300 mt-1 font-medium">
      {clientName}
    </p>

    <p className="text-[11px] text-zinc-500 mt-2">
      Clique para abrir
    </p>

  </Link>
</div>

               {/* TOTALS */}
{(() => {
  const items = q.items ?? [];
  const subtotal = calcSubtotal(items);
  const total = calcTotal(items, q.freight);

  return (
    <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wide text-zinc-500">
          Subtotal
        </span>
        <span className="text-xs font-medium text-zinc-300">
          {formatCurrency(subtotal)}
        </span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wide text-zinc-500">
          Frete
        </span>
        <span className="text-xs font-medium text-zinc-300">
          {formatCurrency(q.freight)}
        </span>
      </div>

      <div className="flex items-center justify-between border-t border-zinc-800 pt-1">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-red-500">
          Total
        </span>
        <span className="text-sm font-bold text-red-500">
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  );
})()}

                {/* ACTIONS */}
                <div className="flex items-center justify-end gap-1 mt-4 opacity-0 group-hover:opacity-100 transition">

                  <Link
                    to={`/orcamentos/${q.id}`}
                    className="w-7 h-7 flex items-center justify-center rounded-full text-zinc-400 hover:text-white hover:bg-zinc-900"
                    title="Editar"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    onClick={() => setDeleteId(q.id)}
                    className="w-7 h-7 flex items-center justify-center rounded-full text-zinc-400 hover:text-red-400 hover:bg-red-950/20"
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DELETE ONE */}
      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && handleDeleteOne(deleteId)}
        title="Excluir orçamento?"
        description="Esta ação não pode ser desfeita."
        variant="delete"
      />

      {/* DELETE SELECTED */}
      <ConfirmModal
        open={confirmDeleteSelected}
        onClose={() => setConfirmDeleteSelected(false)}
        onConfirm={handleDeleteSelected}
        title="Excluir selecionados?"
        description={`Você vai excluir ${selected.size} orçamento(s).`}
        variant="delete"
      />
    </div>
  );
}