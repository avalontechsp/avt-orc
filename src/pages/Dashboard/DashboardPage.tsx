import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  ClipboardList,
  Users,
  TrendingUp,
  Clock,
  ArrowUpRight,
} from 'lucide-react';

import { supabase } from '../../lib/supabase';
import type { Quote, ServiceOrder, Client } from '../../lib/types';
import { QUOTE_STATUS_LABELS, OS_STATUS_LABELS } from '../../lib/types';
import { Spinner } from '../../components/UI/Loading';

interface Stats {
  totalClients: number;
  totalQuotes: number;
  totalOrders: number;
  openOrders: number;
}

/* =========================
   KPI CARD (NO SLATE, PURE ZINC)
========================= */
function StatCard({
  icon: Icon,
  label,
  value,
  to,
  accent,
}: {
  icon: any;
  label: string;
  value: number;
  to: string;
  accent: string;
}) {
  return (
    <Link
      to={to}
      className="
        group relative overflow-hidden
        rounded-2xl border border-zinc-800/60
        bg-gradient-to-b from-zinc-950/60 to-black/40
        p-4 transition-all
        hover:border-zinc-700/60 hover:translate-y-[-1px]
      "
    >
      <div className="flex items-start justify-between">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center border bg-zinc-900/60 ${accent}`}
        >
          <Icon className={`w-4 h-4 ${accent.split(' ')[0]}`} />
        </div>

        <ArrowUpRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-300 transition" />
      </div>

      <div className="mt-3">
        <p className="text-2xl font-bold text-white tracking-tight">
          {value}
        </p>
        <p className="text-[11px] text-zinc-500 mt-0.5">
          {label}
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-zinc-700/30 to-transparent opacity-0 group-hover:opacity-100 transition" />
    </Link>
  );
}

/* =========================
   INBOX BLOCK (ZINC SYSTEM)
========================= */
function InboxBlock({
  title,
  icon: Icon,
  children,
  action,
}: any) {
  return (
    <section
      className="
        rounded-2xl border border-zinc-800/60
        bg-zinc-950/40
        overflow-hidden
      "
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/40">
        <div className="flex items-center gap-2">
          <Icon className="w-3.5 h-3.5 text-red-400" />
          <h2 className="text-[11px] uppercase tracking-wider text-zinc-300 font-semibold">
            {title}
          </h2>
        </div>

        {action}
      </div>

      <div className="divide-y divide-zinc-800/30">
        {children}
      </div>
    </section>
  );
}

/* =========================
   ROW ITEM (CLEAN ZINC)
========================= */
function RowItem({
  href,
  title,
  subtitle,
  right,
}: any) {
  return (
    <Link
      to={href}
      className="
        flex items-center justify-between
        px-4 py-2.5
        hover:bg-zinc-900/40
        transition
      "
    >
      <div className="min-w-0">
        <p className="text-xs text-white font-mono truncate">
          {title}
        </p>
        <p className="text-[10px] text-zinc-500 truncate">
          {subtitle}
        </p>
      </div>

      <div className="text-[10px] text-zinc-400 whitespace-nowrap">
        {right}
      </div>
    </Link>
  );
}

/* =========================
   DASHBOARD
========================= */
export function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentQuotes, setRecentQuotes] = useState<Quote[]>([]);
  const [recentOrders, setRecentOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [
        clientsRes,
        quotesRes,
        ordersRes,
        openOrdersRes,
        recentQ,
        recentO,
      ] = await Promise.all([
        supabase.from('clients').select('id', { count: 'exact', head: true }),
        supabase.from('quotes').select('id', { count: 'exact', head: true }),
        supabase.from('service_orders').select('id', { count: 'exact', head: true }),
        supabase
          .from('service_orders')
          .select('id', { count: 'exact', head: true })
          .in('status', ['open', 'in_progress']),
        supabase
          .from('quotes')
          .select('*, client:clients(name)')
          .order('created_at', { ascending: false })
          .limit(6),
        supabase
          .from('service_orders')
          .select('*, client:clients(name)')
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

      setStats({
        totalClients: clientsRes.count ?? 0,
        totalQuotes: quotesRes.count ?? 0,
        totalOrders: ordersRes.count ?? 0,
        openOrders: openOrdersRes.count ?? 0,
      });

      setRecentQuotes((recentQ.data as Quote[]) ?? []);
      setRecentOrders((recentO.data as ServiceOrder[]) ?? []);
      setLoading(false);
    }

    load();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const cards = [
    {
      icon: Users,
      label: 'Clientes',
      value: stats?.totalClients ?? 0,
      to: '/clientes',
      accent: 'text-zinc-300 border-zinc-700/40',
    },
    {
      icon: FileText,
      label: 'Orçamentos',
      value: stats?.totalQuotes ?? 0,
      to: '/orcamentos',
      accent: 'text-red-400 border-red-500/30',
    },
    {
      icon: ClipboardList,
      label: 'Ordens',
      value: stats?.totalOrders ?? 0,
      to: '/ordens',
      accent: 'text-amber-400 border-amber-500/30',
    },
    {
      icon: TrendingUp,
      label: 'Em aberto',
      value: stats?.openOrders ?? 0,
      to: '/ordens',
      accent: 'text-emerald-400 border-emerald-500/30',
    },
  ];

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div>
        <h1 className="text-lg font-bold text-white">
          Dashboard
        </h1>
        <p className="text-[11px] text-zinc-500">
          Visão geral operacional do sistema
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c) => (
          <StatCard key={c.label} {...c} />
        ))}
      </div>

      {/* INBOX */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InboxBlock
          title="Orçamentos recentes"
          icon={Clock}
          action={
            <Link
              to="/orcamentos"
              className="text-[10px] text-zinc-500 hover:text-white"
            >
              Ver todos
            </Link>
          }
        >
          {recentQuotes.length === 0 ? (
            <div className="p-4 text-xs text-zinc-600">
              Nenhum orçamento recente
            </div>
          ) : (
            recentQuotes.map((q) => (
              <RowItem
                key={q.id}
                href={`/orcamentos/${q.id}`}
                title={q.number}
                subtitle={(q.client as Client)?.name || '—'}
                right={QUOTE_STATUS_LABELS[q.status]}
              />
            ))
          )}
        </InboxBlock>

        <InboxBlock
          title="Ordens recentes"
          icon={Clock}
          action={
            <Link
              to="/ordens"
              className="text-[10px] text-zinc-500 hover:text-white"
            >
              Ver todas
            </Link>
          }
        >
          {recentOrders.length === 0 ? (
            <div className="p-4 text-xs text-zinc-600">
              Nenhuma ordem recente
            </div>
          ) : (
            recentOrders.map((o) => (
              <RowItem
                key={o.id}
                href={`/ordens/${o.id}`}
                title={o.number}
                subtitle={(o.client as Client)?.name || '—'}
                right={OS_STATUS_LABELS[o.status]}
              />
            ))
          )}
        </InboxBlock>
      </div>
    </div>
  );
}