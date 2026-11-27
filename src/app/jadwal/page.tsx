'use client';

import React, { useMemo, useState } from 'react';
import { useHris } from '@/context/HrisContext';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { CalendarIcon, DownloadIcon, TrashIcon } from '@/components/Icons';

export default function JadwalPage() {
  const { db, lookups, todayIso, openModal, deleteJadwal, exportCsv } = useHris();
  const [filterTanggal, setFilterTanggal] = useState<string>('');

  const filteredJadwal = useMemo(() => {
    const list = filterTanggal
      ? db.jadwal.filter((j) => j.tanggal === filterTanggal)
      : db.jadwal;
    return [...list].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id);
  }, [db.jadwal, filterTanggal]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230]">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            Manajemen Penjadwalan Kerja
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5">
            Penetapan jadwal harian petugas dengan validasi pencegah jadwal bentrok pada shift dan tanggal yang sama.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportCsv('jadwal')}
            className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <DownloadIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC]" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('jadwal')}
            className="bg-forest-700 hover:bg-forest-800 text-white px-4 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <CalendarIcon className="w-4 h-4" />
            <span>Buat Jadwal Baru</span>
          </button>
        </div>
      </div>

      <DataViewState>
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="filter-jadwal-tanggal"
                className="text-xs font-bold text-slate-700 dark:text-[#F1F5F3] uppercase"
              >
                Pilih Tanggal:
              </label>
              <input
                id="filter-jadwal-tanggal"
                type="date"
                value={filterTanggal}
                onChange={(e) => setFilterTanggal(e.target.value)}
                className="border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-xs font-semibold text-slate-900 dark:text-[#F1F5F3]"
              />
              <button
                type="button"
                onClick={() => setFilterTanggal(todayIso)}
                className="bg-slate-100 dark:bg-[#162B1F] hover:bg-slate-200 dark:hover:bg-[#1E3A2A] text-slate-800 dark:text-[#F1F5F3] border border-transparent dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-xs font-bold transition-colors"
              >
                Hari Ini
              </button>
              {filterTanggal && (
                <button
                  type="button"
                  onClick={() => setFilterTanggal('')}
                  className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-xs font-bold transition-colors"
                >
                  Tampilkan Semua
                </button>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-[#B7C9BE] font-medium">
              Sistem otomatis memblokir jadwal ganda pada petugas, tanggal, dan shift yang sama.
            </p>
          </div>

          <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] overflow-hidden">
            {filteredJadwal.length === 0 ? (
              <EmptyState
                title={
                  filterTanggal
                    ? `Tidak Ada Jadwal pada ${filterTanggal}`
                    : 'Belum Ada Jadwal Kerja'
                }
                description="Tambahkan jadwal baru atau tampilkan seluruh tanggal untuk melihat daftar penugasan shift."
                actionLabel={filterTanggal ? 'Tampilkan Semua Tanggal' : 'Buat Jadwal Baru'}
                onAction={() => (filterTanggal ? setFilterTanggal('') : openModal('jadwal'))}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-[#162B1F] text-slate-700 dark:text-[#B7C9BE] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-[#234230]">
                    <tr>
                      <th className="py-3.5 px-4">ID</th>
                      <th className="py-3.5 px-4">Tanggal Kerja</th>
                      <th className="py-3.5 px-4">Nama Petugas</th>
                      <th className="py-3.5 px-4">Shift & Jam</th>
                      <th className="py-3.5 px-4">Status Absensi</th>
                      <th className="py-3.5 px-4">Keterangan</th>
                      <th className="py-3.5 px-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#234230]">
                    {filteredJadwal.map((j) => {
                      const pet = lookups.petugasById.get(j.petugasId);
                      const jab = pet ? lookups.jabatanById.get(pet.jabatanId)?.nama ?? '-' : '-';
                      const shf = lookups.shiftById.get(j.shiftId);
                      const abs = lookups.absensiByJadwalId.get(j.id);

                      return (
                        <tr
                          key={j.id}
                          className="hover:bg-slate-50 dark:hover:bg-[#162B1F]/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-[#B7C9BE] font-bold tabular-nums">
                            {j.id}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 dark:text-[#F1F5F3] tabular-nums">
                            {j.tanggal}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                              {pet?.nama ?? '-'}
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-[#B7C9BE]">
                              {jab}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-forest-900 dark:text-[#86EFAC]">
                              {shf?.nama ?? '-'}
                            </span>{' '}
                            <span className="text-slate-600 dark:text-[#B7C9BE] font-mono tabular-nums">
                              ({shf?.mulai ?? ''} - {shf?.selesai ?? ''})
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {!abs ? (
                              <button
                                type="button"
                                onClick={() => openModal('absensi', j.id)}
                                className="px-2.5 py-1 rounded bg-amber-100 dark:bg-[#2E1E08] hover:bg-amber-200 dark:hover:bg-amber-900/70 text-amber-900 dark:text-[#FDE68A] font-bold text-[11px] transition-colors"
                              >
                                Catat Absen
                              </button>
                            ) : abs.status === 'Hadir' ? (
                              <span className="inline-block bg-emerald-100 dark:bg-[#0A3622] text-emerald-900 dark:text-[#A7F3D0] px-2.5 py-1 rounded font-bold text-[11px]">
                                Hadir
                              </span>
                            ) : abs.status === 'Izin' ? (
                              <span className="inline-block bg-blue-100 dark:bg-[#122647] text-blue-900 dark:text-[#BFDBFE] px-2.5 py-1 rounded font-bold text-[11px]">
                                Izin
                              </span>
                            ) : (
                              <span className="inline-block bg-rose-100 dark:bg-[#3B0D18] text-rose-900 dark:text-[#FECDD3] px-2.5 py-1 rounded font-bold text-[11px]">
                                Sakit
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 dark:text-[#B7C9BE]">
                            {j.ket || '-'}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => deleteJadwal(j.id)}
                              aria-label={`Hapus jadwal ${pet?.nama ?? ''} tanggal ${j.tanggal}`}
                              title="Hapus jadwal"
                              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg text-rose-700 dark:text-[#FECDD3] hover:bg-rose-50 dark:hover:bg-[#3B0D18] border border-transparent hover:border-rose-200 dark:hover:border-rose-700 transition-colors"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </DataViewState>
    </div>
  );
}
