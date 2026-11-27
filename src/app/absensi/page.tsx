'use client';

import React, { useMemo } from 'react';
import { useHris } from '@/context/HrisContext';
import {
  evaluateAttendancePunctuality,
  getUnverifiedSchedules,
} from '@/lib/hris-logic';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { ClipboardUserIcon, DownloadIcon, WarningIcon } from '@/components/Icons';

export default function AbsensiPage() {
  const { db, lookups, todayIso, openModal, exportCsv } = useHris();

  const { unverified, stats } = useMemo(() => {
    const unv = getUnverifiedSchedules(db.jadwal, db.absensi, todayIso);
    let hadir = 0;
    let tepatWaktu = 0;
    let terlambat = 0;
    let izinSakit = 0;

    for (const a of db.absensi) {
      if (a.status === 'Hadir') {
        hadir++;
        const jad = lookups.jadwalById.get(a.jadwalId);
        const shf = jad ? lookups.shiftById.get(jad.shiftId) : undefined;
        const evalW = evaluateAttendancePunctuality(a, shf);
        if (evalW === 'Tepat Waktu') tepatWaktu++;
        if (evalW === 'Terlambat') terlambat++;
      } else {
        izinSakit++;
      }
    }

    return {
      unverified: unv,
      stats: {
        total: db.absensi.length,
        hadir,
        tepatWaktu,
        terlambat,
        izinSakit,
      },
    };
  }, [db.absensi, db.jadwal, lookups.jadwalById, lookups.shiftById, todayIso]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#e2e7e2]">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pencatatan Absensi & Kehadiran
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pencatatan jam masuk, jam keluar, evaluasi ketepatan waktu, dan verifikasi jadwal lampau.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportCsv('absensi')}
            className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-3.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <DownloadIcon className="w-4 h-4 text-forest-800" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('absensi')}
            className="bg-forest-700 hover:bg-forest-800 text-white px-4 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <ClipboardUserIcon className="w-4 h-4" />
            <span>Catat Absensi</span>
          </button>
        </div>
      </div>

      <DataViewState>
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-xl border border-[#e2e7e2]">
              <span className="text-[11px] font-bold text-slate-600 uppercase">Total Catatan</span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {stats.total}
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#e2e7e2]">
              <span className="text-[11px] font-bold text-slate-600 uppercase">Tepat Waktu</span>
              <div className="text-2xl font-extrabold text-emerald-800 mt-1 tabular-nums">
                {stats.tepatWaktu}
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#e2e7e2]">
              <span className="text-[11px] font-bold text-slate-600 uppercase">Terlambat</span>
              <div className="text-2xl font-extrabold text-rose-800 mt-1 tabular-nums">
                {stats.terlambat}
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#e2e7e2]">
              <span className="text-[11px] font-bold text-slate-600 uppercase">Izin / Sakit</span>
              <div className="text-2xl font-extrabold text-blue-900 mt-1 tabular-nums">
                {stats.izinSakit}
              </div>
            </div>
          </div>

          {unverified.length > 0 && (
            <section
              aria-label="Jadwal lampau yang memerlukan verifikasi"
              className="bg-amber-50 border border-amber-300 p-4 rounded-xl space-y-3"
            >
              <div className="flex items-start gap-3 text-amber-900">
                <WarningIcon className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold">
                    Perhatian Verifikasi SDM ({unverified.length} Jadwal Lampau)
                  </p>
                  <p className="mt-0.5">
                    Terdapat jadwal lampau yang belum memiliki catatan absensi. Data ini tidak langsung ditetapkan sebagai Alpa, melainkan perlu diverifikasi dan dicatat langsung dengan petugas bersangkutan.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {unverified.map((j) => {
                  const pet = lookups.petugasById.get(j.petugasId);
                  const shf = lookups.shiftById.get(j.shiftId);
                  return (
                    <div
                      key={j.id}
                      className="bg-white border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="text-xs min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {pet?.nama ?? '-'}
                        </p>
                        <p className="text-slate-600 font-mono text-[11px] tabular-nums">
                          {j.tanggal} | {shf?.nama ?? '-'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openModal('absensi', j.id)}
                        className="px-3 min-h-[38px] rounded-md bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shrink-0 transition-colors"
                      >
                        Verifikasi & Catat
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="bg-white rounded-xl border border-[#e2e7e2] overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-[#fafbfa]">
              <h2 className="font-bold text-slate-900 text-sm">Riwayat Catatan Absensi</h2>
              <span className="text-xs text-slate-600 font-medium">
                1 Jadwal maksimal 1 catatan absensi (One-to-One)
              </span>
            </div>

            {db.absensi.length === 0 ? (
              <EmptyState
                title="Belum Ada Data Absensi"
                description="Belum ada presensi yang tercatat pada sistem. Mulai dengan mencatat kehadiran berdasarkan jadwal petugas."
                actionLabel="Catat Absensi Pertama"
                onAction={() => openModal('absensi')}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4">Tgl & Petugas</th>
                      <th className="py-3.5 px-4">Shift Kerja</th>
                      <th className="py-3.5 px-4">Jam Masuk</th>
                      <th className="py-3.5 px-4">Jam Keluar</th>
                      <th className="py-3.5 px-4">Status Kehadiran</th>
                      <th className="py-3.5 px-4">Evaluasi Waktu</th>
                      <th className="py-3.5 px-4">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.absensi.map((a) => {
                      const jad = lookups.jadwalById.get(a.jadwalId);
                      const pet = jad ? lookups.petugasById.get(jad.petugasId) : undefined;
                      const shf = jad ? lookups.shiftById.get(jad.shiftId) : undefined;
                      const evalWaktu = evaluateAttendancePunctuality(a, shf);

                      const stClass =
                        a.status === 'Hadir'
                          ? 'bg-emerald-100 text-emerald-900'
                          : a.status === 'Izin'
                            ? 'bg-blue-100 text-blue-900'
                            : 'bg-rose-100 text-rose-900';

                      return (
                        <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{pet?.nama ?? '-'}</div>
                            <div className="text-xs text-slate-600 font-mono tabular-nums">
                              {jad?.tanggal ?? '-'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-800">
                            <span className="font-semibold">{shf?.nama ?? '-'}</span>{' '}
                            <span className="text-slate-600 font-mono tabular-nums">
                              ({shf?.mulai ?? '-'})
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-800 tabular-nums">
                            {a.masuk || '-'}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-800 tabular-nums">
                            {a.keluar || '-'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2.5 py-1 rounded font-bold text-[11px] ${stClass}`}
                            >
                              {a.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {evalWaktu === 'Terlambat' ? (
                              <span className="text-rose-800 font-bold">Terlambat</span>
                            ) : evalWaktu === 'Tepat Waktu' ? (
                              <span className="text-emerald-800 font-bold">Tepat Waktu</span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">{a.ket || '-'}</td>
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
