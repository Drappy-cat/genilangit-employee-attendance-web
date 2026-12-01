'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useHris } from '@/context/HrisContext';
import { getInitials, getUnverifiedSchedules } from '@/lib/hris-logic';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { GenilangitPlacementMap } from '@/components/GenilangitPlacementMap';
import {
  AssignmentStatusBadge,
  AttendanceStatusBadge,
  PriorityBadge,
} from '@/components/StatusBadges';
import {
  CalendarIcon,
  ChartBarIcon,
  ChartPieIcon,
  ListCheckIcon,
  MountainIcon,
  PlusIcon,
  UsersIcon,
  WarningIcon,
} from '@/components/Icons';

const AttendanceChart = dynamic(
  () => import('@/components/DashboardCharts').then((m) => m.AttendanceChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-60 sm:h-64 w-full rounded-lg bg-slate-100 dark:bg-[#162B1F] flex items-center justify-center text-xs font-medium text-slate-600 dark:text-[#B7C9BE]">
        Memuat grafik kehadiran...
      </div>
    ),
  }
);

const DivisionChart = dynamic(
  () => import('@/components/DashboardCharts').then((m) => m.DivisionChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 sm:h-64 w-full rounded-lg bg-slate-100 dark:bg-[#162B1F] flex items-center justify-center text-xs font-medium text-slate-600 dark:text-[#B7C9BE]">
        Memuat grafik divisi...
      </div>
    ),
  }
);

