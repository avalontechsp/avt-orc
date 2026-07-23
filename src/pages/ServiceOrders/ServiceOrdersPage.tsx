import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  ClipboardList,
  Trash2,
  Copy,
} from 'lucide-react';

import { supabase } from '../../lib/supabase';
import type { ServiceOrder, Client } from '../../lib/types';
import {
  OS_STATUS_LABELS,
  formatDate,
} from '../../lib/types';

import { useToastStore } from '../../hooks/useToast';
import {
  Spinner,
  EmptyState,
} from '../../components/UI/Loading';
import { ConfirmModal } from '../../components/UI/ConfirmModal';

const statusColors: Record<string, string> = {
  open: 'text-amber-400',
  in_progress: 'text-blue-400',
  completed: 'text-emerald-400',
  cancelled: 'text-zinc-500',
};

export function ServiceOrdersPage() {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const toast = useToastStore((s) => s.addToast);

  const load = async () => {
    const { data } = await supabase
      .from('service_orders')
      .select('*, client:clients(name)')
      .order('created_at', { ascending: false });

    setOrders((data as ServiceOrder[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('service_orders')
      .delete()
      .eq('id', id);

    if (error) {
      toast('error', 'Erro ao excluir');
    } else {
      toast('success', 'OS excluída');
      load();
    }

    setDeleteId(null);
  };

  const handleDuplicate = async (order: ServiceOrder) => {
    const newNumber = `OS-${new Date().getFullYear()}-${String(
      Math.floor(Math.random() * 9000) + 1000
    ).padStart(4, '0')}`;

    const { error } = await supabase
      .from('service_orders')
      .insert({
        number: newNumber,
        client_id: order.client_id,
        quote_id: order.quote_id,
        opened_date: order.opened_date,
        expected_date: order.expected_date,
        technician: order.technician,
        status: 'open',
        description: order.description,
        observations: order.observations,
      });

    if (error) {
      toast('error', 'Erro ao duplicar');
      return;
    }

    toast('success', 'OS duplicada');
    load();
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
            Ordens de Serviço
          </h1>

          <p className="text-xs text-zinc-500 mt-0.5">
            {orders.length} registros
          </p>
        </div>

        <Link
          to="/ordens/novo"
          className="
            h-8
            px-3
            rounded-full
            border
            border-zinc-800
            bg-zinc-950/60
            text-xs
            text-white
            flex
            items-center
            gap-1.5
            hover:border-zinc-700
            transition
          "
        >
          <Plus className="w-3 h-3" />
          Nova OS
        </Link>
      </div>

      {/* EMPTY */}
      {orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Nenhuma ordem de serviço"
          description="Crie sua primeira ordem de serviço"
          action={
            <Link
              to="/ordens/novo"
              className="
                h-8
                px-3
                rounded-full
                border
                border-zinc-800
                bg-zinc-950/60
                text-xs
                text-white
                flex
                items-center
                gap-1.5
              "
            >
              <Plus className="w-3 h-3" />
              Nova OS
            </Link>
          }
        />
      ) : (
        <div
          className="
            rounded-2xl
            border
            border-zinc-800/60
            bg-zinc-950/30
            overflow-hidden
          "
        >
          {orders.map((order, index) => (
            <div
              key={order.id}
              className={
                index !== orders.length - 1
                  ? 'border-b border-zinc-800/40'
                  : ''
              }
            >
              <div
                className="
                  flex
                  items-center
                  justify-between
                  gap-4
                  px-4
                  py-3
                  hover:bg-zinc-950/40
                  transition
                "
              >
                <Link
                  to={`/ordens/${order.id}`}
                  className="flex-1 min-w-0"
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono text-sm text-white">
                      {order.number}
                    </span>

                    <span
                      className={`text-[11px] ${
                        statusColors[order.status] ??
                        'text-zinc-500'
                      }`}
                    >
                      {OS_STATUS_LABELS[order.status]}
                    </span>
                  </div>

                  <div
                    className="
                      mt-1
                      flex
                      items-center
                      gap-3
                      text-xs
                      text-zinc-500
                    "
                  >
                    <span>
                      {(order.client as Client)?.name || '—'}
                    </span>

                    <span>
                      {formatDate(order.opened_date)}
                    </span>

                    {order.technician && (
                      <span>
                        Téc. {order.technician}
                      </span>
                    )}
                  </div>
                </Link>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleDuplicate(order)}
                    className="
                      w-7
                      h-7
                      rounded-full
                      flex
                      items-center
                      justify-center
                      text-zinc-500
                      hover:text-white
                      hover:bg-zinc-900
                      transition
                    "
                    title="Duplicar"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setDeleteId(order.id)}
                    className="
                      w-7
                      h-7
                      rounded-full
                      flex
                      items-center
                      justify-center
                      text-zinc-500
                      hover:text-red-400
                      hover:bg-red-950/20
                      transition
                    "
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && handleDelete(deleteId)}
        title="Excluir OS?"
        description="Esta ordem de serviço será removida permanentemente."
        variant="delete"
      />
    </div>
  );
}