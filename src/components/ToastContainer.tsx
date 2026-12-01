'use client';

import React from 'react';
import { useToasts } from '@/context/HrisContext';
import { CheckIcon, CloseIcon, WarningIcon } from '@/components/Icons';

export function ToastContainer() {
  const { toasts, dismissToast } = useToasts();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-4 left-3 right-3 sm:left-auto sm:right-4 z-50 flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none no-print"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'error'
            ? 'bg-rose-900 border-rose-700 text-white'
            : toast.tone === 'info'
              ? 'bg-slate-900 border-slate-700 text-white'
              : 'bg-forest-950 border-forest-700 text-white';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-lg border shadow-lg text-xs font-semibold ${toneClasses}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.tone === 'error' ? (
                <WarningIcon className="w-4 h-4 shrink-0 text-rose-200" />
              ) : (
                <CheckIcon className="w-4 h-4 shrink-0 text-emerald-300" />
              )}
              <span className="leading-snug">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
              className="p-2 rounded text-slate-200 hover:text-white hover:bg-white/10 shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
