import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, X, Check, CheckCheck, Trash2 } from 'lucide-react';

import { useToastStore } from '../../hooks/useToast';
import { ConfirmModal } from '../UI/ConfirmModal';

const typeBadge = {
  success: {
    label: 'Sucesso',
    className: 'text-green-400 bg-green-950/40 border-green-800/40',
  },
  error: {
    label: 'Erro',
    className: 'text-red-400 bg-red-950/40 border-red-800/40',
  },
  info: {
    label: 'Info',
    className: 'text-zinc-300 bg-zinc-900/40 border-zinc-700/40',
  },
  warning: {
    label: 'Aviso',
    className: 'text-yellow-300 bg-yellow-950/30 border-yellow-800/40',
  },
} as const;

function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'agora';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
  return `${Math.floor(diff / 86400000)}d`;
}

export function NotificationCenter({ inline }: { inline?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);

  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [confirmDeleteOne, setConfirmDeleteOne] = useState<string | null>(null);
  const [confirmDeleteSelected, setConfirmDeleteSelected] = useState(false);

  const notifications = useToastStore((s) => s.notifications);
  const unreadCount = useToastStore((s) => s.unreadCount());
  const markRead = useToastStore((s) => s.markRead);
  const markAllRead = useToastStore((s) => s.markAllRead);
  const deleteNotification = useToastStore((s) => s.deleteNotification);
  const deleteSelected = useToastStore((s) => s.deleteSelected);
  const deleteAll = useToastStore((s) => s.deleteAll);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const modal = (
    <div
      className="fixed inset-0 z-[999] flex items-start justify-center pt-[10vh] bg-black/70 backdrop-blur-md"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-zinc-950 border border-zinc-800/70 rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/70">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-red-400" />
            <h3 className="text-sm font-semibold text-white">Inbox</h3>

            {unreadCount > 0 && (
              <span className="text-[10px] bg-red-950/40 text-red-400 px-2 py-0.5 rounded-full border border-red-800/40">
                {unreadCount}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">

            {/* TOGGLE SELEÇÃO + SELECT ALL AUTOMÁTICO */}
            <button
              onClick={() => {
                setSelectionMode((v) => {
                  const next = !v;

                  if (next) {
                    setSelected(new Set(notifications.map((n) => n.id)));
                  } else {
                    setSelected(new Set());
                  }

                  return next;
                });
              }}
              className="btn-icon"
              title="Selecionar notificações"
            >
              <CheckCheck className="w-4 h-4 text-zinc-300" />
            </button>

            <button onClick={() => setOpen(false)} className="btn-icon">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* LIST */}
        <div className="max-h-[65vh] overflow-y-auto">
          {notifications.length === 0 && (
            <div className="py-16 text-center text-zinc-500">
              Nenhuma notificação
            </div>
          )}

          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-3 px-5 py-3 hover:bg-zinc-900/40 transition ${
                !n.read ? 'bg-zinc-900/20' : ''
              }`}
            >
              {/* CHECKBOX (SÓ NO MODO SELEÇÃO) */}
              {selectionMode && (
                <button onClick={() => toggleSelect(n.id)} className="mt-0.5">
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selected.has(n.id)
                        ? 'bg-red-600 border-red-600'
                        : 'border-zinc-700'
                    }`}
                  >
                    {selected.has(n.id) && (
                      <Check className="w-3 h-3 text-white" />
                    )}
                  </div>
                </button>
              )}

              {/* CONTENT */}
              <div className="flex-1" onClick={() => markRead(n.id)}>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border ${typeBadge[n.type].className}`}
                  >
                    {typeBadge[n.type].label}
                  </span>

                  <span className="text-[10px] text-zinc-500">
                    {timeAgo(n.timestamp)}
                  </span>
                </div>

                <p className="text-sm text-zinc-200 mt-0.5">{n.message}</p>
              </div>

              {/* DELETE INDIVIDUAL (SEMPRE VISÍVEL) */}
              <button
                onClick={() => setConfirmDeleteOne(n.id)}
                className="btn-icon-danger p-1"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        {/* FOOTER (SÓ EM MODO SELEÇÃO) */}
        {selectionMode && (
          <div className="border-t border-zinc-800/70 px-5 py-3 flex items-center justify-between">
            
            <button
              onClick={() => setConfirmDeleteAll(true)}
              className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              Excluir tudo
            </button>

            <button
              onClick={() => setConfirmDeleteSelected(true)}
              className="text-xs text-red-400 hover:text-red-300"
            >
              Excluir selecionados ({selected.size})
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* TRIGGER */}
      <button
        onClick={() => {
          setOpen(true);
          markAllRead();
        }}
        className={`relative rounded-full flex items-center justify-center transition ${
          inline
            ? 'w-6 h-6 border border-zinc-700/60 bg-zinc-800/60 hover:bg-zinc-700/60 hover:border-zinc-600'
            : 'btn-icon'
        }`}
      >
        <Bell className={inline ? 'w-3 h-3 text-zinc-400' : 'w-5 h-5'} />

        {unreadCount > 0 && (
          <span className={`absolute bg-red-600 rounded-full text-[9px] text-white flex items-center justify-center ${
            inline ? '-top-1 -right-1 w-3.5 h-3.5 text-[7px]' : '-top-1 -right-1 w-4 h-4'
          }`}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && createPortal(modal, document.body)}

      {/* MODAIS DE CONFIRMAÇÃO */}

      <ConfirmModal
        open={confirmDeleteAll}
        onClose={() => setConfirmDeleteAll(false)}
        onConfirm={() => {
          deleteAll();
          setSelected(new Set());
          setSelectionMode(false);
          setConfirmDeleteAll(false);
        }}
        title="Excluir todas as notificações?"
        description="Essa ação não pode ser desfeita."
        variant="delete"
        confirmLabel="Excluir tudo"
      />

      <ConfirmModal
        open={!!confirmDeleteOne}
        onClose={() => setConfirmDeleteOne(null)}
        onConfirm={() => {
          if (confirmDeleteOne) deleteNotification(confirmDeleteOne);
          setConfirmDeleteOne(null);
        }}
        title="Excluir notificação?"
        description="Essa ação não pode ser desfeita."
        variant="delete"
        confirmLabel="Excluir"
      />

      <ConfirmModal
        open={confirmDeleteSelected}
        onClose={() => setConfirmDeleteSelected(false)}
        onConfirm={() => {
          deleteSelected(Array.from(selected));
          setSelected(new Set());
          setConfirmDeleteSelected(false);
        }}
        title="Excluir notificações selecionadas?"
        description={`Você está prestes a excluir ${selected.size} notificação(ões). Essa ação não pode ser desfeita.`}
        variant="delete"
        confirmLabel="Excluir selecionadas"
      />
    </>
  );
}