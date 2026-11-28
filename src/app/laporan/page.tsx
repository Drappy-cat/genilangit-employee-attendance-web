'use client';

import React, { useMemo, useState } from 'react';
import { useHris } from '@/context/HrisContext';
import { evaluateAttendancePunctuality, isDateInRange } from '@/lib/hris-logic';
import { DataViewState } from '@/components/DataViewState';
import { PunctualityText } from '@/components/StatusBadges';
import { GenilangitPineMark, PrintIcon } from '@/components/Icons';
import type { ReportType } from '@/types/hris';

const REPORT_TYPES: { id: ReportType; label: string; heading: string }[] = [
  { id: 'petugas', label: '1. Data Petugas & Jabatan', heading: 'LAPORAN DATA PETUGAS & JABATAN' },
  { id: 'jadwal', label: '2. Jadwal Kerja Petugas', heading: 'LAPORAN JADWAL OPERASIONAL KERJA' },
  {
    id: 'absensi',
    label: '3. Rekapitulasi Kehadiran',
    heading: 'LAPORAN REKAPITULASI ABSENSI & KEHADIRAN',
  },
  {
    id: 'penugasan',
    label: '4. Laporan Penugasan',
    heading: 'LAPORAN MONITORING PENUGASAN LAPANGAN',
  },
];

