'use client';

import React, { useState } from 'react';
import { useHris } from '@/context/HrisContext';
import { DatabaseIcon, RefreshIcon, WarningIcon } from '@/components/Icons';

export function DataViewState({ children }: { children: React.ReactNode }) {
  const { isLoading, error, isEmptyCloud, refreshData, seedCloudFromDefault, openModal, showToast } =
    useHris();
  const [seeding, setSeeding] = useState(false);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="space-y-5"
      >
        <p className="text-xs font-semibold text-slate-700">
          Memuat data operasional GENILANGIT HRIS...
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 h-36 rounded-xl bg-slate-200/70 border border-[#e2e7e2]" />
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-36 rounded-xl bg-white border border-[#e2e7e2]" />
            <div className="h-36 rounded-xl bg-white border border-[#e2e7e2]" />
            <div className="h-36 rounded-xl bg-white border border-[#e2e7e2]" />
          </div>
        </div>
        <div className="h-72 rounded-xl bg-white border border-[#e2e7e2]" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="bg-rose-50 border border-rose-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <WarningIcon className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-rose-900">
              Gagal Memuat Data Basis Data
            </h2>
            <p className="text-xs text-rose-800 leading-relaxed">{error}</p>
            <p className="text-xs text-rose-700">
              Periksa kredensial Supabase di `.env.local` atau pastikan skema tabel pada `supabase/schema.sql` sudah dijalankan.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refreshData()}
          className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold transition-colors"
        >
          <RefreshIcon className="w-4 h-4" />
          <span>Muat Ulang Data</span>
        </button>
      </div>
    );
  }

  async function handleSeed() {
    setSeeding(true);
    try {
      await seedCloudFromDefault();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengisi data awal Supabase.';
      showToast(msg, 'error');
    } finally {
      setSeeding(false);
    }
  }

  return (
    <>
      {isEmptyCloud && (
        <div className="mb-6 bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
          <div className="flex items-start gap-3">
            <DatabaseIcon className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                Basis Data Supabase Masih Kosong
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                Muat data bawaan dari GENILANGIT_HRIS.accdb atau unggah file snapshot JSON hasil ekspor Access.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="px-3.5 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold transition-colors"
            >
              {seeding ? 'Mengisi Data...' : 'Muat Data Awal (12 Petugas)'}
            </button>
            <button
              type="button"
              onClick={() => openModal('access-sync')}
              className="px-3.5 min-h-[44px] rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold transition-colors"
            >
              Impor dari Access JSON
            </button>
          </div>
        </div>
      )}
      {children}
    </>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-10 px-4 text-center space-y-3">
      <p className="text-sm font-bold text-slate-900">{title}</p>
      <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
