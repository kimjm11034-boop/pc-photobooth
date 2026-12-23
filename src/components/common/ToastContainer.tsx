import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import type { ToastMessage } from '../../types/photobooth';

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-50 flex flex-col gap-2.5">
      {toasts.map((toast) => {
        const styleMap = {
          success: 'border-emerald-500/40 bg-zinc-900/95 text-emerald-200',
          info: 'border-violet-500/40 bg-zinc-900/95 text-violet-200',
          error: 'border-rose-500/40 bg-zinc-900/95 text-rose-200',
        }[toast.type];

        const Icon = {
          success: CheckCircle2,
          info: Info,
          error: AlertTriangle,
        }[toast.type];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md transition-all ${styleMap}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
