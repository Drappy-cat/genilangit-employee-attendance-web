'use client';

import React, { useMemo, useState } from 'react';
import { useHris } from '@/context/HrisContext';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { CheckIcon, PlayIcon, PlusIcon } from '@/components/Icons';
import type { PenugasanStatus } from '@/types/hris';

type FilterStatus = 'Semua' | PenugasanStatus;

const FILTER_OPTIONS: FilterStatus[] = [
  'Semua',
  'Belum Dikerjakan',
  'Sedang Dikerjakan',
  'Selesai',
];

export default function PenugasanPage() {
  const { db, openModal, updatePenugasanStatus, showToast } = useHris();
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('Semua');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filteredList = useMemo(() => {
    if (activeFilter === 'Semua') return db.penugasan;
    return db.penugasan.filter((p) => p.status === activeFilter);
  }, [activeFilter, db.penugasan]);

  async function handleStatusChange(penId: number, nextStatus: PenugasanStatus) {
    setBusyId(penId);
    try {
      await updatePenugasanStatus(penId, nextStatus);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status tugas.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Distribusi & Monitoring Tugas
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Penugasan khusus di lapangan (kebersihan jalur, perawatan fasilitas, briefing) dengan pelacakan status pengerjaan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal('penugasan')}
          className="bg-forest-700 hover:bg-forest-800 text-white px-4 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Beri Penugasan Baru</span>
        </button>
      </div>

      <DataViewState>
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter status tugas">
            {FILTER_OPTIONS.map((option) => {
              const selected = activeFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveFilter(option)}
                  className={`px-3.5 min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
                    selected
                      ? 'bg-forest-700 text-white'
                      : 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {filteredList.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200">
              <EmptyState
                title={`Tidak Ada Penugasan "${activeFilter}"`}
                description="Belum ada catatan tugas yang sesuai dengan filter status yang dipilih."
                actionLabel={activeFilter !== 'Semua' ? 'Lihat Semua Tugas' : 'Beri Penugasan Baru'}
                onAction={() =>
                  activeFilter !== 'Semua' ? setActiveFilter('Semua') : openModal('penugasan')
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredList.map((p) => {
                const masterTugas = db.tugas.find((tg) => tg.id === p.tugasId);
                const pet = db.petugas.find((pt) => pt.id === p.petugasId);

                const prioBadgeClass =
                  masterTugas?.prioritas === 'Tinggi'
                    ? 'bg-rose-100 text-rose-900'
                    : masterTugas?.prioritas === 'Sedang'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-slate-200 text-slate-800';

                const cardTone =
                  p.status === 'Sedang Dikerjakan'
                    ? 'border-amber-300 bg-amber-50/40'
                    : p.status === 'Selesai'
                      ? 'border-emerald-300 bg-emerald-50/30'
                      : 'border-slate-200 bg-white';

                return (
                  <article
                    key={p.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between space-y-4 ${cardTone}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-1 rounded text-[11px] font-bold ${prioBadgeClass}`}>
                          {masterTugas?.prioritas === 'Tinggi'
                            ? 'Prioritas Tinggi'
                            : masterTugas?.prioritas ?? 'Sedang'}
                        </span>
                        <span className="text-xs font-mono text-slate-600 font-semibold">
                          {p.tanggal}
                        </span>
                      </div>

                      <h2 className="font-bold text-slate-900 text-sm mt-3">
                        {masterTugas?.nama ?? '-'}
                      </h2>
                      <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                        {p.ket || masterTugas?.deskripsi || '-'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-600 block">Petugas:</span>
                        <span className="font-bold text-slate-900 truncate block">
                          {pet?.nama ?? '-'}
                        </span>
                      </div>
                      <div className="shrink-0">
                        {p.status === 'Belum Dikerjakan' ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleStatusChange(p.id, 'Sedang Dikerjakan')}
                            className="inline-flex items-center gap-1.5 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs px-3 min-h-[40px] rounded-lg transition-colors"
                          >
                            <PlayIcon className="w-3.5 h-3.5" />
                            <span>Mulai</span>
                          </button>
                        ) : p.status === 'Sedang Dikerjakan' ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleStatusChange(p.id, 'Selesai')}
                            className="inline-flex items-center gap-1.5 bg-forest-700 hover:bg-forest-800 text-white font-bold text-xs px-3 min-h-[40px] rounded-lg transition-colors"
                          >
                            <CheckIcon className="w-4 h-4" />
                            <span>Selesaikan</span>
                          </button>
                        ) : (
                          <span className="text-emerald-900 font-bold text-xs inline-flex items-center gap-1 bg-emerald-100 px-2.5 py-1.5 rounded-md">
                            <CheckIcon className="w-3.5 h-3.5" />
                            <span>Tuntas</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </DataViewState>
    </div>
  );
}