export default function DashboardPage() {
  const { db, lookups, todayIso, openModal } = useHris();

  const metrics = useMemo(() => {
    const activePetugasCount = lookups.activePetugas.length;
    const jadwalHariIni = db.jadwal.filter((j) => j.tanggal === todayIso);
    let absensiHariIniCount = 0;

    for (const j of jadwalHariIni) {
      if (lookups.absensiByJadwalId.has(j.id)) {
        absensiHariIniCount++;
      }
    }

    const attendanceRate = jadwalHariIni.length
      ? Math.round((absensiHariIniCount / jadwalHariIni.length) * 100)
      : 0;
    const belumAbsenHariIni = jadwalHariIni.length - absensiHariIniCount;
    const perluVerifikasiCount = getUnverifiedSchedules(db.jadwal, db.absensi, todayIso).length;
    const tugasAktif = db.penugasan.filter((p) => p.status !== 'Selesai');

    const tugasPrioritas = tugasAktif
      .map((p) => ({
        ...p,
        masterTugas: lookups.tugasById.get(p.tugasId),
        namaPetugas: lookups.petugasById.get(p.petugasId)?.nama ?? '-',
      }))
      .filter((p) => p.masterTugas?.prioritas === 'Tinggi' || p.status === 'Sedang Dikerjakan')
      .slice(0, 4);

    return {
      activePetugasCount,
      jadwalHariIni,
      absensiHariIniCount,
      attendanceRate,
      belumAbsenHariIni,
      perluVerifikasiCount,
      tugasAktifCount: tugasAktif.length,
      tugasPrioritas,
    };
  }, [db.absensi, db.jadwal, db.penugasan, lookups, todayIso]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            Ringkasan Operasional &amp; SDM
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5">
            Kesiapan shift harian, kedisiplinan presensi, dan progres tugas lapangan petugas wisata.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openModal('petugas')}
            className="bg-forest-700 hover:bg-forest-800 text-white px-3.5 sm:px-4 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <PlusIcon className="w-4 h-4 shrink-0" />
            <span>Tambah Petugas</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('jadwal')}
            className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 sm:px-4 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <CalendarIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC] shrink-0" />
            <span>Buat Jadwal</span>
          </button>
        </div>
      </div>

      <DataViewState>
        <div className="space-y-5 sm:space-y-6">
          <section aria-label="Kesiapan operasional hari ini">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 bg-forest-950 dark:bg-[#123320] border border-transparent dark:border-[#2F6143] text-white rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                      Kesiapan Shift Hari Ini
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
                      {metrics.absensiHariIniCount} / {metrics.jadwalHariIni.length} Staf
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-forest-800 text-emerald-100 text-xs font-bold tabular-nums shrink-0">
                    {metrics.attendanceRate}% Hadir
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="w-full h-2.5 rounded-full bg-forest-900 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                      style={{ width: `${metrics.attendanceRate}%` }}
                    />
                  </div>
                  <p className="text-xs text-emerald-100">
                    {metrics.jadwalHariIni.length === 0
                      ? 'Belum ada jadwal operasional yang ditetapkan hari ini.'
                      : metrics.belumAbsenHariIni > 0
                        ? `${metrics.belumAbsenHariIni} petugas terjadwal hari ini belum mencatat kehadiran.`
                        : 'Seluruh petugas terjadwal hari ini sudah mencatat kehadiran.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openModal('absensi')}
                    className="px-3.5 min-h-[44px] rounded-lg bg-white text-forest-950 hover:bg-emerald-50 text-xs font-bold inline-flex items-center justify-center transition-colors"
                  >
                    Catat Presensi
                  </button>
                  <Link
                    href="/jadwal"
                    className="px-3.5 min-h-[44px] rounded-lg bg-forest-900 hover:bg-forest-800 border border-forest-700 text-white text-xs font-semibold inline-flex items-center justify-center transition-colors"
                  >
                    Lihat Jadwal
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <Link
                  href="/petugas"
                  className="bg-white dark:bg-[#102017] p-4 sm:p-5 rounded-xl border border-[#e2e7e2] dark:border-[#234230] hover:border-forest-700 dark:hover:border-[#528066] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-600 dark:text-[#B7C9BE] uppercase tracking-wide">
                      Petugas Aktif
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-[#0A3622] text-forest-800 dark:text-[#A7F3D0] flex items-center justify-center">
                      <UsersIcon className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#F1F5F3] tabular-nums">
                      {metrics.activePetugasCount}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-[#B7C9BE] mt-1">
                      Dari {db.petugas.length} personel terdaftar
                    </p>
                  </div>
                </Link>

                <Link
                  href="/absensi"
                  className={`p-4 sm:p-5 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                    metrics.perluVerifikasiCount > 0
                      ? 'bg-amber-50 dark:bg-[#2E1E08] border-amber-300 dark:border-amber-700 hover:border-amber-500'
                      : 'bg-white dark:bg-[#102017] border-[#e2e7e2] dark:border-[#234230] hover:border-forest-700'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span
                      className={`text-xs font-bold uppercase tracking-wide ${
                        metrics.perluVerifikasiCount > 0
                          ? 'text-amber-900 dark:text-[#FDE68A]'
                          : 'text-slate-600 dark:text-[#B7C9BE]'
                      }`}
                    >
                      Belum Diabsen
                    </span>
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        metrics.perluVerifikasiCount > 0
                          ? 'bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-[#FDE68A]'
                          : 'bg-slate-100 dark:bg-[#162B1F] text-slate-700 dark:text-[#B7C9BE]'
                      }`}
                    >
                      <WarningIcon className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <div
                      className={`text-2xl sm:text-3xl font-extrabold tabular-nums ${
                        metrics.perluVerifikasiCount > 0
                          ? 'text-amber-900 dark:text-[#FDE68A]'
                          : 'text-slate-900 dark:text-[#F1F5F3]'
                      }`}
                    >
                      {metrics.perluVerifikasiCount}
                    </div>
                    <p
                      className={`text-xs mt-1 font-medium ${
                        metrics.perluVerifikasiCount > 0
                          ? 'text-amber-900 dark:text-amber-200'
                          : 'text-slate-600 dark:text-[#B7C9BE]'
                      }`}
                    >
                      {metrics.perluVerifikasiCount > 0
                        ? 'Jadwal lampau perlu dicek'
                        : 'Tidak ada tunggakan absen'}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/penugasan"
                  className="bg-white dark:bg-[#102017] p-4 sm:p-5 rounded-xl border border-[#e2e7e2] dark:border-[#234230] hover:border-forest-700 dark:hover:border-[#528066] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-600 dark:text-[#B7C9BE] uppercase tracking-wide">
                      Tugas Aktif
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-[#3B0D18] text-rose-800 dark:text-[#FECDD3] flex items-center justify-center">
                      <ListCheckIcon className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#F1F5F3] tabular-nums">
                      {metrics.tugasAktifCount}
                    </div>
                    <p className="text-xs text-rose-800 dark:text-[#FECDD3] mt-1 font-semibold">
                      Belum atau sedang berjalan
                    </p>
                  </div>
                </Link>
              </div>
            </div>
          </section>

          <section aria-label="Analisis kehadiran dan distribusi divisi">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="bg-white dark:bg-[#102017] p-4 sm:p-5 rounded-xl border border-[#e2e7e2] dark:border-[#234230]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-[#234230]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-[#0A3622] text-forest-800 dark:text-[#A7F3D0] flex items-center justify-center shrink-0">
                      <ChartBarIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm">
                        Status Kehadiran di Seluruh Jadwal
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-[#B7C9BE]">
                        Perbandingan jadwal Hadir, Izin, Sakit, dan Belum Absen
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-emerald-100 dark:bg-[#0A3622] text-emerald-900 dark:text-[#A7F3D0] px-2.5 py-1 rounded-md tabular-nums shrink-0">
                    {db.jadwal.length} Jadwal
                  </span>
                </div>
                <AttendanceChart absensi={db.absensi} jadwal={db.jadwal} />
              </div>

              <div className="bg-white dark:bg-[#102017] p-4 sm:p-5 rounded-xl border border-[#e2e7e2] dark:border-[#234230]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-[#234230]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-forest-50 dark:bg-[#0A3622] text-forest-800 dark:text-[#A7F3D0] flex items-center justify-center shrink-0">
                      <ChartPieIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm">
                        Proporsi Petugas Aktif per Divisi
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-[#B7C9BE]">
                        Sebaran personel di {db.jabatan.length} unit operasional wisata
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-forest-100 dark:bg-[#0A3622] text-forest-900 dark:text-[#A7F3D0] px-2.5 py-1 rounded-md tabular-nums shrink-0">
                    {db.jabatan.length} Divisi
                  </span>
                </div>
                <DivisionChart jabatan={db.jabatan} petugas={db.petugas} />
              </div>
            </div>
          </section>

          <GenilangitPlacementMap id="peta-penempatan-dashboard" mode="admin" />

          <section aria-label="Operasional harian dan distribusi jabatan">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              <div className="lg:col-span-2 space-y-4 sm:space-y-6">
                <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] overflow-hidden">
                  <div className="p-4 sm:px-6 border-b border-[#e2e7e2] dark:border-[#234230] flex flex-wrap items-center justify-between gap-2 bg-[#fafbfa] dark:bg-[#162B1F]">
                    <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm tabular-nums">
                      Jadwal Tugas Hari Ini ({todayIso})
                    </h2>
                    <Link
                      href="/jadwal"
                      className="text-xs font-bold text-forest-800 dark:text-[#86EFAC] hover:underline underline-offset-2 min-h-[44px] px-2 -mr-2 inline-flex items-center"
                    >
                      Kelola Semua Jadwal
                    </Link>
                  </div>

                  {metrics.jadwalHariIni.length === 0 ? (
                    <EmptyState
                      title="Belum Ada Jadwal Hari Ini"
                      description="Belum ada petugas yang dijadwalkan bertugas pada tanggal hari ini."
                      actionLabel="Buat Jadwal Hari Ini"
                      onAction={() => openModal('jadwal')}
                    />
                  ) : (
                    <>
                      <div className="md:hidden divide-y divide-slate-100 dark:divide-[#234230]">
                        {metrics.jadwalHariIni.map((j) => {
                          const pet = lookups.petugasById.get(j.petugasId);
                          const jab = pet
                            ? lookups.jabatanById.get(pet.jabatanId)?.nama ?? '-'
                            : '-';
                          const shf = lookups.shiftById.get(j.shiftId);
                          const abs = lookups.absensiByJadwalId.get(j.id);

                          return (
                            <div key={j.id} className="p-4 space-y-3 text-xs">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-8 h-8 rounded-full bg-forest-100 dark:bg-[#0A3622] text-forest-900 dark:text-[#A7F3D0] font-bold text-[11px] flex items-center justify-center shrink-0">
                                    {getInitials(pet?.nama ?? 'ST')}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                                      {pet?.nama ?? '-'}
                                    </p>
                                    <p className="text-slate-600 dark:text-[#B7C9BE] truncate">
                                      {jab}
                                    </p>
                                  </div>
                                </div>
                                {abs ? (
                                  <AttendanceStatusBadge status={abs.status} jamMasuk={abs.masuk} />
                                ) : (
                                  <span className="inline-block bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A] px-2.5 py-1 rounded font-bold text-[11px] shrink-0">
                                    Belum Absen
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center justify-between gap-3 pt-1">
                                <div className="text-slate-700 dark:text-[#B7C9BE] tabular-nums">
                                  <span className="font-semibold text-slate-900 dark:text-[#F1F5F3]">
                                    {shf?.nama ?? '-'}
                                  </span>{' '}
                                  ({shf?.mulai ?? ''} - {shf?.selesai ?? ''})
                                </div>
                                {!abs && (
                                  <button
                                    type="button"
                                    onClick={() => openModal('absensi', j.id)}
                                    className="bg-forest-700 hover:bg-forest-800 text-white font-bold text-xs px-3.5 min-h-[44px] rounded-lg shrink-0 transition-colors"
                                  >
                                    Catat Absen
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
                              <th className="py-3 px-4">Petugas</th>
                              <th className="py-3 px-4">Jabatan</th>
                              <th className="py-3 px-4">Shift & Jam</th>
                              <th className="py-3 px-4">Status Absensi</th>
                              <th className="py-3 px-4 text-center">Aksi Cepat</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-[#234230]">
                            {metrics.jadwalHariIni.map((j) => {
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
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-2.5">
                                      <span className="w-7 h-7 rounded-full bg-forest-100 dark:bg-[#0A3622] text-forest-900 dark:text-[#A7F3D0] font-bold text-[11px] flex items-center justify-center shrink-0">
                                        {getInitials(pet?.nama ?? 'ST')}
                                      </span>
                                      <span className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                                        {pet?.nama ?? '-'}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 text-slate-700 dark:text-[#B7C9BE]">
                                    {jab}
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="font-semibold text-slate-900 dark:text-[#F1F5F3]">
                                      {shf?.nama ?? '-'}
                                    </span>{' '}
                                    <span className="text-slate-600 dark:text-[#B7C9BE] tabular-nums">
                                      ({shf?.mulai ?? ''} - {shf?.selesai ?? ''})
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    {!abs ? (
                                      <span className="inline-block bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A] px-2.5 py-1 rounded font-bold text-[11px]">
                                        Belum Absen
                                      </span>
                                    ) : (
                                      <AttendanceStatusBadge
                                        status={abs.status}
                                        jamMasuk={abs.masuk}
                                      />
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    {!abs ? (
                                      <button
                                        type="button"
                                        onClick={() => openModal('absensi', j.id)}
                                        className="bg-forest-700 hover:bg-forest-800 text-white font-bold text-xs px-3 min-h-[44px] rounded-md transition-colors"
                                      >
                                        Catat Absen
                                      </button>
                                    ) : (
                                      <span className="text-xs text-slate-600 dark:text-[#B7C9BE] font-medium">
                                        Tercatat
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>

                <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] overflow-hidden">
                  <div className="p-4 sm:px-6 border-b border-[#e2e7e2] dark:border-[#234230] flex flex-wrap items-center justify-between gap-2 bg-[#fafbfa] dark:bg-[#162B1F]">
                    <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm">
                      Penugasan Lapangan Mendesak
                    </h2>
                    <Link
                      href="/penugasan"
                      className="text-xs font-bold text-forest-800 dark:text-[#86EFAC] hover:underline underline-offset-2 min-h-[44px] px-2 -mr-2 inline-flex items-center"
                    >
                      Lihat Semua Tugas
                    </Link>
                  </div>
                  {metrics.tugasPrioritas.length === 0 ? (
                    <EmptyState
                      title="Tidak Ada Tugas Mendesak"
                      description="Seluruh tugas prioritas tinggi telah diselesaikan."
                      actionLabel="Beri Penugasan Baru"
                      onAction={() => openModal('penugasan')}
                    />
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-[#234230]">
                      {metrics.tugasPrioritas.map((p) => (
                        <div
                          key={p.id}
                          className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-[#162B1F]/70"
                        >
                          <div className="space-y-1">
                            <div className="font-bold text-slate-900 dark:text-[#F1F5F3] text-xs flex flex-wrap items-center gap-2">
                              <span>{p.masterTugas?.nama ?? '-'}</span>
                              <PriorityBadge prioritas={p.masterTugas?.prioritas} />
                            </div>
                            <p className="text-xs text-slate-600 dark:text-[#B7C9BE] tabular-nums">
                              Petugas:{' '}
                              <span className="font-semibold text-slate-800 dark:text-[#F1F5F3]">
                                {p.namaPetugas}
                              </span>{' '}
                              | Target: {p.tanggal}
                            </p>
                          </div>
                          <div className="self-start sm:self-center">
                            <AssignmentStatusBadge status={p.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 sm:space-y-6">
                <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm">
                      Distribusi Jabatan
                    </h2>
                    <span className="text-xs text-slate-600 dark:text-[#B7C9BE] font-semibold tabular-nums">
                      Total: {metrics.activePetugasCount} Aktif
                    </span>
                  </div>
                  <div className="space-y-3.5">
                    {db.jabatan.map((j) => {
                      const count = lookups.activePetugasByJabatanId.get(j.id)?.length ?? 0;
                      const pct = metrics.activePetugasCount
                        ? Math.round((count / metrics.activePetugasCount) * 100)
                        : 0;
                      return (
                        <div key={j.id}>
                          <div className="flex justify-between text-xs font-semibold mb-1.5">
                            <span className="text-slate-800 dark:text-[#F1F5F3]">{j.nama}</span>
                            <span className="text-slate-600 dark:text-[#B7C9BE] tabular-nums">
                              {count} staf ({pct}%)
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-[#162B1F] h-2.5 rounded-full overflow-hidden">
                            <div
                              className="bg-forest-700 dark:bg-emerald-500 h-full rounded-full transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#102017] border border-[#e2e7e2] dark:border-[#234230] rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-forest-950 dark:bg-forest-700 text-emerald-200 dark:text-white flex items-center justify-center shrink-0">
                      <MountainIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-[#F1F5F3] leading-tight">
                        Wisata Alam Genilangit
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-[#B7C9BE]">
                        Poncol, Magetan, Jawa Timur
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
                    Sistem administrasi SDM untuk koordinasi pemandu, kasir tiket, keamanan, kebersihan, dan parkir di kawasan lereng Gunung Lawu.
                  </p>
                  <div className="pt-3 border-t border-slate-100 dark:border-[#234230] flex flex-wrap justify-between gap-2 text-xs text-slate-600 dark:text-[#B7C9BE] font-semibold">
                    <span>Arsip: GENILANGIT_HRIS.accdb</span>
                    <Link
                      href="/panduan"
                      className="text-forest-800 dark:text-[#86EFAC] hover:underline min-h-[44px] px-2 -my-2 inline-flex items-center"
                    >
                      Panduan
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </DataViewState>
    </div>
  );
}
