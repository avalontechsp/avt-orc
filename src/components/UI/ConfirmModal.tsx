import { X, AlertTriangle, Trash2, Pencil } from 'lucide-react';
import { createPortal } from 'react-dom';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  variant?: 'delete' | 'edit' | 'warning';
  confirmLabel?: string;
  loading?: boolean;
}

const variants = {
  delete: {
    icon: Trash2,
    iconColor: 'text-red-400',
    iconBg: 'bg-red-950/40 border border-red-800/40',
    confirm:
      'text-red-400 border-red-800/60 hover:bg-red-950/40 hover:border-red-700/80 hover:text-white',
  },

  edit: {
    icon: Pencil,
    iconColor: 'text-white',
    iconBg: 'bg-zinc-900 border border-zinc-800',
    confirm:
      'text-white border-zinc-800/80 hover:bg-zinc-950 hover:border-zinc-700',
  },

  warning: {
    icon: AlertTriangle,
    iconColor: 'text-white',
    iconBg: 'bg-zinc-900 border border-zinc-800',
    confirm:
      'text-white border-zinc-800/80 hover:bg-zinc-950 hover:border-zinc-700',
  },
};

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  variant = 'delete',
  confirmLabel,
  loading,
}: ConfirmModalProps) {
  if (!open) return null;

  const v = variants[variant];
  const Icon = v.icon;

  const modal = (
    <div
      className="
        fixed inset-0
        z-[999]
        flex items-center justify-center
        bg-black/80 backdrop-blur-md
        p-4
        animate-fade-in
      "
      onClick={onClose}
    >
      <div
        className="
          w-full max-w-sm
          bg-zinc-950/95
          border border-zinc-800/70
          rounded-2xl
          shadow-2xl
          overflow-hidden
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-5 pt-5 pb-0">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center ${v.iconBg}`}
          >
            <Icon className={`w-5 h-5 ${v.iconColor}`} />
          </div>

          <button onClick={onClose} className="btn-icon">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* CONTENT */}
        <div className="px-5 pt-4 pb-2">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          <p className="text-sm text-zinc-500 mt-1.5 leading-relaxed">
            {description}
          </p>
        </div>

        {/* ACTIONS */}
        <div className="flex items-center justify-end gap-2 px-5 py-4">
          <button onClick={onClose} className="btn-ghost">
            Cancelar
          </button>

          <button
            onClick={onConfirm}
            disabled={loading}
            className={`
              px-5 py-2
              font-medium
              rounded-full
              border
              transition-all duration-200
              text-sm
              ${v.confirm}
              disabled:opacity-40
              disabled:cursor-not-allowed
            `}
          >
            {loading
              ? 'Aguarde...'
              : confirmLabel ||
                (variant === 'delete'
                  ? 'Excluir'
                  : variant === 'edit'
                  ? 'Editar'
                  : 'Confirmar')}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}