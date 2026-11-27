'use client';

import React from 'react';
import Link from 'next/link';
import { useHris } from '@/context/HrisContext';
import { getUnverifiedSchedules } from '@/lib/hris-logic';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { AttendanceChart, DivisionChart } from '@/components/DashboardCharts';
import {
  CalendarIcon,
  ChartBarIcon,
  ChartPieIcon,
  ClockIcon,
  ListCheckIcon,
  MountainIcon,
  PlusIcon,
  UsersIcon,
  WarningIcon,
} from '@/components/Icons';

export default function DashboardPage() {
  const { db, todayIso, openModal } = useHris();

  const activePetugas = db.petugas.filter((p) => p.status === 'Aktif');
  const totalPetugasAktif = activePetugas.length;

  const jadwalHariIni = db.jadwal.filter((j) => j.tanggal === todayIso);
  const jadwalHariIniIds = new Set(jadwalHariIni.map((j) => j.id));
  const absensiHariIni = db.absensi.filter((a) => jadwalHariIniIds.has(a.jadwalId));
  const attendanceRate = jadwalHariIni.length
    ? Math.round((absensiHariIni.length / jadwalHariIni.length) * 100)
    : 0;

  const perluVerifikasi = getUnverifiedSchedules(db.jadwal, db.absensi, todayIso);
  const tugasAktif = db.penugasan.filter((p) => p.status !== 'Selesai');

  const tugasPrioritas = tugasAktif
    .map((p) => {
      const masterTugas = db.tugas.find((t) => t.id === p.tugasId);
      const namaPetugas = db.petugas.find((pt) => pt.id === p.petugasId)?.nama ?? '-';
      return { ...p, masterTugas, namaPetugas };
    })
    .filter(
      (p) => p.masterTugas?.prioritas === 'Tinggi' || p.status === 'Sedang Dikerjakan'
    )
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Ringkasan Eksekutif SDM
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pemantauan absensi, jadwal operasional, dan penugasan petugas Wisata Alam Genilangit.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openModal('petugas')}
            className="bg-forest-700 hover:bg-forest-800 text-white px-4 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Tambah Petugas</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('jadwal')}
            className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-4 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <CalendarIcon className="w-4 h-4 text-forest-800" />
            <span>Buat Jadwal</span>
          </button>
        </div>
      </div>

      <DataViewState>
        <div className="space-y-6">
          <section aria-label="Ringkasan metrik operasional hari ini">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                    Petugas Aktif
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center">
                    <UsersIcon className="w-4 h-4" />
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-3xl font-extrabold text-slate-900">
                    {totalPetugasAktif}
                  </div>
                  <p className="text-xs text-emerald-800 mt-1 font-semibold">
                    Dari {db.petugas.length} staf terdaftar
                  </p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                    Jadwal Hari Ini
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-800 flex items-center justify-center">
                    <CalendarIcon className="w-4 h-4" />
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-3xl font-extrabold text-slate-900">
                    {jadwalHariIni.length}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 font-medium">
                    Tersebar di {db.shift.length} shift operasional
                  </p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                    Absensi Tercatat
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center">
                    <ClockIcon className="w-4 h-4" />
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-3xl font-extrabold text-slate-900">
                    {absensiHariIni.length}
                  </div>
                  <p className="text-xs text-emerald-800 mt-1 font-semibold">
                    {attendanceRate}% jadwal hari ini terisi
                  </p>
                </div>
              </div>

              <div
                className={`p-5 rounded-xl border ${
                  perluVerifikasi.length > 0
                    ? 'bg-amber-50 border-amber-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span
                    className={`text-xs font-bold uppercase tracking-wide ${
                      perluVerifikasi.length > 0 ? 'text-amber-900' : 'text-slate-600'
                    }`}
                  >
                    Perlu Verifikasi
                  </span>
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      perluVerifikasi.length > 0
                        ? 'bg-amber-200 text-amber-900'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <WarningIcon className="w-4 h-4" />
                  </span>
                </div>
                <div className="mt-3">
                  <div
                    className={`text-3xl font-extrabold ${
                      perluVerifikasi.length > 0 ? 'text-amber-900' : 'text-slate-900'
                    }`}
                  >
                    {perluVerifikasi.length}
                  </div>
                  <p
                    className={`text-xs mt-1 font-medium ${
                      perluVerifikasi.length > 0 ? 'text-amber-900' : 'text-slate-600'
                    }`}
                  >
                    Jadwal lampau tanpa absen
                  </p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                    Tugas Aktif
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-800 flex items-center justify-center">
                    <ListCheckIcon className="w-4 h-4" />
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-3xl font-extrabold text-slate-900">
                    {tugasAktif.length}
                  </div>
                  <p className="text-xs text-rose-800 mt-1 font-semibold">
                    Belum atau sedang dikerjakan
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section aria-label="Analisis kehadiran dan distribusi divisi">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center">
                      <ChartBarIcon className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="font-bold text-slate-900 text-sm">
                        Status Kehadiran di Seluruh Jadwal
                      </h2>
                      <p className="text-xs text-slate-600">
                        Perbandingan jadwal dengan status Hadir, Izin, Sakit, dan Belum Absen
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-emerald-100 text-emerald-900 px-2.5 py-1 rounded-md">
                    {db.jadwal.length} Jadwal
                  </span>
                </div>
                <AttendanceChart absensi={db.absensi} jadwal={db.jadwal} />
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-forest-50 text-forest-800 flex items-center justify-center">
                      <ChartPieIcon className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="font-bold text-slate-900 text-sm">
                        Proporsi Petugas Aktif per Divisi
                      </h2>
                      <p className="text-xs text-slate-600">
                        Sebaran personel aktif di {db.jabatan.length} unit operasional wisata
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-forest-100 text-forest-900 px-2.5 py-1 rounded-md">
                    {db.jabatan.length} Divisi
                  </span>
                </div>
                <DivisionChart jabatan={db.jabatan} petugas={db.petugas} />
              </div>
            </div>
          </section>

          <section aria-label="Operasional harian dan distribusi jabatan">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                    <h2 className="font-bold text-slate-900 text-sm">
                      Jadwal Tugas Hari Ini ({todayIso})
                    </h2>
                    <Link
                      href="/jadwal"
                      className="text-xs font-bold text-forest-800 hover:text-forest-950 underline underline-offset-2"
                    >
                      Kelola Semua Jadwal
                    </Link>
                  </div>

                  {jadwalHariIni.length === 0 ? (
                    <EmptyState
                      title="Belum Ada Jadwal Hari Ini"
                      description="Belum ada petugas yang dijadwalkan bertugas pada tanggal hari ini."
                      actionLabel="Buat Jadwal Hari Ini"
                      onAction={() => openModal('jadwal')}
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="py-3 px-4">Nama Petugas</th>
                            <th className="py-3 px-4">Jabatan</th>
                            <th className="py-3 px-4">Shift & Jam</th>
                            <th className="py-3 px-4">Status Absensi</th>
                            <th className="py-3 px-4 text-center">Aksi Cepat</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {jadwalHariIni.map((j) => {
                            const pet = db.petugas.find((p) => p.id === j.petugasId);
                            const jab =
                              db.jabatan.find((jb) => jb.id === pet?.jabatanId)?.nama ?? '-';
                            const shf = db.shift.find((s) => s.id === j.shiftId);
                            const abs = db.absensi.find((a) => a.jadwalId === j.id);

                            return (
                              <tr key={j.id} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3 px-4 font-bold text-slate-900">
                                  {pet?.nama ?? '-'}
                                </td>
                                <td className="py-3 px-4 text-slate-700">{jab}</td>
                                <td className="py-3 px-4">
                                  <span className="font-semibold text-slate-900">
                                    {shf?.nama ?? '-'}
                                  </span>{' '}
                                  <span className="text-slate-600">
                                    ({shf?.mulai ?? ''} - {shf?.selesai ?? ''})
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  {!abs ? (
                                    <span className="inline-block bg-amber-100 text-amber-900 px-2.5 py-1 rounded font-bold text-[11px]">
                                      Belum Absen
                                    </span>
                                  ) : abs.status === 'Hadir' ? (
                                    <span className="inline-block bg-emerald-100 text-emerald-900 px-2.5 py-1 rounded font-bold text-[11px]">
                                      Hadir ({abs.masuk})
                                    </span>
                                  ) : abs.status === 'Izin' ? (
                                    <span className="inline-block bg-blue-100 text-blue-900 px-2.5 py-1 rounded font-bold text-[11px]">
                                      Izin
                                    </span>
                                  ) : (
                                    <span className="inline-block bg-rose-100 text-rose-900 px-2.5 py-1 rounded font-bold text-[11px]">
                                      Sakit
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  {!abs ? (
                                    <button
                                      type="button"
                                      onClick={() => openModal('absensi', j.id)}
                                      className="bg-forest-700 hover:bg-forest-800 text-white font-bold text-xs px-3 min-h-[36px] rounded-md transition-colors"
                                    >
                                      Catat Absen
                                    </button>
                                  ) : (
                                    <span className="text-xs text-slate-600 font-medium">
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
                  )}
                </div>

                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                    <h2 className="font-bold text-slate-900 text-sm">
                      Penugasan Lapangan Mendesak
                    </h2>
                    <Link
                      href="/penugasan"
                      className="text-xs font-bold text-forest-800 hover:text-forest-950 underline underline-offset-2"
                    >
                      Lihat Semua Tugas
                    </Link>
                  </div>
                  {tugasPrioritas.length === 0 ? (
                    <EmptyState
                      title="Tidak Ada Tugas Mendesak"
                      description="Seluruh tugas prioritas tinggi telah diselesaikan."
                      actionLabel="Beri Penugasan Baru"
                      onAction={() => openModal('penugasan')}
                    />
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {tugasPrioritas.map((p) => (
                        <div
                          key={p.id}
                          className="p-4 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50"
                        >
                          <div className="space-y-1">
                            <div className="font-bold text-slate-900 text-xs flex flex-wrap items-center gap-2">
                              <span>{p.masterTugas?.nama ?? '-'}</span>
                              <span className="bg-rose-100 text-rose-900 text-[11px] px-2 py-0.5 rounded font-bold">
                                {p.masterTugas?.prioritas ?? '-'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">
                              Petugas:{' '}
                              <span className="font-semibold text-slate-800">{p.namaPetugas}</span>{' '}
                              | Target: {p.tanggal}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded self-start sm:self-center ${
                              p.status === 'Sedang Dikerjakan'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-slate-900 text-sm">Distribusi Jabatan</h2>
                    <span className="text-xs text-slate-600 font-semibold">
                      Total: {totalPetugasAktif} Aktif
                    </span>
                  </div>
                  <div className="space-y-3.5">
                    {db.jabatan.map((j) => {
                      const count = activePetugas.filter((p) => p.jabatanId === j.id).length;
                      const pct = totalPetugasAktif
                        ? Math.round((count / totalPetugasAktif) * 100)
                        : 0;
                      return (
                        <div key={j.id}>
                          <div className="flex justify-between text-xs font-semibold mb-1.5">
                            <span className="text-slate-800">{j.nama}</span>
                            <span className="text-slate-600">
                              {count} staf ({pct}%)
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                            <div
                              className="bg-forest-700 h-full rounded-full transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-forest-950 text-white rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-forest-800 text-emerald-200 flex items-center justify-center shrink-0">
                      <MountainIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm leading-tight">Wisata Alam Genilangit</h3>
                      <p className="text-xs text-emerald-200">Poncol, Magetan, Jawa Timur</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-100 leading-relaxed">
                    Destinasi wisata pegunungan di lereng Gunung Lawu dengan layanan spot gardu pandang, berkuda, rumah pohon, dan jalur trekking pinus. HRIS ini mengelola jadwal, presensi, dan tugas operasional harian staf wisata.
                  </p>
                  <div className="pt-3 border-t border-forest-800 flex justify-between text-xs text-emerald-200 font-medium">
                    <span>Arsip: GENILANGIT_HRIS.accdb</span>
                    <span>SIM SDM</span>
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
