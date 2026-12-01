'use client';

import React, { useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useHris } from '@/context/HrisContext';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { AssignmentStatusBadge, PriorityBadge } from '@/components/StatusBadges';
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
  const { session } = useAuth();
  const { db, lookups, openModal, updatePenugasanStatus, showToast } = useHris();
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('Semua');
  const [busyId, setBusyId] = useState<number | null>(null);

  const isEmployee = session?.role === 'karyawan';

  const scopedList = useMemo(() => {
    if (session?.role !== 'karyawan') return db.penugasan;
    return db.penugasan.filter((p) => p.petugasId === session.petugasId);
  }, [db.penugasan, session]);

  const counts = useMemo(() => {
    const map: Record<FilterStatus, number> = {
      Semua: scopedList.length,
      'Belum Dikerjakan': 0,
      'Sedang Dikerjakan': 0,
      Selesai: 0,
    };
    for (const p of scopedList) {
      map[p.status]++;
    }
    return map;
  }, [scopedList]);

  const completionPct = scopedList.length
    ? Math.round((counts.Selesai / scopedList.length) * 100)
    : 0;

  const filteredList = useMemo(() => {
    if (activeFilter === 'Semua') return scopedList;
    return scopedList.filter((p) => p.status === activeFilter);
  }, [activeFilter, scopedList]);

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
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            {isEmployee ? 'Tugas Lapangan Saya' : 'Distribusi & Monitoring Tugas'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5 tabular-nums">
            {counts.Selesai} dari {counts.Semua} penugasan lapangan telah diselesaikan ({completionPct}%).
          </p>
        </div>
        {!isEmployee && (
          <button
            type="button"
            onClick={() => openModal('penugasan')}
            className="w-full sm:w-auto bg-forest-700 hover:bg-forest-800 text-white px-4 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Beri Penugasan Baru</span>
          </button>
        )}
      </div>

      <DataViewState>
        <div className="space-y-5 sm:space-y-6">
          {isEmployee && (
            <div className="bg-slate-50 dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] text-slate-700 dark:text-[#B7C9BE] rounded-xl px-4 py-3 text-xs leading-relaxed">
              <strong className="text-slate-900 dark:text-[#F1F5F3]">Mode Baca Saja:</strong>{' '}
              Daftar tugas ditampilkan agar petugas mengetahui pekerjaan lapangan. Perubahan status atau penugasan baru hanya dapat dilakukan oleh Admin SDM.
            </div>
          )}

          <div className="bg-white dark:bg-[#102017] p-3.5 sm:p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div
              className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto"
              role="group"
              aria-label="Filter status tugas"
            >
              {FILTER_OPTIONS.map((option) => {
                const selected = activeFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveFilter(option)}
                    className={`px-3 sm:px-3.5 min-h-[44px] rounded-lg text-xs font-bold transition-colors tabular-nums ${
                      selected
                        ? 'bg-forest-700 text-white'
                        : 'bg-slate-50 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] hover:bg-slate-100 dark:hover:bg-[#1E3A2A]'
                    }`}
                  >
                    {option} ({counts[option]})
                  </button>
                );
              })}
            </div>

            <div className="w-full lg:w-64 space-y-1">
              <div className="flex justify-between text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] tabular-nums">
                <span>Progres Penyelesaian</span>
                <span>{completionPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#162B1F] overflow-hidden">
                <div
                  className="h-full bg-forest-700 dark:bg-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>

          {filteredList.length === 0 ? (
            <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230]">
              <EmptyState
                title={`Tidak Ada Penugasan "${activeFilter}"`}
                description={
                  isEmployee
                    ? 'Belum ada tugas lapangan untuk Anda pada status yang dipilih.'
                    : 'Belum ada catatan tugas yang sesuai dengan filter status yang dipilih.'
                }
                actionLabel={
                  activeFilter !== 'Semua'
                    ? 'Lihat Semua Tugas'
                    : isEmployee
                      ? undefined
                      : 'Beri Penugasan Baru'
                }
                onAction={
                  activeFilter !== 'Semua'
                    ? () => setActiveFilter('Semua')
                    : isEmployee
                      ? undefined
                      : () => openModal('penugasan')
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredList.map((p) => {
                const masterTugas = lookups.tugasById.get(p.tugasId);
                const pet = lookups.petugasById.get(p.petugasId);

                const cardTone =
                  p.status === 'Sedang Dikerjakan'
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-[#1D1B10]'
                    : p.status === 'Selesai'
                      ? 'border-emerald-300 dark:border-[#2F6143] bg-emerald-50/30 dark:bg-[#0D2116]'
                      : 'border-[#e2e7e2] dark:border-[#234230] bg-white dark:bg-[#102017]';

                return (
                  <article
                    key={p.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between space-y-4 ${cardTone}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <PriorityBadge prioritas={masterTugas?.prioritas} verbose />
                        <span className="text-xs font-mono text-slate-600 dark:text-[#B7C9BE] font-semibold tabular-nums">
                          {p.tanggal}
                        </span>
                      </div>

                      <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm mt-3">
                        {masterTugas?.nama ?? '-'}
                      </h2>
                      <p className="text-xs text-slate-700 dark:text-[#B7C9BE] mt-1 leading-relaxed">
                        {p.ket || masterTugas?.deskripsi || '-'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-[#234230] flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-600 dark:text-[#B7C9BE] block">
                          Petugas:
                        </span>
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F3] truncate block">
                          {pet?.nama ?? '-'}
                        </span>
                      </div>
                      <div className="shrink-0">
                        {isEmployee ? (
                          <AssignmentStatusBadge status={p.status} />
                        ) : p.status === 'Belum Dikerjakan' ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleStatusChange(p.id, 'Sedang Dikerjakan')}
                            className="inline-flex items-center gap-1.5 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs px-3.5 min-h-[44px] rounded-lg transition-colors"
                          >
                            <PlayIcon className="w-3.5 h-3.5" />
                            <span>Mulai</span>
                          </button>
                        ) : p.status === 'Sedang Dikerjakan' ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleStatusChange(p.id, 'Selesai')}
                            className="inline-flex items-center gap-1.5 bg-forest-700 hover:bg-forest-800 text-white font-bold text-xs px-3.5 min-h-[44px] rounded-lg transition-colors"
                          >
                            <CheckIcon className="w-4 h-4" />
                            <span>Selesaikan</span>
                          </button>
                        ) : (
                          <AssignmentStatusBadge status="Selesai" />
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
