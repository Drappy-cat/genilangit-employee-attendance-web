'use client';

import React, { useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useHris } from '@/context/HrisContext';
import {
  evaluateAttendancePunctuality,
  getUnverifiedSchedules,
  isDateInRange,
} from '@/lib/hris-logic';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { EmployeeAttendancePanel } from '@/components/EmployeeAttendancePanel';
import { AttendanceStatusBadge, PunctualityText } from '@/components/StatusBadges';
import { ClipboardUserIcon, DownloadIcon, EditIcon, WarningIcon } from '@/components/Icons';

export default function AbsensiPage() {
  const { session } = useAuth();
  const { db, lookups, todayIso, openModal, exportCsv } = useHris();

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filterPetugasId, setFilterPetugasId] = useState('');

  const isEmployee = session?.role === 'karyawan';
  const loggedInEmployee =
    session?.role === 'karyawan' ? lookups.petugasById.get(session.petugasId) : undefined;

  const baseAbsensi = useMemo(() => {
    if (session?.role !== 'karyawan') return db.absensi;
    return db.absensi.filter(
      (a) => lookups.jadwalById.get(a.jadwalId)?.petugasId === session.petugasId
    );
  }, [db.absensi, lookups.jadwalById, session]);

  const filteredAbsensi = useMemo(() => {
    const list = baseAbsensi.filter((a) => {
      const jad = lookups.jadwalById.get(a.jadwalId);
      const tgl = jad?.tanggal ?? '';
      if ((fromDate || toDate) && !isDateInRange(tgl, fromDate, toDate)) {
        return false;
      }
      if (!isEmployee && filterPetugasId) {
        return jad?.petugasId === Number(filterPetugasId);
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const tglA = lookups.jadwalById.get(a.jadwalId)?.tanggal ?? '';
      const tglB = lookups.jadwalById.get(b.jadwalId)?.tanggal ?? '';
      return tglB.localeCompare(tglA) || b.id - a.id;
    });
  }, [baseAbsensi, filterPetugasId, fromDate, isEmployee, lookups.jadwalById, toDate]);

  const { unverified, stats } = useMemo(() => {
    const unv = isEmployee ? [] : getUnverifiedSchedules(db.jadwal, db.absensi, todayIso);
    let hadir = 0;
    let tepatWaktu = 0;
    let terlambat = 0;
    let izinSakit = 0;

    for (const a of filteredAbsensi) {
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
        total: filteredAbsensi.length,
        hadir,
        tepatWaktu,
        terlambat,
        izinSakit,
      },
    };
  }, [db.absensi, db.jadwal, filteredAbsensi, isEmployee, lookups.jadwalById, lookups.shiftById, todayIso]);

  function applyCurrentMonthFilter() {
    if (!todayIso) return;
    setFromDate(`${todayIso.slice(0, 7)}-01`);
    setToDate(todayIso);
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            {isEmployee ? 'Portal Absensi Karyawan' : 'Pencatatan Absensi & Kehadiran'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5">
            {isEmployee
              ? 'Catat kehadiran masuk, jam pulang, pos jaga, atau pengajuan izin/sakit secara mandiri.'
              : 'Pantau jam masuk, jam pulang, keterlambatan, dan lengkapi jadwal yang belum diabsen.'}
          </p>
        </div>

        {!isEmployee && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportCsv('absensi')}
              className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
            >
              <DownloadIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC] shrink-0" />
              <span>Unduh Excel (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => openModal('absensi')}
              className="bg-forest-700 hover:bg-forest-800 text-white px-3.5 sm:px-4 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
            >
              <ClipboardUserIcon className="w-4 h-4 shrink-0" />
              <span>Catat Absensi</span>
            </button>
          </div>
        )}
      </div>

      <DataViewState>
        <div className="space-y-5 sm:space-y-6">
          {isEmployee && loggedInEmployee && (
            <EmployeeAttendancePanel petugas={loggedInEmployee} />
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230]">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[#B7C9BE] uppercase">
                {isEmployee ? 'Catatan Saya' : 'Total Catatan'}
              </span>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-[#F1F5F3] mt-1 tabular-nums">
                {stats.total}
              </div>
            </div>
            <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230]">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[#B7C9BE] uppercase">
                Tepat Waktu
              </span>
              <div className="text-2xl font-extrabold text-emerald-800 dark:text-[#A7F3D0] mt-1 tabular-nums">
                {stats.tepatWaktu}
              </div>
            </div>
            <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230]">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[#B7C9BE] uppercase">
                Terlambat
              </span>
              <div className="text-2xl font-extrabold text-rose-800 dark:text-[#FECDD3] mt-1 tabular-nums">
                {stats.terlambat}
              </div>
            </div>
            <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230]">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[#B7C9BE] uppercase">
                Izin / Sakit
              </span>
              <div className="text-2xl font-extrabold text-blue-900 dark:text-[#BFDBFE] mt-1 tabular-nums">
                {stats.izinSakit}
              </div>
            </div>
          </div>

          {unverified.length > 0 && (
            <section
              aria-label="Jadwal lampau yang memerlukan verifikasi"
              className="bg-amber-50 dark:bg-[#2E1E08] border border-amber-300 dark:border-amber-700 p-4 rounded-xl space-y-3"
            >
              <div className="flex items-start gap-3 text-amber-900 dark:text-[#FDE68A]">
                <WarningIcon className="w-5 h-5 text-amber-800 dark:text-[#FDE68A] shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold">
                    Perlu Dicek Admin ({unverified.length} Jadwal Belum Diabsen)
                  </p>
                  <p className="mt-0.5 text-amber-900 dark:text-amber-100">
                    Ada jadwal sebelumnya yang belum tercatat absennya. Mohon cek dulu bersama petugas terkait sebelum menentukan status Hadir, Izin, Sakit, atau Alpa.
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
                      className="bg-white dark:bg-[#102017] border border-amber-200 dark:border-[#528066] rounded-lg px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="text-xs min-w-0">
                        <p className="font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                          {pet?.nama ?? '-'}
                        </p>
                        <p className="text-slate-600 dark:text-[#B7C9BE] font-mono text-[11px] tabular-nums">
                          {j.tanggal} | {shf?.nama ?? '-'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openModal('absensi', j.id)}
                        className="w-full sm:w-auto px-3.5 min-h-[44px] rounded-md bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shrink-0 transition-colors"
                      >
                        Cek &amp; Catat Status
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="bg-white dark:bg-[#102017] p-3.5 sm:p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-2.5">
              <div>
                <label
                  htmlFor="absensi-filter-from"
                  className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1 uppercase"
                >
                  Dari Tanggal
                </label>
                <input
                  id="absensi-filter-from"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full lg:w-auto border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3]"
                />
              </div>
              <div>
                <label
                  htmlFor="absensi-filter-to"
                  className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1 uppercase"
                >
                  Sampai Tanggal
                </label>
                <input
                  id="absensi-filter-to"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full lg:w-auto border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3]"
                />
              </div>

              {!isEmployee && (
                <div>
                  <label
                    htmlFor="absensi-filter-staff"
                    className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1 uppercase"
                  >
                    Filter Petugas
                  </label>
                  <select
                    id="absensi-filter-staff"
                    value={filterPetugasId}
                    onChange={(e) => setFilterPetugasId(e.target.value)}
                    className="w-full lg:w-auto border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-base sm:text-xs font-semibold text-slate-900 dark:text-[#F1F5F3]"
                  >
                    <option value="">Semua Petugas</option>
                    {db.petugas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 sm:flex gap-2">
                <button
                  type="button"
                  onClick={applyCurrentMonthFilter}
                  className="px-3.5 min-h-[44px] rounded-lg bg-slate-100 dark:bg-[#162B1F] hover:bg-slate-200 dark:hover:bg-[#1E3A2A] border border-transparent dark:border-[#528066] text-xs font-bold text-slate-800 dark:text-[#F1F5F3] transition-colors"
                >
                  Bulan Ini
                </button>
                {(fromDate || toDate || filterPetugasId) && (
                  <button
                    type="button"
                    onClick={() => {
                      setFromDate('');
                      setToDate('');
                      setFilterPetugasId('');
                    }}
                    className="px-3.5 min-h-[44px] rounded-lg bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] border border-slate-300 dark:border-[#528066] text-xs font-bold text-slate-800 dark:text-[#F1F5F3] transition-colors"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-[#234230] flex flex-wrap items-center justify-between gap-2 bg-[#fafbfa] dark:bg-[#162B1F]">
              <h2 className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm">
                {isEmployee ? 'Riwayat Absensi Saya' : 'Riwayat Catatan Absensi'}
              </h2>
              <span className="text-xs text-slate-600 dark:text-[#B7C9BE] font-medium tabular-nums">
                Menampilkan {filteredAbsensi.length} catatan (One-to-One per jadwal)
              </span>
            </div>

            {filteredAbsensi.length === 0 ? (
              <EmptyState
                title={
                  fromDate || toDate || filterPetugasId
                    ? 'Tidak Ada Catatan Absensi pada Filter Ini'
                    : 'Belum Ada Data Absensi'
                }
                description={
                  fromDate || toDate || filterPetugasId
                    ? 'Ubah rentang tanggal atau setel ulang filter untuk melihat riwayat absensi.'
                    : 'Belum ada presensi yang tercatat pada sistem.'
                }
                actionLabel={
                  fromDate || toDate || filterPetugasId
                    ? 'Setel Ulang Filter'
                    : isEmployee
                      ? undefined
                      : 'Catat Absensi Pertama'
                }
                onAction={
                  fromDate || toDate || filterPetugasId
                    ? () => {
                        setFromDate('');
                        setToDate('');
                        setFilterPetugasId('');
                      }
                    : isEmployee
                      ? undefined
                      : () => openModal('absensi')
                }
              />
            ) : (
              <>
                <div className="md:hidden divide-y divide-slate-100 dark:divide-[#234230]">
                  {filteredAbsensi.map((a) => {
                    const jad = lookups.jadwalById.get(a.jadwalId);
                    const pet = jad ? lookups.petugasById.get(jad.petugasId) : undefined;
                    const shf = jad ? lookups.shiftById.get(jad.shiftId) : undefined;
                    const evalWaktu = evaluateAttendancePunctuality(a, shf);

                    return (
                      <div key={a.id} className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm truncate">
                              {pet?.nama ?? '-'}
                            </p>
                            <p className="text-slate-600 dark:text-[#B7C9BE] font-mono tabular-nums">
                              {jad?.tanggal ?? '-'} | {shf?.nama ?? '-'} ({shf?.mulai ?? '-'})
                            </p>
                          </div>
                          <AttendanceStatusBadge status={a.status} />
                        </div>

                        <div className="grid grid-cols-3 gap-2 bg-[#fafbfa] dark:bg-[#162B1F] p-2.5 rounded-lg border border-slate-100 dark:border-[#234230] tabular-nums">
                          <div>
                            <span className="text-[11px] block text-slate-600 dark:text-[#B7C9BE]">
                              Masuk
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-[#F1F5F3]">
                              {a.masuk || '-'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] block text-slate-600 dark:text-[#B7C9BE]">
                              Keluar
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-[#F1F5F3]">
                              {a.keluar || '-'}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] block text-slate-600 dark:text-[#B7C9BE]">
                              Evaluasi
                            </span>
                            <PunctualityText value={evalWaktu} />
                          </div>
                        </div>

                        {a.ket && (
                          <p className="text-slate-700 dark:text-[#B7C9BE]">Catatan: {a.ket}</p>
                        )}

                        {!isEmployee && (
                          <button
                            type="button"
                            onClick={() => openModal('edit-absensi', a.id)}
                            aria-label={`Edit absensi ${pet?.nama ?? 'petugas'} tanggal ${jad?.tanggal ?? ''}`}
                            className="w-full min-h-[44px] rounded-lg bg-slate-50 dark:bg-[#162B1F] hover:bg-slate-100 dark:hover:bg-[#1E3A2A] text-forest-800 dark:text-[#A7F3D0] border border-slate-200 dark:border-[#528066] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <EditIcon className="w-4 h-4 shrink-0" />
                            <span>Edit Absensi</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#162B1F] text-slate-700 dark:text-[#B7C9BE] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-[#234230]">
                      <tr>
                        <th className="py-3.5 px-4">Tgl & Petugas</th>
                        <th className="py-3.5 px-4">Shift Kerja</th>
                        <th className="py-3.5 px-4">Jam Masuk</th>
                        <th className="py-3.5 px-4">Jam Keluar</th>
                        <th className="py-3.5 px-4">Status Kehadiran</th>
                        <th className="py-3.5 px-4">Evaluasi Waktu</th>
                        <th className="py-3.5 px-4">Keterangan</th>
                        {!isEmployee && <th className="py-3.5 px-4 text-right">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#234230]">
                      {filteredAbsensi.map((a) => {
                        const jad = lookups.jadwalById.get(a.jadwalId);
                        const pet = jad ? lookups.petugasById.get(jad.petugasId) : undefined;
                        const shf = jad ? lookups.shiftById.get(jad.shiftId) : undefined;
                        const evalWaktu = evaluateAttendancePunctuality(a, shf);

                        return (
                          <tr
                            key={a.id}
                            className="hover:bg-slate-50 dark:hover:bg-[#162B1F]/70 transition-colors"
                          >
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                                {pet?.nama ?? '-'}
                              </div>
                              <div className="text-xs text-slate-600 dark:text-[#B7C9BE] font-mono tabular-nums">
                                {jad?.tanggal ?? '-'}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-800 dark:text-[#F1F5F3]">
                              <span className="font-semibold">{shf?.nama ?? '-'}</span>{' '}
                              <span className="text-slate-600 dark:text-[#B7C9BE] font-mono tabular-nums">
                                ({shf?.mulai ?? '-'})
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-slate-800 dark:text-[#F1F5F3] tabular-nums">
                              {a.masuk || '-'}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-slate-800 dark:text-[#F1F5F3] tabular-nums">
                              {a.keluar || '-'}
                            </td>
                            <td className="py-3.5 px-4">
                              <AttendanceStatusBadge status={a.status} />
                            </td>
                            <td className="py-3.5 px-4">
                              <PunctualityText value={evalWaktu} />
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 dark:text-[#B7C9BE]">
                              {a.ket || '-'}
                            </td>
                            {!isEmployee && (
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openModal('edit-absensi', a.id)}
                                  aria-label={`Edit absensi ${pet?.nama ?? 'petugas'} tanggal ${jad?.tanggal ?? ''}`}
                                  className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg bg-slate-100 dark:bg-[#162B1F] hover:bg-slate-200 dark:hover:bg-[#1E3A2A] text-forest-800 dark:text-[#A7F3D0] border border-slate-200 dark:border-[#528066] text-xs font-bold transition-colors"
                                >
                                  <EditIcon className="w-3.5 h-3.5 shrink-0" />
                                  <span>Edit</span>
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
        </div>
      </DataViewState>
    </div>
  );
}
