import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, FileText, ClipboardList, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Client, Quote, ServiceOrder } from '../../lib/types';

interface SearchResult {
  id: string;
  type: 'client' | 'quote' | 'service_order';
  label: string;
  sub: string;
  to: string;
}

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setResults([]);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (open) onClose();
        else window.dispatchEvent(new CustomEvent('open-search'));
      }
    };

    const openHandler = () => {
      const el = document.querySelector('[data-search-trigger]') as HTMLElement | null;
      el?.click();
    };

    window.addEventListener('keydown', handler);
    window.addEventListener('open-search', openHandler);

    return () => {
      window.removeEventListener('keydown', handler);
      window.removeEventListener('open-search', openHandler);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const q = query.trim();
    let cancelled = false;

    async function search() {
      const [clientsRes, quotesRes, ordersRes] = await Promise.all([
        supabase.from('clients').select('id, name, phone').ilike('name', `%${q}%`).limit(5),
        supabase.from('quotes').select('id, number, status').ilike('number', `%${q}%`).limit(5),
        supabase.from('service_orders').select('id, number, status').ilike('number', `%${q}%`).limit(5),
      ]);

      if (cancelled) return;

      const res: SearchResult[] = [];

      (clientsRes.data as Client[] | null)?.forEach((c) => {
        res.push({
          id: c.id,
          type: 'client',
          label: c.name,
          sub: c.phone || 'Cliente',
          to: `/clientes/${c.id}`
        });
      });

      (quotesRes.data as Quote[] | null)?.forEach((q) => {
        res.push({
          id: q.id,
          type: 'quote',
          label: q.number,
          sub: `Orçamento - ${q.status}`,
          to: `/orcamentos/${q.id}`
        });
      });

      (ordersRes.data as ServiceOrder[] | null)?.forEach((o) => {
        res.push({
          id: o.id,
          type: 'service_order',
          label: o.number,
          sub: `OS - ${o.status}`,
          to: `/ordens/${o.id}`
        });
      });

      setResults(res);
    }

    const timeout = setTimeout(search, 200);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [query]);

  if (!open) return null;

  const typeIcons = { client: Users, quote: FileText, service_order: ClipboardList };
  const typeLabels = { client: 'Cliente', quote: 'Orçamento', service_order: 'OS' };

  return (
    <div
  className="
    fixed
    inset-y-0
    left-0
    right-0
    lg:left-60
    z-[60]
    flex
    items-start
    justify-center
    pt-[15vh]
    bg-black/80
    backdrop-blur-md
  "
  onClick={onClose}
>
      <div
        className="
          w-full max-w-lg
          rounded-2xl
          border border-zinc-800/70
          bg-zinc-950/90
          shadow-2xl
          overflow-hidden
          animate-fade-in
        "
        onClick={(e) => e.stopPropagation()}
      >

        {/* INPUT HEADER */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800/70 bg-black/40">
          <Search className="w-5 h-5 text-zinc-400 shrink-0" />

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar clientes, orçamentos, ordens..."
            className="
              flex-1
              bg-transparent
              text-white
              text-sm
              placeholder-zinc-500
              outline-none
            "
          />

          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* RESULTS */}
        {results.length > 0 && (
          <div className="max-h-72 overflow-auto py-2">
            {results.map((r) => {
              const Icon = typeIcons[r.type];

              return (
                <button
                  key={`${r.type}-${r.id}`}
                  onClick={() => {
                    navigate(r.to);
                    onClose();
                  }}
                  className="
                    flex items-center gap-3 w-full
                    px-4 py-2.5
                    text-left
                    transition-all
                    hover:bg-zinc-900/60
                  "
                >
                  <Icon className="w-4 h-4 text-zinc-400 shrink-0" />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{r.label}</p>
                    <p className="text-xs text-zinc-500">{r.sub}</p>
                  </div>

                  <span className="text-[10px] text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                    {typeLabels[r.type]}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* EMPTY STATES */}
        {query && results.length === 0 && (
          <div className="py-8 text-center text-sm text-zinc-500">
            Nenhum resultado para "{query}"
          </div>
        )}

        {!query && (
          <div className="py-6 text-center text-sm text-zinc-500">
            Digite para buscar...
          </div>
        )}

        {/* ANIMATION */}
        <style>{`
          @keyframes fade-in {
            from { transform: scale(0.97); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
          }
          .animate-fade-in {
            animation: fade-in 0.15s ease-out;
          }
        `}</style>
      </div>
    </div>
  );
}