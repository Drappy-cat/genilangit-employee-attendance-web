'use client';

import React, { useMemo, useState } from 'react';
import { useHris } from '@/context/HrisContext';
import {
  buildParkZonePlacements,
  formatPosKeterangan,
  GENILANGIT_PARK_ZONES,
  getInitials,
} from '@/lib/hris-logic';
import { AttendanceStatusBadge, getAvatarToneClass } from '@/components/StatusBadges';
import {
  CalendarIcon,
  CheckIcon,
  MapPinIcon,
  UsersIcon,
  WarningIcon,
} from '@/components/Icons';

interface GenilangitPlacementMapProps {
  mode: 'preview' | 'admin';
  id?: string;
}

const GOOGLE_MAPS_SEARCH_URL =
  'https://www.google.com/maps/search/?api=1&query=Taman+Wisata+Alam+Genilangit+Poncol+Magetan';
const GOOGLE_MAPS_EMBED_URL =
  'https://maps.google.com/maps?q=Taman%20Wisata%20Alam%20Genilangit%2C%20Poncol%2C%20Magetan&t=&z=16&ie=UTF8&iwloc=&output=embed';

export function GenilangitPlacementMap({ mode, id }: GenilangitPlacementMapProps) {
  const { db, lookups, todayIso, addJadwal } = useHris();

  const [selectedZoneId, setSelectedZoneId] = useState<string>(GENILANGIT_PARK_ZONES[3].id);
  const [mapTab, setMapTab] = useState<'zone' | 'gmaps'>('zone');

  const [assignPetugasId, setAssignPetugasId] = useState<number>(
    lookups.activePetugas[0]?.id ?? 1
  );
  const [assignShiftId, setAssignShiftId] = useState<number>(db.shift[0]?.id ?? 1);
  const [submitting, setSubmitting] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [assignSuccess, setAssignSuccess] = useState<string | null>(null);

  const placements = useMemo(
    () =>
      buildParkZonePlacements(
        db.petugas,
        db.jabatan,
        db.shift,
        db.jadwal,
        db.absensi,
        todayIso
      ),
    [db.absensi, db.jabatan, db.jadwal, db.petugas, db.shift, todayIso]
  );

  const selectedSummary = useMemo(
    () => placements.find((p) => p.zone.id === selectedZoneId) ?? placements[0],
    [placements, selectedZoneId]
  );

  const totalAssignedToday = useMemo(
    () => placements.reduce((acc, item) => acc + item.assignedToday.length, 0),
    [placements]
  );

  const effectivePetugasId = lookups.activePetugas.some((p) => p.id === assignPetugasId)
    ? assignPetugasId
    : (lookups.activePetugas[0]?.id ?? 0);

  const effectiveShiftId = db.shift.some((s) => s.id === assignShiftId)
    ? assignShiftId
    : (db.shift[0]?.id ?? 0);

  async function handleAssignZone(e: React.FormEvent) {
    e.preventDefault();
    if (mode !== 'admin' || !selectedSummary) return;
    if (!effectivePetugasId || !effectiveShiftId) {
      setAssignError('Pilih karyawan aktif dan shift terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setAssignError(null);
    setAssignSuccess(null);

    try {
      const targetDate = todayIso || new Date().toISOString().slice(0, 10);
      await addJadwal({
        petugasId: effectivePetugasId,
        shiftId: effectiveShiftId,
        tanggal: targetDate,
        ket: formatPosKeterangan(selectedSummary.zone.nama, 'Penempatan via Peta Wisata'),
      });
      const staffName = lookups.petugasById.get(effectivePetugasId)?.nama ?? 'Karyawan';
      setAssignSuccess(
        `${staffName} berhasil ditempatkan di pos ${selectedSummary.zone.nama}.`
      );
    } catch (err) {
      setAssignError(
        err instanceof Error ? err.message : 'Gagal menetapkan penempatan karyawan.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelectZone(zoneId: string) {
    setSelectedZoneId(zoneId);
    setAssignError(null);
    setAssignSuccess(null);
  }

  return (
    <section
      id={id}
      aria-label="Peta Penempatan dan Posisi Karyawan Genilangit"
      className="bg-white/95 dark:bg-[#102017]/95 backdrop-blur-md rounded-2xl border border-[#e2e7e2] dark:border-[#2F6143] shadow-lg overflow-hidden"
    >
      <div className="p-4 sm:px-6 border-b border-[#e2e7e2] dark:border-[#234230] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#fafbfa] dark:bg-[#123320]">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-lg bg-forest-700 text-white flex items-center justify-center shrink-0">
            <MapPinIcon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F1F5F3] leading-snug">
              Peta Lokasi &amp; Penempatan Karyawan Genilangit
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#B7C9BE] mt-0.5">
              Klik titik spot di peta atau tombol zona di bawah untuk melihat posisi tugas karyawan ({totalAssignedToday} terjadwal hari ini di 7 titik pos).
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Pilih tampilan peta"
          className="grid grid-cols-2 sm:flex items-center gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#09130D] border border-slate-200 dark:border-[#234230] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mapTab === 'zone'}
            onClick={() => setMapTab('zone')}
            className={`px-3 min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
              mapTab === 'zone'
                ? 'bg-white dark:bg-[#162B1F] text-forest-900 dark:text-[#A7F3D0] shadow-xs'
                : 'text-slate-700 dark:text-[#B7C9BE] hover:text-slate-950'
            }`}
          >
            Peta 7 Pos Wisata
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mapTab === 'gmaps'}
            onClick={() => setMapTab('gmaps')}
            className={`px-3 min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
              mapTab === 'gmaps'
                ? 'bg-white dark:bg-[#162B1F] text-forest-900 dark:text-[#A7F3D0] shadow-xs'
                : 'text-slate-700 dark:text-[#B7C9BE] hover:text-slate-950'
            }`}
          >
            Google Maps Lokasi
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {mapTab === 'zone' ? (
          <div
            className={
              mode === 'admin'
                ? 'grid grid-cols-1 xl:grid-cols-12 gap-4 items-start'
                : 'space-y-4'
            }
          >
            <div className={mode === 'admin' ? 'xl:col-span-7 space-y-3' : 'space-y-3'}>
              {/* Kanvas Peta Topografi Interaktif */}
              <div className="relative w-full aspect-[4/3] sm:aspect-[16/9] rounded-xl overflow-hidden border border-emerald-200 dark:border-[#2F6143] bg-gradient-to-b from-[#e4f2e8] via-[#d2e9da] to-[#c2dfc9] dark:from-[#0a2315] dark:via-[#10301e] dark:to-[#163b26]">
                <svg
                  viewBox="0 0 800 440"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {/* Lereng & kontur pegunungan Lawu */}
                  <path
                    d="M0,125 Q180,60 400,95 T800,115 L800,440 L0,440 Z"
                    fill="currentColor"
                    className="text-emerald-900/5 dark:text-emerald-200/5"
                  />
                  <path
                    d="M0,210 Q240,150 480,190 T800,175 L800,440 L0,440 Z"
                    fill="currentColor"
                    className="text-emerald-900/6 dark:text-emerald-200/5"
                  />
                  <path
                    d="M0,315 Q280,270 540,305 T800,285 L800,440 L0,440 Z"
                    fill="currentColor"
                    className="text-emerald-950/8 dark:text-black/15"
                  />

                  {/* Jalan utama Desa Genilangit & jalur trekking */}
                  <path
                    d="M0,388 Q180,360 400,330 T780,320"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeLinecap="round"
                    className="text-slate-700/20 dark:text-white/15"
                  />
                  <path
                    d="M120,356 Q280,338 400,273 Q310,230 248,189 Q340,130 432,97"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeDasharray="8 7"
                    strokeLinecap="round"
                    className="text-forest-800/45 dark:text-emerald-300/45"
                  />
                  <path
                    d="M400,273 Q510,235 560,202"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeDasharray="6 6"
                    strokeLinecap="round"
                    className="text-forest-800/35 dark:text-emerald-300/35"
                  />
                  <path
                    d="M400,273 Q540,285 624,304"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeDasharray="6 6"
                    strokeLinecap="round"
                    className="text-forest-800/35 dark:text-emerald-300/35"
                  />

                  {/* Simbol pepohonan pinus subtle */}
                  {[
                    [82, 132],
                    [125, 165],
                    [165, 128],
                    [200, 155],
                    [650, 118],
                    [695, 150],
                    [738, 125],
                    [720, 232],
                  ].map(([cx, cy], idx) => (
                    <g key={idx} transform={`translate(${cx}, ${cy})`}>
                      <polygon
                        points="0,-16 -10,6 10,6"
                        fill="currentColor"
                        className="text-forest-800/22 dark:text-emerald-300/20"
                      />
                    </g>
                  ))}
                </svg>

                {/* Label Zona Arah Peta */}
                <div className="absolute top-2 left-2 pointer-events-none">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#09130D]/85 border border-emerald-200 dark:border-[#2F6143] text-[10px] font-bold text-forest-950 dark:text-[#A7F3D0] shadow-xs">
                    Lereng Lawu (Atas)
                  </span>
                </div>

                {/* 7 Pin Pos Interaktif */}
                {placements.map((item) => {
                  const isSelected = item.zone.id === selectedSummary?.zone.id;
                  const countToday = item.assignedToday.length;
                  const hasActiveHadir = item.hadirCount > 0;
                  return (
                    <button
                      key={item.zone.id}
                      type="button"
                      onClick={() => handleSelectZone(item.zone.id)}
                      aria-pressed={isSelected}
                      aria-label={`Pilih zona ${item.zone.nama}, ${countToday} petugas hari ini`}
                      style={{ left: `${item.zone.xPct}%`, top: `${item.zone.yPct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] px-2 py-1 rounded-full flex items-center justify-center gap-1.5 transition-all focus:outline-none focus:ring-2 focus:ring-forest-600 ${
                        isSelected
                          ? 'z-20 bg-forest-950 dark:bg-emerald-500 text-white dark:text-forest-950 ring-4 ring-white/90 dark:ring-[#09130D] scale-105 shadow-xl font-extrabold'
                          : hasActiveHadir
                            ? 'z-10 bg-white dark:bg-[#102017] text-forest-900 dark:text-[#F1F5F3] border-2 border-forest-700 dark:border-emerald-400 hover:scale-105 shadow-md font-bold'
                            : 'z-10 bg-white/95 dark:bg-[#162B1F] text-slate-800 dark:text-[#E2ECE6] border border-slate-400 dark:border-[#528066] hover:border-forest-700 shadow-sm font-bold'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          hasActiveHadir
                            ? 'bg-emerald-500'
                            : countToday > 0
                              ? 'bg-amber-400'
                              : 'bg-slate-400 dark:bg-slate-500'
                        }`}
                      />
                      <span className="text-[11px] tabular-nums leading-none">
                        {countToday}
                      </span>
                      <span className="hidden md:inline text-[11px] leading-none whitespace-nowrap">
                        {item.zone.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Opsi Pilih Zona Mudah di HP & Desktop */}
              <div
                role="group"
                aria-label="Daftar pilihan posisi karyawan di Genilangit"
                className="flex flex-wrap gap-1.5"
              >
                {placements.map((item) => {
                  const active = item.zone.id === selectedSummary?.zone.id;
                  return (
                    <button
                      key={item.zone.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectZone(item.zone.id)}
                      className={`px-3 min-h-[44px] rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-forest-700 text-white border-forest-700'
                          : 'bg-[#fafbfa] dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border-slate-300 dark:border-[#528066] hover:bg-slate-100 dark:hover:bg-[#1E3A2A]'
                      }`}
                    >
                      <span>{item.zone.nama}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] tabular-nums ${
                          active
                            ? 'bg-forest-900/60 text-emerald-100'
                            : 'bg-emerald-100 dark:bg-[#0A3622] text-forest-900 dark:text-[#A7F3D0]'
                        }`}
                      >
                        {item.assignedToday.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Legenda Ringkas */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 dark:text-[#B7C9BE] px-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                  Ada petugas Hadir
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                  Terjadwal (Belum Absen)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block" />
                  Tim Siaga Divisi
                </span>
              </div>
            </div>

            {/* Panel Detail Pos & Penempatan Karyawan */}
            <div
              className={`${
                mode === 'admin' ? 'xl:col-span-5 ' : ''
              }space-y-3.5 bg-[#fafbfa] dark:bg-[#09130D] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230]`}
            >
              {selectedSummary && (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-[#234230]">
                    <div className="min-w-0">
                      <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-forest-700 dark:text-[#86EFAC]">
                        {selectedSummary.zone.elevationLabel} | {selectedSummary.zone.areaLabel}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-[#F1F5F3]">
                        {selectedSummary.zone.nama}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-[#0A3622] text-forest-900 dark:text-[#A7F3D0] text-[11px] font-bold shrink-0">
                      Divisi: {selectedSummary.zone.defaultDivisions.join(', ')}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
                    {selectedSummary.zone.deskripsi}
                  </p>

                  {/* Daftar Karyawan Bertugas Hari Ini di Zona Ini */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-[#F1F5F3]">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarIcon className="w-4 h-4 text-forest-700 dark:text-[#86EFAC]" />
                        <span>Bertugas Hari Ini di Pos Ini</span>
                      </span>
                      <span className="tabular-nums text-[11px] text-slate-600 dark:text-[#B7C9BE]">
                        {selectedSummary.assignedToday.length} orang
                      </span>
                    </div>

                    {selectedSummary.assignedToday.length === 0 ? (
                      <p className="text-xs text-slate-600 dark:text-[#B7C9BE] bg-white dark:bg-[#102017] border border-slate-200 dark:border-[#234230] rounded-lg px-3 py-2.5">
                        Belum ada jadwal khusus hari ini di {selectedSummary.zone.nama}.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {selectedSummary.assignedToday.map((item) => (
                          <div
                            key={item.petugas.id}
                            className="bg-white dark:bg-[#102017] border border-slate-200 dark:border-[#234230] rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-full font-bold text-[11px] flex items-center justify-center shrink-0 ${getAvatarToneClass(
                                  item.petugas.jabatanId
                                )}`}
                              >
                                {getInitials(item.petugas.nama)}
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                                  {item.petugas.nama}
                                </p>
                                <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] truncate tabular-nums">
                                  {item.shiftNama} ({item.shiftWindow})
                                </p>
                              </div>
                            </div>
                            <div className="shrink-0">
                              {item.attendanceStatus === 'Belum Absen' ? (
                                <span className="inline-block px-2 py-1 rounded bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A] text-[11px] font-bold">
                                  Terjadwal
                                </span>
                              ) : (
                                <AttendanceStatusBadge
                                  status={item.attendanceStatus}
                                  jamMasuk={item.jamMasuk}
                                />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Tim Siaga Divisi di Zona Ini */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-[#E2ECE6]">
                      <span className="inline-flex items-center gap-1.5">
                        <UsersIcon className="w-4 h-4 text-forest-700 dark:text-[#86EFAC]" />
                        <span>Personel Divisi {selectedSummary.zone.defaultDivisions[0]}</span>
                      </span>
                      <span className="tabular-nums text-[11px] text-slate-600 dark:text-[#B7C9BE]">
                        {selectedSummary.standbyStaff.length} siaga
                      </span>
                    </div>
                    {selectedSummary.standbyStaff.length === 0 ? (
                      <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE]">
                        Seluruh personel divisi ini sudah terjadwal bertugas hari ini.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedSummary.standbyStaff.map((s) => (
                          <span
                            key={s.petugas.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-[#102017] border border-slate-200 dark:border-[#234230] text-[11px] font-semibold text-slate-800 dark:text-[#F1F5F3]"
                          >
                            <span>{s.petugas.nama}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Form Opsi Penempatan Langsung (Khusus Admin SDM) */}
                  {mode === 'admin' ? (
                    <form
                      onSubmit={(e) => void handleAssignZone(e)}
                      className="pt-3 border-t border-slate-200 dark:border-[#234230] space-y-2.5"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-[#F1F5F3]">
                        Atur Penempatan Karyawan ke Pos Ini
                      </p>

                      {assignError && (
                        <div
                          role="alert"
                          className="bg-rose-50 dark:bg-[#3B0D18] border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-[#FECDD3] px-3 py-2 rounded-lg text-[11px] font-semibold flex items-start gap-2"
                        >
                          <WarningIcon className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{assignError}</span>
                        </div>
                      )}

                      {assignSuccess && (
                        <div
                          role="status"
                          className="bg-emerald-50 dark:bg-[#0A3622] border border-emerald-300 dark:border-[#528066] text-emerald-950 dark:text-[#A7F3D0] px-3 py-2 rounded-lg text-[11px] font-semibold flex items-start gap-2"
                        >
                          <CheckIcon className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{assignSuccess}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="map-assign-zone"
                            className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1"
                          >
                            Pilih Pos Penempatan
                          </label>
                          <select
                            id="map-assign-zone"
                            value={selectedSummary.zone.id}
                            onChange={(e) => handleSelectZone(e.target.value)}
                            className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#102017] text-base sm:text-xs font-semibold text-slate-900 dark:text-[#F1F5F3]"
                          >
                            {GENILANGIT_PARK_ZONES.map((z) => (
                              <option key={z.id} value={z.id}>
                                {z.nama}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="map-assign-shift"
                            className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1"
                          >
                            Pilih Shift
                          </label>
                          <select
                            id="map-assign-shift"
                            value={effectiveShiftId}
                            onChange={(e) => setAssignShiftId(Number(e.target.value))}
                            className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#102017] text-base sm:text-xs font-semibold text-slate-900 dark:text-[#F1F5F3]"
                          >
                            {db.shift.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.nama} ({s.mulai})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="map-assign-petugas"
                          className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1"
                        >
                          Pilih Karyawan Aktif
                        </label>
                        <select
                          id="map-assign-petugas"
                          value={effectivePetugasId}
                          onChange={(e) => setAssignPetugasId(Number(e.target.value))}
                          className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#102017] text-base sm:text-xs font-semibold text-slate-900 dark:text-[#F1F5F3]"
                        >
                          {lookups.activePetugas.map((p) => {
                            const jab = lookups.jabatanById.get(p.jabatanId)?.nama ?? '-';
                            return (
                              <option key={p.id} value={p.id}>
                                {p.nama} ({jab})
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || !effectivePetugasId}
                        className="w-full min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
                      >
                        {submitting
                          ? 'Menyimpan Penempatan...'
                          : `Tempatkan ke ${selectedSummary.zone.nama}`}
                      </button>
                    </form>
                  ) : (
                    <div className="pt-2.5 border-t border-slate-200 dark:border-[#234230] text-[11px] text-slate-600 dark:text-[#B7C9BE] leading-relaxed">
                      Tampilan pantau lokasi pos karyawan Genilangit. Masuk sebagai <strong>Admin</strong> untuk mengatur atau memindahkan penempatan pos.
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-[#e2e7e2] dark:border-[#234230] bg-slate-100 dark:bg-[#09130D]">
              <iframe
                title="Peta Lokasi Taman Wisata Alam Genilangit, Kec. Poncol, Kab. Magetan"
                src={GOOGLE_MAPS_EMBED_URL}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-72 sm:h-96 border-0 block"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs">
              <p className="text-slate-700 dark:text-[#B7C9BE]">
                Lokasi Resmi: <strong className="text-slate-900 dark:text-[#F1F5F3]">Taman Wisata Alam Genilangit</strong>, Desa Genilangit, Kec. Poncol, Kab. Magetan, Jawa Timur.
              </p>
              <a
                href={GOOGLE_MAPS_SEARCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white font-bold transition-colors shrink-0"
              >
                <MapPinIcon className="w-4 h-4 shrink-0" />
                <span>Buka di Google Maps</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
