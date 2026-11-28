'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useHris } from '@/context/HrisContext';
import {
  formatCurrentTimeWib,
  getInitials,
  getRelativeDateStr,
  POS_JAGA_OPTIONS,
  resolveEffectiveSubmitTime,
  resolveEmployeeAttendanceState,
} from '@/lib/hris-logic';
import { AttendanceStatusBadge, getAvatarToneClass } from '@/components/StatusBadges';
import { CheckIcon, ClockIcon, WarningIcon } from '@/components/Icons';
import {
  ScenicBackdropLayers,
  ScenicCaptionBar,
  useScenicRotation,
} from '@/components/ScenicBackdrop';
import type { AbsensiStatus, Petugas } from '@/types/hris';

const INPUT_CLASS =
  'w-full border border-slate-300 dark:border-[#528066] rounded-lg px-3 min-h-[44px] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3] bg-white dark:bg-[#09130D]';

export function EmployeeAttendancePanel({ petugas }: { petugas: Petugas }) {
  const { db, lookups, todayIso, submitSelfAttendance, checkoutAbsensi } = useHris();
  const scenic = useScenicRotation(10000);

  const attendanceState = useMemo(
    () => resolveEmployeeAttendanceState(db.jadwal, db.absensi, petugas.id, todayIso),
    [db.absensi, db.jadwal, petugas.id, todayIso]
  );

  const [selectedJadwalId, setSelectedJadwalId] = useState<number>(0);
  const [selectedShiftId, setSelectedShiftId] = useState<number>(db.shift[0]?.id ?? 1);
  const [status, setStatus] = useState<AbsensiStatus>('Hadir');
  const [masukTime, setMasukTime] = useState<string>('');
  const [keluarTime, setKeluarTime] = useState<string>('');
  const [hasEditedMasuk, setHasEditedMasuk] = useState(false);
  const [hasEditedKeluar, setHasEditedKeluar] = useState(false);
  const [posJaga, setPosJaga] = useState<string>(POS_JAGA_OPTIONS[0]);
  const [catatan, setCatatan] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const syncClock = () => {
      const nowWib = formatCurrentTimeWib();
      setMasukTime(nowWib);
      setKeluarTime(nowWib);
    };
    const t = window.setTimeout(syncClock, 0);
    const onVisibility = () => {
      if (!document.hidden) {
        const nowWib = formatCurrentTimeWib();
        setMasukTime((prev) => (hasEditedMasuk ? prev : nowWib));
        setKeluarTime((prev) => (hasEditedKeluar ? prev : nowWib));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hasEditedKeluar, hasEditedMasuk]);

  const tomorrowIso = useMemo(() => {
    if (!todayIso) return '';
    const [y, m, d] = todayIso.split('-').map(Number);
    if (!y || !m || !d) return '';
    return getRelativeDateStr(1, new Date(y, m - 1, d));
  }, [todayIso]);

  const tomorrowJadwal = useMemo(() => {
    if (!tomorrowIso) return undefined;
    return db.jadwal.find((j) => j.petugasId === petugas.id && j.tanggal === tomorrowIso);
  }, [db.jadwal, petugas.id, tomorrowIso]);

  const pendingTaskCount = useMemo(
    () =>
      db.penugasan.filter((p) => p.petugasId === petugas.id && p.status !== 'Selesai').length,
    [db.penugasan, petugas.id]
  );

  const effectiveJadwalId =
    attendanceState.mode === 'scheduled'
      ? attendanceState.availableTodayJadwals.some((j) => j.id === selectedJadwalId)
        ? selectedJadwalId
        : (attendanceState.availableTodayJadwals[0]?.id ?? 0)
      : 0;

  const effectiveShiftId = db.shift.some((s) => s.id === selectedShiftId)
    ? selectedShiftId
    : (db.shift[0]?.id ?? 0);

  const jabatanName = lookups.jabatanById.get(petugas.jabatanId)?.nama ?? 'Petugas Wisata';
  const tomorrowShift = tomorrowJadwal ? lookups.shiftById.get(tomorrowJadwal.shiftId) : undefined;

  async function handleCheckInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const finalTime = resolveEffectiveSubmitTime(
        masukTime,
        hasEditedMasuk,
        formatCurrentTimeWib()
      );
      await submitSelfAttendance({
        petugasId: petugas.id,
        tanggal: todayIso,
        jadwalId: attendanceState.mode === 'scheduled' ? effectiveJadwalId : undefined,
        shiftId: attendanceState.mode === 'walk-in' ? effectiveShiftId : undefined,
        status,
        masuk: finalTime,
        pos: status === 'Hadir' ? posJaga : '',
        catatan,
      });
      setCatatan('');
      setHasEditedMasuk(false);
      setHasEditedKeluar(false);
      setKeluarTime(formatCurrentTimeWib());
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mencatat absensi Anda.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (attendanceState.mode !== 'checkout-required') return;
    setSubmitting(true);
    setFormError(null);
    try {
      const finalOut = resolveEffectiveSubmitTime(
        keluarTime,
        hasEditedKeluar,
        formatCurrentTimeWib()
      );
      await checkoutAbsensi(attendanceState.activeAbsensi.id, finalOut);
      setHasEditedKeluar(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mencatat jam pulang.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-label="Sesi absensi mandiri karyawan" className="space-y-4">
      <div className="relative overflow-hidden bg-forest-950 border border-[#2F6143] text-white rounded-xl p-4 sm:p-5 shadow-md">
        <ScenicBackdropLayers
          activeIndex={scenic.activeIndex}
          scrimClassName="bg-gradient-to-br from-[#0B2314]/88 via-[#0F381E]/78 to-[#0B2314]/92"
        />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-11 h-11 rounded-full font-extrabold text-sm flex items-center justify-center shrink-0 ${getAvatarToneClass(
                  petugas.jabatanId
                )}`}
              >
                {getInitials(petugas.nama)}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                  Sesi Aktif Karyawan | {todayIso || '-'}
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold truncate">{petugas.nama}</h2>
                <p className="text-xs text-emerald-100 truncate">{jabatanName}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex gap-2 shrink-0">
              <Link
                href="/jadwal"
                className="px-3 min-h-[44px] rounded-lg bg-black/35 hover:bg-black/55 border border-white/20 text-white text-xs font-semibold inline-flex items-center justify-center transition-colors"
              >
                Jadwal Saya
              </Link>
              <Link
                href="/penugasan"
                className="px-3 min-h-[44px] rounded-lg bg-white text-forest-950 hover:bg-emerald-50 text-xs font-bold inline-flex items-center justify-center transition-colors tabular-nums"
              >
                Tugas ({pendingTaskCount})
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/15 text-xs">
            <div className="bg-black/35 backdrop-blur-xs border border-white/10 rounded-lg px-3.5 py-2.5">
              <span className="text-[11px] text-emerald-200 block font-semibold">
                Shift Besok ({tomorrowIso || '-'})
              </span>
              <span className="font-bold text-white tabular-nums">
                {tomorrowShift
                  ? `${tomorrowShift.nama} (${tomorrowShift.mulai} - ${tomorrowShift.selesai})`
                  : 'Belum ada jadwal terdaftar'}
              </span>
            </div>
            <div className="bg-black/35 backdrop-blur-xs border border-white/10 rounded-lg px-3.5 py-2.5">
              <span className="text-[11px] text-emerald-200 block font-semibold">
                Status Penugasan Lapangan
              </span>
              <span className="font-bold text-white tabular-nums">
                {pendingTaskCount > 0
                  ? `${pendingTaskCount} tugas menunggu diselesaikan`
                  : 'Semua penugasan Anda tuntas'}
              </span>
            </div>
          </div>

          <ScenicCaptionBar rotation={scenic} variant="compact" />
        </div>
      </div>

      <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] p-4 sm:p-5 space-y-4">
        {formError && (
          <div
            role="alert"
            className="bg-rose-50 dark:bg-[#3B0D18] border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-[#FECDD3] px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-start gap-2"
          >
            <WarningIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {attendanceState.mode === 'checkout-required' ? (
          <form onSubmit={(e) => void handleCheckoutSubmit(e)} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#234230]">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F3]">
                  Anda Sedang Bertugas Hari Ini
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#B7C9BE] mt-0.5 tabular-nums">
                  {lookups.shiftById.get(attendanceState.activeJadwal.shiftId)?.nama ?? 'Shift'} | Masuk pukul{' '}
                  <strong className="text-slate-900 dark:text-[#F1F5F3]">
                    {attendanceState.activeAbsensi.masuk || '-'} WIB
                  </strong>
                </p>
              </div>
              <AttendanceStatusBadge
                status={attendanceState.activeAbsensi.status}
                jamMasuk={attendanceState.activeAbsensi.masuk}
              />
            </div>

            {attendanceState.activeAbsensi.ket && (
              <p className="text-xs text-slate-700 dark:text-[#B7C9BE] bg-[#fafbfa] dark:bg-[#162B1F] p-3 rounded-lg border border-slate-200 dark:border-[#234230]">
                Catatan Check-in: <strong>{attendanceState.activeAbsensi.ket}</strong>
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label
                  htmlFor="self-checkout-time"
                  className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                >
                  Jam Pulang (WIB)
                </label>
                <div className="flex gap-2">
                  <input
                    id="self-checkout-time"
                    type="time"
                    required
                    value={keluarTime}
                    onChange={(e) => {
                      setKeluarTime(e.target.value);
                      setHasEditedKeluar(true);
                    }}
                    className={`${INPUT_CLASS} min-w-0 flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setKeluarTime(formatCurrentTimeWib());
                      setHasEditedKeluar(true);
                    }}
                    className="px-3 min-h-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] text-xs font-bold whitespace-nowrap shrink-0 hover:bg-slate-100 dark:hover:bg-[#1E3A2A]"
                  >
                    Jam Sekarang
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ClockIcon className="w-4 h-4" />
                <span>{submitting ? 'Menyimpan...' : 'Catat Jam Pulang Sekarang'}</span>
              </button>
            </div>
          </form>
        ) : attendanceState.mode === 'completed-today' ? (
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-[#0A3622] text-emerald-900 dark:text-[#A7F3D0] flex items-center justify-center shrink-0">
                <CheckIcon className="w-5 h-5" />
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F3]">
                  Absensi Hari Ini Sudah Tercatat Lengkap
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#B7C9BE] leading-relaxed">
                  Terima kasih, pencatatan absensi Anda untuk {todayIso} sudah tersimpan. Shift dadakan mandiri dibatasi 1 kali per hari; shift tambahan hari ini hanya dapat dicatat bila Admin SDM sudah menjadwalkannya.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {attendanceState.todayAbsensis.map((abs) => (
                <div
                  key={abs.id}
                  className="px-3 py-2 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] text-xs flex items-center gap-2 tabular-nums"
                >
                  <AttendanceStatusBadge status={abs.status} jamMasuk={abs.masuk} />
                  {abs.keluar && (
                    <span className="text-slate-700 dark:text-[#B7C9BE] font-mono">
                      Pulang {abs.keluar}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleCheckInSubmit(e)} className="space-y-4">
            <div className="pb-3 border-b border-slate-100 dark:border-[#234230]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F3]">
                {attendanceState.mode === 'scheduled'
                  ? 'Konfirmasi Kehadiran Shift Hari Ini'
                  : 'Catat Absensi Mandiri Hari Ini (Belum Ada Jadwal)'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#B7C9BE] mt-0.5">
                {attendanceState.mode === 'scheduled'
                  ? 'Pilih jadwal shift Anda hari ini lalu catat hadir, izin, atau sakit.'
                  : 'Karena belum terjadwal hari ini, pilih shift kerja Anda agar sistem otomatis membuatkan jadwal dan menyimpan absensi.'}
              </p>
            </div>

            {attendanceState.mode === 'scheduled' ? (
              <div>
                <label
                  htmlFor="self-jadwal-select"
                  className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                >
                  Jadwal Shift Anda Hari Ini
                </label>
                <select
                  id="self-jadwal-select"
                  value={effectiveJadwalId}
                  onChange={(e) => setSelectedJadwalId(Number(e.target.value))}
                  className={INPUT_CLASS}
                >
                  {attendanceState.availableTodayJadwals.map((j) => {
                    const shf = lookups.shiftById.get(j.shiftId);
                    return (
                      <option key={j.id} value={j.id}>
                        {shf?.nama ?? 'Shift'} ({shf?.mulai ?? '-'} - {shf?.selesai ?? '-'}) | {j.ket || 'Reguler'}
                      </option>
                    );
                  })}
                </select>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="self-shift-select"
                  className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                >
                  Pilih Shift Kerja Hari Ini
                </label>
                <select
                  id="self-shift-select"
                  value={effectiveShiftId}
                  onChange={(e) => setSelectedShiftId(Number(e.target.value))}
                  className={INPUT_CLASS}
                >
                  {db.shift.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} ({s.mulai} - {s.selesai} WIB)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <span className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5">
                Status Kehadiran
              </span>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pilih status kehadiran">
                {(['Hadir', 'Izin', 'Sakit'] as AbsensiStatus[]).map((option) => {
                  const selected = status === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setStatus(option)}
                      className={`min-h-[44px] rounded-lg text-xs font-bold border transition-colors ${
                        selected
                          ? 'bg-forest-700 border-forest-700 text-white'
                          : 'bg-slate-50 dark:bg-[#162B1F] border-slate-300 dark:border-[#528066] text-slate-800 dark:text-[#F1F5F3] hover:bg-slate-100 dark:hover:bg-[#1E3A2A]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            {status === 'Hadir' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="self-masuk-time"
                    className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                  >
                    Jam Masuk (WIB)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="self-masuk-time"
                      type="time"
                      required
                      value={masukTime}
                      onChange={(e) => {
                        setMasukTime(e.target.value);
                        setHasEditedMasuk(true);
                      }}
                      className={`${INPUT_CLASS} min-w-0 flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setMasukTime(formatCurrentTimeWib());
                        setHasEditedMasuk(true);
                      }}
                      className="px-3 min-h-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] text-xs font-bold whitespace-nowrap shrink-0 hover:bg-slate-100 dark:hover:bg-[#1E3A2A]"
                    >
                      Jam Sekarang
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="self-pos-select"
                    className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                  >
                    Area / Pos Jaga Hari Ini
                  </label>
                  <select
                    id="self-pos-select"
                    value={posJaga}
                    onChange={(e) => setPosJaga(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {POS_JAGA_OPTIONS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="self-absen-catatan"
                className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
              >
                {status === 'Hadir' ? 'Catatan Tambahan (Opsional)' : 'Alasan Izin / Keterangan Sakit *'}
              </label>
              <input
                id="self-absen-catatan"
                type="text"
                required={status !== 'Hadir'}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder={
                  status === 'Hadir'
                    ? 'Contoh: Pengganti shift atau kondisi area wisata'
                    : 'Tuliskan alasan izin atau keterangan sakit Anda'
                }
                className={INPUT_CLASS}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-5 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-2"
            >
              <CheckIcon className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Menyimpan...'
                  : status === 'Hadir'
                    ? 'Catat Hadir Sekarang'
                    : `Simpan Catatan ${status}`}
              </span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