function formatIndoDate(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function LaporanPage() {
  const { db, lookups, todayIso } = useHris();
  const [reportType, setReportType] = useState<ReportType>('petugas');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filterPetugasId, setFilterPetugasId] = useState('');

  const printDateText = formatIndoDate(todayIso);
  const currentMeta = REPORT_TYPES.find((r) => r.id === reportType) ?? REPORT_TYPES[0];
  const selectedStaffId = filterPetugasId ? Number(filterPetugasId) : null;

  const filteredData = useMemo(() => {
    const petugasRows = selectedStaffId
      ? db.petugas.filter((p) => p.id === selectedStaffId)
      : db.petugas;

    const jadwalRows = db.jadwal.filter((j) => {
      if (selectedStaffId && j.petugasId !== selectedStaffId) return false;
      if ((fromDate || toDate) && !isDateInRange(j.tanggal, fromDate, toDate)) return false;
      return true;
    });

    const absensiRows = db.absensi.filter((a) => {
      const jad = lookups.jadwalById.get(a.jadwalId);
      if (selectedStaffId && jad?.petugasId !== selectedStaffId) return false;
      if ((fromDate || toDate) && !isDateInRange(jad?.tanggal ?? '', fromDate, toDate)) {
        return false;
      }
      return true;
    });

    const penugasanRows = db.penugasan.filter((p) => {
      if (selectedStaffId && p.petugasId !== selectedStaffId) return false;
      if ((fromDate || toDate) && !isDateInRange(p.tanggal, fromDate, toDate)) return false;
      return true;
    });

    return { petugasRows, jadwalRows, absensiRows, penugasanRows };
  }, [db.absensi, db.jadwal, db.penugasan, db.petugas, fromDate, lookups.jadwalById, selectedStaffId, toDate]);

  const filterSummaryLabel = useMemo(() => {
    const parts: string[] = [];
    if (reportType !== 'petugas' && (fromDate || toDate)) {
      parts.push(`Periode: ${fromDate || '...'} s/d ${toDate || '...'}`);
    }
    if (selectedStaffId) {
      const name = lookups.petugasById.get(selectedStaffId)?.nama ?? '-';
      parts.push(`Petugas: ${name}`);
    }
    return parts.length > 0 ? parts.join(' | ') : 'Semua Periode & Seluruh Petugas';
  }, [fromDate, lookups.petugasById, reportType, selectedStaffId, toDate]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230] no-print">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            Pusat Laporan & Rekapitulasi
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5">
            Ekspor dan cetak laporan resmi ber-kop Wisata Alam Genilangit untuk arsip manajemen atau berkas UAS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="w-full sm:w-auto bg-forest-700 hover:bg-forest-800 text-white px-5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
        >
          <PrintIcon className="w-4 h-4" />
          <span>Cetak / Ekspor PDF</span>
        </button>
      </div>

      <DataViewState>
        <div className="space-y-5 sm:space-y-6">
          <div className="bg-white dark:bg-[#102017] p-3.5 sm:p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-4 no-print">
            <div
              className="space-y-2.5 lg:space-y-0 lg:flex lg:flex-wrap lg:items-center lg:gap-2.5"
              role="group"
              aria-label="Pilih jenis laporan"
            >
              <span className="block text-xs font-bold text-slate-700 dark:text-[#F1F5F3] uppercase tracking-wider lg:mr-1">
                Pilih Jenis Laporan:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap gap-2 w-full lg:w-auto">
                {REPORT_TYPES.map((rep) => {
                  const selected = reportType === rep.id;
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setReportType(rep.id)}
                      className={`px-3.5 min-h-[44px] rounded-lg text-xs font-bold text-left sm:text-center transition-colors ${
                        selected
                          ? 'bg-forest-950 dark:bg-forest-700 text-white'
                          : 'bg-white dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] hover:bg-slate-50 dark:hover:bg-[#1E3A2A]'
                      }`}
                    >
                      {rep.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[#234230] grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-2.5">
              <div>
                <label
                  htmlFor="laporan-filter-from"
                  className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1 uppercase"
                >
                  Dari Tanggal
                </label>
                <input
                  id="laporan-filter-from"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full lg:w-auto border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3]"
                />
              </div>
              <div>
                <label
                  htmlFor="laporan-filter-to"
                  className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1 uppercase"
                >
                  Sampai Tanggal
                </label>
                <input
                  id="laporan-filter-to"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full lg:w-auto border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] rounded-lg px-3 min-h-[44px] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3]"
                />
              </div>
              <div>
                <label
                  htmlFor="laporan-filter-staff"
                  className="block text-[11px] font-bold text-slate-700 dark:text-[#B7C9BE] mb-1 uppercase"
                >
                  Petugas
                </label>
                <select
                  id="laporan-filter-staff"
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
              <div className="grid grid-cols-2 sm:flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!todayIso) return;
                    setFromDate(`${todayIso.slice(0, 7)}-01`);
                    setToDate(todayIso);
                  }}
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
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          <article
            id="print-area"
            className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5 sm:space-y-6"
          >
            <div className="border-b-2 border-forest-950 dark:border-[#528066] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-forest-950 dark:bg-forest-700 text-white flex items-center justify-center shrink-0">
                  <GenilangitPineMark className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-xl font-extrabold text-forest-950 dark:text-[#F1F5F3] uppercase tracking-wide">
                    WISATA ALAM GENILANGIT
                  </h2>
                  <p className="text-xs text-slate-700 dark:text-[#B7C9BE]">
                    Desa Genilangit, Kecamatan Poncol, Kabupaten Magetan, Jawa Timur
                  </p>
                  <p className="text-xs text-slate-600 dark:text-[#B7C9BE] font-medium">
                    Sistem Informasi Sumber Daya Manusia (GENILANGIT HRIS)
                  </p>
                </div>
              </div>
              <div className="sm:text-right text-xs text-slate-700 dark:text-[#B7C9BE]">
                <div className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm">
                  {currentMeta.heading}
                </div>
                <div className="font-semibold text-slate-800 dark:text-[#F1F5F3]">
                  {filterSummaryLabel}
                </div>
                <div>Tanggal Cetak: {printDateText || '-'}</div>
              </div>
            </div>

            <div className="md:hidden print:hidden space-y-2.5 text-xs">
              {reportType === 'petugas' &&
                filteredData.petugasRows.map((p, idx) => {
                  const jab = lookups.jabatanById.get(p.jabatanId)?.nama ?? '-';
                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] space-y-1.5 tabular-nums"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                          {idx + 1}. {p.nama}
                        </span>
                        <span className="font-bold text-forest-800 dark:text-[#86EFAC] shrink-0">
                          {p.status}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-[#B7C9BE]">
                        {jab} ({p.jk}) | {p.hp}
                      </p>
                      <p className="font-mono text-[11px] text-slate-600 dark:text-[#B7C9BE]">
                        Bergabung: {p.tgl}
                      </p>
                    </div>
                  );
                })}

              {reportType === 'jadwal' &&
                filteredData.jadwalRows.map((j, idx) => {
                  const pet = lookups.petugasById.get(j.petugasId)?.nama ?? '-';
                  const shf = lookups.shiftById.get(j.shiftId);
                  return (
                    <div
                      key={j.id}
                      className="p-3 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] space-y-1 tabular-nums"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                          {idx + 1}. {pet}
                        </span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-[#B7C9BE] shrink-0">
                          {j.tanggal}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-[#B7C9BE]">
                        {shf?.nama ?? '-'} ({shf ? `${shf.mulai} - ${shf.selesai}` : '-'})
                      </p>
                      <p className="text-slate-600 dark:text-[#B7C9BE]">{j.ket || '-'}</p>
                    </div>
                  );
                })}

              {reportType === 'absensi' &&
                filteredData.absensiRows.map((a, idx) => {
                  const jad = lookups.jadwalById.get(a.jadwalId);
                  const pet = jad ? lookups.petugasById.get(jad.petugasId)?.nama ?? '-' : '-';
                  const shf = jad ? lookups.shiftById.get(jad.shiftId) : undefined;
                  const evalW = evaluateAttendancePunctuality(a, shf);
                  return (
                    <div
                      key={a.id}
                      className="p-3 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] space-y-1 tabular-nums"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                          {idx + 1}. {pet}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                          {a.status}
                        </span>
                      </div>
                      <p className="font-mono text-slate-700 dark:text-[#B7C9BE]">
                        {jad?.tanggal ?? '-'} | Masuk {a.masuk || '-'} | Keluar {a.keluar || '-'}
                      </p>
                      <div>
                        Evaluasi: <PunctualityText value={evalW} />
                      </div>
                    </div>
                  );
                })}

              {reportType === 'penugasan' &&
                filteredData.penugasanRows.map((p, idx) => {
                  const t = lookups.tugasById.get(p.tugasId);
                  const pet = lookups.petugasById.get(p.petugasId)?.nama ?? '-';
                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] space-y-1 tabular-nums"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                          {idx + 1}. {t?.nama ?? '-'}
                        </span>
                        <span className="font-mono text-slate-700 dark:text-[#B7C9BE] shrink-0">
                          {p.tanggal}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-[#B7C9BE]">
                        Pelaksana: {pet} | Prioritas: {t?.prioritas ?? '-'}
                      </p>
                      <p className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                        Status: {p.status}
                      </p>
                    </div>
                  );
                })}
            </div>

            <div className="hidden md:block print:block overflow-x-auto space-y-3">
              {reportType === 'petugas' && (
                <table className="w-full text-left text-xs border border-slate-300 dark:border-[#234230] tabular-nums">
                  <thead className="bg-slate-100 dark:bg-[#162B1F] font-bold border-b border-slate-300 dark:border-[#234230] text-slate-900 dark:text-[#F1F5F3]">
                    <tr>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">No</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Nama Petugas</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Jenis Kelamin</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Jabatan</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">No. HP</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Tgl Bergabung</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#234230] text-slate-800 dark:text-[#F1F5F3]">
                    {filteredData.petugasRows.map((p, idx) => {
                      const jab = lookups.jabatanById.get(p.jabatanId)?.nama ?? '-';
                      return (
                        <tr key={p.id}>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] text-center">
                            {idx + 1}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-bold">
                            {p.nama}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230]">
                            {p.jk}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230]">
                            {jab}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230]">
                            {p.hp}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-mono">
                            {p.tgl}
                          </td>
                          <td className="p-2.5 font-bold">{p.status}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {reportType === 'jadwal' && (
                <table className="w-full text-left text-xs border border-slate-300 dark:border-[#234230] tabular-nums">
                  <thead className="bg-slate-100 dark:bg-[#162B1F] font-bold border-b border-slate-300 dark:border-[#234230] text-slate-900 dark:text-[#F1F5F3]">
                    <tr>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">No</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Tanggal</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Nama Petugas</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Shift</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Jam Kerja</th>
                      <th className="p-2.5">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#234230] text-slate-800 dark:text-[#F1F5F3]">
                    {filteredData.jadwalRows.map((j, idx) => {
                      const pet = lookups.petugasById.get(j.petugasId)?.nama ?? '-';
                      const shf = lookups.shiftById.get(j.shiftId);
                      return (
                        <tr key={j.id}>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] text-center">
                            {idx + 1}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-mono">
                            {j.tanggal}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-bold">
                            {pet}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230]">
                            {shf?.nama ?? '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-mono">
                            {shf ? `${shf.mulai} - ${shf.selesai}` : '-'}
                          </td>
                          <td className="p-2.5">{j.ket || '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {reportType === 'absensi' && (
                <table className="w-full text-left text-xs border border-slate-300 dark:border-[#234230] tabular-nums">
                  <thead className="bg-slate-100 dark:bg-[#162B1F] font-bold border-b border-slate-300 dark:border-[#234230] text-slate-900 dark:text-[#F1F5F3]">
                    <tr>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">No</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Tgl Jadwal</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Nama Petugas</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Jam Masuk</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Jam Keluar</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Status</th>
                      <th className="p-2.5">Ketepatan Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#234230] text-slate-800 dark:text-[#F1F5F3]">
                    {filteredData.absensiRows.map((a, idx) => {
                      const jad = lookups.jadwalById.get(a.jadwalId);
                      const pet = jad ? lookups.petugasById.get(jad.petugasId)?.nama ?? '-' : '-';
                      const shf = jad ? lookups.shiftById.get(jad.shiftId) : undefined;
                      const evalW = evaluateAttendancePunctuality(a, shf);
                      return (
                        <tr key={a.id}>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] text-center">
                            {idx + 1}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-mono">
                            {jad?.tanggal ?? '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-bold">
                            {pet}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-mono">
                            {a.masuk || '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-mono">
                            {a.keluar || '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-bold">
                            {a.status}
                          </td>
                          <td className="p-2.5">
                            <PunctualityText value={evalW} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {reportType === 'penugasan' && (
                <table className="w-full text-left text-xs border border-slate-300 dark:border-[#234230] tabular-nums">
                  <thead className="bg-slate-100 dark:bg-[#162B1F] font-bold border-b border-slate-300 dark:border-[#234230] text-slate-900 dark:text-[#F1F5F3]">
                    <tr>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">No</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Tanggal</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Nama Tugas</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Prioritas</th>
                      <th className="p-2.5 border-r border-slate-300 dark:border-[#234230]">Petugas Pelaksana</th>
                      <th className="p-2.5">Status Pengerjaan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#234230] text-slate-800 dark:text-[#F1F5F3]">
                    {filteredData.penugasanRows.map((p, idx) => {
                      const t = lookups.tugasById.get(p.tugasId);
                      const pet = lookups.petugasById.get(p.petugasId)?.nama ?? '-';
                      return (
                        <tr key={p.id}>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] text-center">
                            {idx + 1}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-mono">
                            {p.tanggal}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230] font-bold">
                            {t?.nama ?? '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230]">
                            {t?.prioritas ?? '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 dark:border-[#234230]">
                            {pet}
                          </td>
                          <td className="p-2.5 font-bold">{p.status}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="text-right text-xs font-bold text-slate-800 dark:text-[#F1F5F3] tabular-nums">
              {reportType === 'petugas' &&
                `Total Petugas Ditampilkan: ${filteredData.petugasRows.length} Orang`}
              {reportType === 'jadwal' &&
                `Total Jadwal Ditampilkan: ${filteredData.jadwalRows.length} Shift`}
              {reportType === 'absensi' &&
                `Total Absensi Ditampilkan: ${filteredData.absensiRows.length} Catatan`}
              {reportType === 'penugasan' &&
                `Total Penugasan Ditampilkan: ${filteredData.penugasanRows.length} Tugas`}
            </div>

            <div className="pt-6 sm:pt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-800 dark:text-[#F1F5F3]">
              <div>
                <p>Mengetahui,</p>
                <p className="font-bold text-slate-900 dark:text-[#F1F5F3] mt-1">
                  Koordinator Pengelola Wisata
                </p>
                <div className="h-14 sm:h-16" />
                <p className="font-bold underline">( PENGELOLA GENILANGIT )</p>
              </div>
              <div className="sm:text-right">
                <p>Magetan, {printDateText || '2026'}</p>
                <p className="font-bold text-slate-900 dark:text-[#F1F5F3] mt-1">
                  Staf Administrasi SDM
                </p>
                <div className="h-14 sm:h-16" />
                <p className="font-bold underline">( ADMINISTRATOR HRIS )</p>
              </div>
            </div>
          </article>
        </div>
      </DataViewState>
    </div>
  );
}
