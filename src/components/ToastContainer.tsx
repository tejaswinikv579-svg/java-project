import { AlertTriangleIcon, CheckCircleIcon, CloseIcon } from './Icons';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-xl border border-[#5c72d7]/35 border-l-4 bg-[#0f1a38]/95 px-4 py-3 text-[#e8eefc] shadow-[0_12px_32px_rgba(3,7,22,0.75)] backdrop-blur-md transition-all duration-200 ${
            toast.type === 'success'
              ? 'border-l-[#22c55e]'
              : 'border-l-red-500'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5 text-[#22c55e]" />
          ) : (
            <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          )}
          <p className="flex-1 text-xs sm:text-sm leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-1 text-[#8fa0c4] hover:bg-white/10 hover:text-[#e8eefc] transition-colors"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
