import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import type { ToastMessage } from '../../types/photobooth';

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-5 top-18 z-50 flex flex-col gap-2">
      {toasts.map((toast) => {
        const styleMap = {
          success: 'border-emerald-200 bg-white/95 text-emerald-800',
          info: 'border-violet-200 bg-white/95 text-violet-800',
          error: 'border-rose-200 bg-white/95 text-rose-700',
        }[toast.type];

        const Icon = {
          success: CheckCircle2,
          info: Info,
          error: AlertTriangle,
        }[toast.type];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-bold shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-md transition-all ${styleMap}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
