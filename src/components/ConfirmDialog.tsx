'use client';

import React, { useEffect, useId, useState } from 'react';
import { useHris, useHrisOverlay } from '@/context/HrisContext';

export function ConfirmDialog() {
  const { closeConfirm, showToast } = useHris();
  const { confirmDialog } = useHrisOverlay();
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!confirmDialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        closeConfirm();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirmDialog, closeConfirm, submitting]);

  if (!confirmDialog) return null;

  async function handleConfirm() {
    if (!confirmDialog) return;
    setSubmitting(true);
    try {
      await confirmDialog.onConfirm();
      closeConfirm();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Operasi gagal dijalankan.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4 no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) closeConfirm();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="bg-white dark:bg-[#102017] rounded-xl border border-slate-200 dark:border-[#528066] shadow-xl max-w-md w-full p-6 space-y-4"
      >
        <h2 id={titleId} className="text-base font-bold text-slate-900 dark:text-[#F1F5F3]">
          {confirmDialog.title}
        </h2>
        <p id={descId} className="text-sm text-slate-600 dark:text-[#B7C9BE] leading-relaxed">
          {confirmDialog.message}
        </p>
        <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-slate-100 dark:border-[#234230]">
          <button
            type="button"
            disabled={submitting}
            onClick={closeConfirm}
            className="w-full sm:w-auto px-4 min-h-[44px] rounded-lg bg-slate-100 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-transparent dark:border-[#528066] text-xs font-bold hover:bg-slate-200 dark:hover:bg-[#1E3A2A] transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleConfirm()}
            className={`w-full sm:w-auto px-4 min-h-[44px] rounded-lg text-white text-xs font-bold transition-colors ${
              confirmDialog.destructive
                ? 'bg-rose-700 hover:bg-rose-800'
                : 'bg-forest-700 hover:bg-forest-800'
            }`}
          >
            {submitting ? 'Memproses...' : confirmDialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
