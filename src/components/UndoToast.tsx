import React from 'react';
import { RotateCcw, X } from 'lucide-react';

interface UndoToastProps {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export const UndoToast: React.FC<UndoToastProps> = ({ message, onUndo, onDismiss }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-4 z-50 flex items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg lg:bottom-6"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-teal-500 whitespace-nowrap"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        復原
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="關閉通知"
        className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
