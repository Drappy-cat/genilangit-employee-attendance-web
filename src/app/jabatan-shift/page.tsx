'use client';

import React from 'react';
import { useHris } from '@/context/HrisContext';
import { computeShiftDurationLabel } from '@/lib/hris-logic';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { BriefcaseIcon, ClockIcon, PlusIcon } from '@/components/Icons';

export default function JabatanShiftPage() {
  const { db, openModal } = useHris();

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#e2e7e2] dark:border-[#234230]">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
          Master Jabatan & Jam Shift
        </h1>
        <p className="text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5">
          Struktur organisasi divisi kerja dan regulasi jam shift operasional di Wisata Alam Genilangit.
        </p>
      </div>

      <DataViewState>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#234230]">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-forest-50 dark:bg-[#0A3622] text-forest-800 dark:text-[#A7F3D0] flex items-center justify-center">
                  <BriefcaseIcon className="w-4 h-4" />
                </span>
                <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm">
                  Daftar Master Jabatan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openModal('jabatan')}
                className="inline-flex items-center gap-1.5 text-xs bg-forest-700 hover:bg-forest-800 text-white font-semibold px-3 min-h-[40px] rounded-lg transition-colors"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Tambah Jabatan</span>
              </button>
            </div>

            {db.jabatan.length === 0 ? (
              <EmptyState
                title="Belum Ada Data Jabatan"
                description="Tambahkan master jabatan operasional untuk mengelompokkan tugas staf."
                actionLabel="Tambah Jabatan Pertama"
                onAction={() => openModal('jabatan')}
              />
            ) : (
              <div className="space-y-3">
                {db.jabatan.map((j) => {
                  const members = db.petugas.filter(
                    (p) => p.jabatanId === j.id && p.status === 'Aktif'
                  );
                  return (
                    <div
                      key={j.id}
                      className="p-3.5 bg-[#fafbfa] dark:bg-[#162B1F] rounded-lg border border-slate-200 dark:border-[#234230] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h3 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-xs">
                            {j.nama}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-[#B7C9BE] leading-relaxed">
                            {j.deskripsi || 'Belum ada deskripsi tugas pokok.'}
                          </p>
                        </div>
                        <span className="bg-forest-100 dark:bg-[#0A3622] text-forest-900 dark:text-[#A7F3D0] text-[11px] font-bold px-2.5 py-1 rounded whitespace-nowrap shrink-0 tabular-nums">
                          {members.length} Staf
                        </span>
                      </div>
                      {members.length > 0 && (
                        <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] pt-1.5 border-t border-slate-200/70 dark:border-[#234230]">
                          Personel: {members.map((m) => m.nama).join(', ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#234230]">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-[#122647] text-sky-800 dark:text-[#BFDBFE] flex items-center justify-center">
                  <ClockIcon className="w-4 h-4" />
                </span>
                <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm">
                  Daftar Shift Kerja Operasional
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openModal('shift')}
                className="inline-flex items-center gap-1.5 text-xs bg-forest-700 hover:bg-forest-800 text-white font-semibold px-3 min-h-[40px] rounded-lg transition-colors"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Tambah Shift</span>
              </button>
            </div>

            {db.shift.length === 0 ? (
              <EmptyState
                title="Belum Ada Shift Terdaftar"
                description="Tambahkan shift kerja operasional untuk mulai menjadwalkan petugas."
                actionLabel="Tambah Shift Pertama"
                onAction={() => openModal('shift')}
              />
            ) : (
              <div className="space-y-3">
                {db.shift.map((s) => {
                  const duration = computeShiftDurationLabel(s.mulai, s.selesai);
                  return (
                    <div
                      key={s.id}
                      className="p-3.5 bg-[#fafbfa] dark:bg-[#162B1F] rounded-lg border border-slate-200 dark:border-[#234230] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-sky-100 dark:bg-[#122647] text-sky-800 dark:text-[#BFDBFE] flex items-center justify-center shrink-0">
                          <ClockIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-xs">
                            {s.nama}
                          </h3>
                          <p className="text-xs text-slate-700 dark:text-[#B7C9BE] font-mono font-semibold mt-0.5 tabular-nums">
                            {s.mulai} s/d {s.selesai} WIB
                          </p>
                        </div>
                      </div>
                      <span className="bg-sky-100 dark:bg-[#122647] text-sky-900 dark:text-[#BFDBFE] text-[11px] font-bold px-2.5 py-1 rounded tabular-nums">
                        {duration}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </DataViewState>
    </div>
  );
}
