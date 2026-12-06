import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useWorkspace();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'info'
              ? Info
              : CheckCircle2; // success
        const accentStyle =
          toast.type === 'error'
            ? 'border-[var(--accent)] sf-text-crimson'
            : toast.type === 'info'
              ? 'border-taupe sf-text-taupe'
              : 'border-[var(--border-strong)] sf-text-slate'; // success

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border bg-surface/95 backdrop-blur-md px-3.5 py-2.5 shadow-lg text-sm ${accentStyle}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1 text-ink text-xs font-medium">
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-ink-muted hover:text-ink transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
