'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useHris } from '@/context/HrisContext';
import { buildWeekDateRange, getRelativeDateStr } from '@/lib/hris-logic';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { AttendanceStatusBadge } from '@/components/StatusBadges';
import { CalendarIcon, DownloadIcon, TrashIcon, WarningIcon } from '@/components/Icons';

function shiftIsoDate(isoDate: string, offsetDays: number): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return getRelativeDateStr(offsetDays, new Date(y, m - 1, d));
}

function formatDayShort(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export default function JadwalPage() {
  const { session } = useAuth();
  const {
    db,
    lookups,
    todayIso,
    openModal,
    deleteJadwal,
    exportCsv,
    copySchedulesFromDate,
  } = useHris();

  const isEmployee = session?.role === 'karyawan';

  const [viewMode, setViewMode] = useState<'list' | 'roster'>('list');
  const [filterTanggal, setFilterTanggal] = useState<string>('');
  const [rosterAnchor, setRosterAnchor] = useState<string>('');
  const [copyPanelOpen, setCopyPanelOpen] = useState(false);
  const [copySourceDate, setCopySourceDate] = useState<string>('');
  const [copyTargetDate, setCopyTargetDate] = useState<string>('');
  const [copying, setCopying] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const effectiveRosterStart = rosterAnchor || todayIso;
  const effectiveSourceDate = copySourceDate || shiftIsoDate(todayIso, -1);
  const effectiveTargetDate = copyTargetDate || todayIso;

  const scopedJadwal = useMemo(() => {
    if (session?.role !== 'karyawan') return db.jadwal;
    return db.jadwal.filter((j) => j.petugasId === session.petugasId);
  }, [db.jadwal, session]);

  const filteredJadwal = useMemo(() => {
    const list = filterTanggal
      ? scopedJadwal.filter((j) => j.tanggal === filterTanggal)
      : scopedJadwal;
    return [...list].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id);
  }, [filterTanggal, scopedJadwal]);

  const weekDates = useMemo(
    () => buildWeekDateRange(effectiveRosterStart, 7),
    [effectiveRosterStart]
  );

  const jadwalByDate = useMemo(() => {
    const map = new Map<string, typeof scopedJadwal>();
    for (const j of scopedJadwal) {
      const existing = map.get(j.tanggal);
      if (existing) {
        existing.push(j);
      } else {
        map.set(j.tanggal, [j]);
      }
    }
    return map;
  }, [scopedJadwal]);

  async function handleCopySchedules(e: React.FormEvent) {
    e.preventDefault();
    setCopying(true);
    setCopyError(null);
    try {
      await copySchedulesFromDate(effectiveSourceDate, effectiveTargetDate);
      setCopyPanelOpen(false);
    } catch (err) {
      setCopyError(err instanceof Error ? err.message : 'Gagal menyalin jadwal.');
    } finally {
      setCopying(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            {isEmployee ? 'Jadwal Kerja Saya' : 'Manajemen Penjadwalan Kerja'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5">
            {isEmployee
              ? 'Daftar jadwal shift kerja yang ditetapkan untuk Anda beserta status kehadirannya.'
              : 'Atur jadwal harian, tampilan mingguan (7 hari), salin jadwal, serta cegah jadwal ganda.'}
          </p>
        </div>
        {!isEmployee && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportCsv('jadwal')}
              className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
            >
              <DownloadIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC] shrink-0" />
              <span>Unduh Excel (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => openModal('jadwal')}
              className="bg-forest-700 hover:bg-forest-800 text-white px-3.5 sm:px-4 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
            >
              <CalendarIcon className="w-4 h-4 shrink-0" />
              <span>Buat Jadwal</span>
            </button>
          </div>
        )}
      </div>

      <DataViewState>
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#102017] p-3.5 sm:p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div
                className="grid grid-cols-2 sm:flex sm:items-center gap-2"
                role="group"
                aria-label="Mode tampilan jadwal"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={`px-3.5 min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
                    viewMode === 'list'
                      ? 'bg-forest-950 dark:bg-forest-700 text-white'
                      : 'bg-slate-50 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066]'
                  }`}
                >
                  Daftar Jadwal
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'roster'}
                  onClick={() => setViewMode('roster')}
                  className={`px-3.5 min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
                    viewMode === 'roster'
                      ? 'bg-forest-950 dark:bg-forest-700 text-white'
                      : 'bg-slate-50 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066]'
                  }`}
                >
                  Tampilan Mingguan
                </button>
              </div>

              {viewMode === 'list' ? (
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
                  <label htmlFor="filter-jadwal-tanggal" className="sr-only">
                    Filter tanggal jadwal
                  </label>
                  <input
                    id="filter-jadwal-tanggal"
                    type="date"
                    value={filterTanggal}
                    onChange={(e) => setFilterTanggal(e.target.value)}
                    className="w-full sm:w-auto border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-base sm:text-xs font-semibold text-slate-900 dark:text-[#F1F5F3]"
                  />
                  <div className="grid grid-cols-2 sm:flex gap-2">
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
                        Semua Tanggal
                      </button>
                    )}
                    {!isEmployee && (
                      <button
                        type="button"
                        aria-expanded={copyPanelOpen}
                        onClick={() => {
                          setCopyPanelOpen((prev) => !prev);
                          setCopyError(null);
                        }}
                        className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-forest-800 dark:text-[#86EFAC] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-xs font-bold transition-colors col-span-2 sm:col-span-1"
                      >
                        Salin Jadwal
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="grid grid-cols-3 sm:flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setRosterAnchor(shiftIsoDate(effectiveRosterStart, -7))
                      }
                      className="px-3 min-h-[44px] rounded-lg bg-slate-100 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-transparent dark:border-[#528066] text-xs font-bold"
                    >
                      -7 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => setRosterAnchor(todayIso)}
                      className="px-3 min-h-[44px] rounded-lg bg-slate-100 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-transparent dark:border-[#528066] text-xs font-bold"
                    >
                      Minggu Ini
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRosterAnchor(shiftIsoDate(effectiveRosterStart, 7))
                      }
                      className="px-3 min-h-[44px] rounded-lg bg-slate-100 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-transparent dark:border-[#528066] text-xs font-bold"
                    >
                      +7 Hari
                    </button>
                  </div>
                  {!isEmployee && (
                    <button
                      type="button"
                      aria-expanded={copyPanelOpen}
                      onClick={() => {
                        setCopyPanelOpen((prev) => !prev);
                        setCopyError(null);
                      }}
                      className="px-3.5 min-h-[44px] rounded-lg bg-white dark:bg-[#102017] text-forest-800 dark:text-[#86EFAC] border border-slate-300 dark:border-[#528066] text-xs font-bold"
                    >
                      Salin Jadwal
                    </button>
                  )}
                </div>
              )}
            </div>

            {copyPanelOpen && !isEmployee && (
              <form
                onSubmit={(e) => void handleCopySchedules(e)}
                className="pt-3 border-t border-slate-100 dark:border-[#234230] space-y-3"
              >
                {copyError && (
                  <div
                    role="alert"
                    className="bg-rose-50 dark:bg-[#3B0D18] border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-[#FECDD3] px-3 py-2 rounded-lg text-xs font-semibold flex items-start gap-2"
                  >
                    <WarningIcon className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{copyError}</span>
                  </div>
                )}
                <p className="text-xs text-slate-600 dark:text-[#B7C9BE]">
                  Pilih tanggal asal dan tanggal tujuan. Petugas yang sudah punya jadwal di tanggal tujuan otomatis dilewati agar tidak ganda.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                  <div>
                    <label
                      htmlFor="copy-source-date"
                      className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1 uppercase"
                    >
                      Salin Dari Tanggal
                    </label>
                    <input
                      id="copy-source-date"
                      type="date"
                      required
                      value={effectiveSourceDate}
                      onChange={(e) => setCopySourceDate(e.target.value)}
                      className="w-full border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="copy-target-date"
                      className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1 uppercase"
                    >
                      Ke Tanggal Tujuan
                    </label>
                    <input
                      id="copy-target-date"
                      type="date"
                      required
                      value={effectiveTargetDate}
                      onChange={(e) => setCopyTargetDate(e.target.value)}
                      className="w-full border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={copying}
                    className="w-full min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
                  >
                    {copying ? 'Menyalin Jadwal...' : 'Terapkan Salin Jadwal'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {viewMode === 'roster' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
              {weekDates.map((dateIso) => {
                const dayRows = jadwalByDate.get(dateIso) ?? [];
                const isToday = dateIso === todayIso;
                return (
                  <section
                    key={dateIso}
                    className={`rounded-xl border p-3 space-y-2.5 ${
                      isToday
                        ? 'bg-emerald-50/50 dark:bg-[#123320]/60 border-forest-700 dark:border-[#4ADE80]'
                        : 'bg-white dark:bg-[#102017] border-[#e2e7e2] dark:border-[#234230]'
                    }`}
                  >
                    <header className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-[#234230]">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-[#F1F5F3]">
                          {formatDayShort(dateIso)}
                        </p>
                        <p className="text-[11px] font-mono text-slate-600 dark:text-[#B7C9BE] tabular-nums">
                          {dateIso}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] text-[11px] font-bold tabular-nums">
                        {dayRows.length}
                      </span>
                    </header>

                    {dayRows.length === 0 ? (
                      <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] py-2">
                        Kosong
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {dayRows.map((j) => {
                          const pet = lookups.petugasById.get(j.petugasId);
                          const shf = lookups.shiftById.get(j.shiftId);
                          const abs = lookups.absensiByJadwalId.get(j.id);
                          return (
                            <div
                              key={j.id}
                              className="p-2.5 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] space-y-1.5 text-[11px]"
                            >
                              <p className="font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                                {pet?.nama ?? '-'}
                              </p>
                              <p className="text-forest-900 dark:text-[#86EFAC] font-semibold tabular-nums">
                                {shf?.nama ?? '-'} ({shf?.mulai ?? ''})
                              </p>
                              {abs ? (
                                <AttendanceStatusBadge status={abs.status} />
                              ) : (
                                <span className="inline-block bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A] px-2 py-0.5 rounded font-bold">
                                  Belum Absen
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] overflow-hidden">
              {filteredJadwal.length === 0 ? (
                <EmptyState
                  title={
                    filterTanggal
                      ? `Tidak Ada Jadwal pada ${filterTanggal}`
                      : 'Belum Ada Jadwal Kerja'
                  }
                  description={
                    isEmployee
                      ? 'Belum ada jadwal kerja yang terdaftar untuk Anda pada filter ini.'
                      : 'Tambahkan jadwal baru atau tampilkan seluruh tanggal untuk melihat daftar penugasan shift.'
                  }
                  actionLabel={
                    filterTanggal
                      ? 'Tampilkan Semua Tanggal'
                      : isEmployee
                        ? undefined
                        : 'Buat Jadwal Baru'
                  }
                  onAction={
                    filterTanggal
                      ? () => setFilterTanggal('')
                      : isEmployee
                        ? undefined
                        : () => openModal('jadwal')
                  }
                />
              ) : (
                <>
                  <div className="md:hidden divide-y divide-slate-100 dark:divide-[#234230]">
                    {filteredJadwal.map((j) => {
                      const pet = lookups.petugasById.get(j.petugasId);
                      const jab = pet
                        ? lookups.jabatanById.get(pet.jabatanId)?.nama ?? '-'
                        : '-';
                      const shf = lookups.shiftById.get(j.shiftId);
                      const abs = lookups.absensiByJadwalId.get(j.id);

                      return (
                        <div key={j.id} className="p-4 space-y-3 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm truncate">
                                {pet?.nama ?? '-'}
                              </p>
                              <p className="text-slate-600 dark:text-[#B7C9BE]">
                                {jab} | ID #{j.id}
                              </p>
                            </div>
                            <span className="font-mono font-bold text-slate-900 dark:text-[#F1F5F3] bg-slate-100 dark:bg-[#162B1F] px-2.5 py-1 rounded tabular-nums shrink-0">
                              {j.tanggal}
                            </span>
                          </div>

                          <div className="bg-[#fafbfa] dark:bg-[#162B1F] p-2.5 rounded-lg border border-slate-100 dark:border-[#234230] space-y-1">
                            <div className="font-bold text-forest-900 dark:text-[#86EFAC] tabular-nums">
                              {shf?.nama ?? '-'} ({shf?.mulai ?? ''} - {shf?.selesai ?? ''})
                            </div>
                            {j.ket && (
                              <p className="text-slate-700 dark:text-[#B7C9BE]">{j.ket}</p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-1">
                            <div>
                              {!abs ? (
                                isEmployee ? (
                                  <Link
                                    href="/absensi"
                                    className="inline-flex items-center px-3.5 min-h-[44px] rounded-lg bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A] font-bold text-xs"
                                  >
                                    Catat di Portal Absensi
                                  </Link>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openModal('absensi', j.id)}
                                    className="px-3.5 min-h-[44px] rounded-lg bg-amber-100 dark:bg-[#2E1E08] hover:bg-amber-200 dark:hover:bg-amber-900/70 text-amber-900 dark:text-[#FDE68A] font-bold text-xs transition-colors"
                                  >
                                    Catat Absen
                                  </button>
                                )
                              ) : (
                                <AttendanceStatusBadge status={abs.status} />
                              )}
                            </div>
                            {!isEmployee && (
                              <button
                                type="button"
                                onClick={() => deleteJadwal(j.id)}
                                aria-label={`Hapus jadwal ${pet?.nama ?? ''} tanggal ${j.tanggal}`}
                                className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-lg text-rose-700 dark:text-[#FECDD3] hover:bg-rose-50 dark:hover:bg-[#3B0D18] border border-slate-200 dark:border-[#528066] transition-colors font-semibold"
                              >
                                <TrashIcon className="w-4 h-4" />
                                <span>Hapus</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-[#162B1F] text-slate-700 dark:text-[#B7C9BE] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-[#234230]">
                        <tr>
                          <th className="py-3.5 px-4">ID</th>
                          <th className="py-3.5 px-4">Tanggal Kerja</th>
                          <th className="py-3.5 px-4">Nama Petugas</th>
                          <th className="py-3.5 px-4">Shift & Jam</th>
                          <th className="py-3.5 px-4">Status Absensi</th>
                          <th className="py-3.5 px-4">Keterangan</th>
                          {!isEmployee && <th className="py-3.5 px-4 text-center">Aksi</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#234230]">
                        {filteredJadwal.map((j) => {
                          const pet = lookups.petugasById.get(j.petugasId);
                          const jab = pet
                            ? lookups.jabatanById.get(pet.jabatanId)?.nama ?? '-'
                            : '-';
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
                                  isEmployee ? (
                                    <Link
                                      href="/absensi"
                                      className="inline-flex items-center px-3 min-h-[44px] rounded-md bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A] font-bold text-xs"
                                    >
                                      Catat Absen
                                    </Link>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => openModal('absensi', j.id)}
                                      className="px-3 min-h-[44px] rounded-md bg-amber-100 dark:bg-[#2E1E08] hover:bg-amber-200 dark:hover:bg-amber-900/70 text-amber-900 dark:text-[#FDE68A] font-bold text-xs transition-colors"
                                    >
                                      Catat Absen
                                    </button>
                                  )
                                ) : (
                                  <AttendanceStatusBadge status={abs.status} />
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-slate-700 dark:text-[#B7C9BE]">
                                {j.ket || '-'}
                              </td>
                              {!isEmployee && (
                                <td className="py-3.5 px-4 text-center">
                                  <button
                                    type="button"
                                    onClick={() => deleteJadwal(j.id)}
                                    aria-label={`Hapus jadwal ${pet?.nama ?? ''} tanggal ${j.tanggal}`}
                                    title="Hapus jadwal"
                                    className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-rose-700 dark:text-[#FECDD3] hover:bg-rose-50 dark:hover:bg-[#3B0D18] border border-transparent hover:border-rose-200 dark:hover:border-rose-700 transition-colors"
                                  >
                                    <TrashIcon className="w-4 h-4" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </DataViewState>
    </div>
  );
}
