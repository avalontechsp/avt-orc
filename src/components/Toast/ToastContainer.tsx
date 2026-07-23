import { useToastStore } from '../../hooks/useToast';
import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react';

const icons = {
  success: CheckCircle,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
};

const base =
  'flex items-center gap-3 px-4 py-3 rounded-2xl border backdrop-blur-md shadow-xl animate-toast-in transition-all duration-200';

const styles = {
  success:
    'bg-zinc-950/90 border-zinc-800/70 text-zinc-200 hover:border-zinc-700',

  error:
    'bg-zinc-950/90 border-red-900/50 text-zinc-200 hover:border-red-700/60',

  info:
    'bg-zinc-950/90 border-zinc-800/70 text-zinc-300 hover:border-zinc-700',

  warning:
    'bg-zinc-950/90 border-zinc-800/70 text-zinc-300 hover:border-zinc-700',
};

const iconColors = {
  success: 'text-zinc-200',
  error: 'text-red-400',
  info: 'text-zinc-400',
  warning: 'text-zinc-400',
};

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => {
        const Icon = icons[toast.type];

        return (
          <div
            key={toast.id}
            className={`${base} ${styles[toast.type]}`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconColors[toast.type]}`} />

            <span className="text-sm flex-1 text-zinc-200">
              {toast.message}
            </span>

            <button
              onClick={() => removeToast(toast.id)}
              className="
                text-zinc-500
                hover:text-white
                transition-opacity
                shrink-0
              "
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}