'use client';

import React, { useState } from 'react';
import { useHris } from '@/context/HrisContext';
import { evaluateAttendancePunctuality } from '@/lib/hris-logic';
import { DataViewState } from '@/components/DataViewState';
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
  const printDateText = formatIndoDate(todayIso);

  const currentMeta = REPORT_TYPES.find((r) => r.id === reportType) ?? REPORT_TYPES[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#e2e7e2] no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pusat Laporan & Rekapitulasi
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Ekspor dan cetak laporan resmi ber-kop Wisata Alam Genilangit untuk arsip manajemen atau berkas UAS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="bg-forest-700 hover:bg-forest-800 text-white px-5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <PrintIcon className="w-4 h-4" />
          <span>Cetak / Ekspor PDF</span>
        </button>
      </div>

      <DataViewState>
        <div className="space-y-6">
          <div
            className="bg-white p-4 rounded-xl border border-[#e2e7e2] flex flex-wrap items-center gap-2.5 no-print"
            role="group"
            aria-label="Pilih jenis laporan"
          >
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider mr-1">
              Pilih Jenis Laporan:
            </span>
            {REPORT_TYPES.map((rep) => {
              const selected = reportType === rep.id;
              return (
                <button
                  key={rep.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setReportType(rep.id)}
                  className={`px-3.5 min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
                    selected
                      ? 'bg-forest-950 text-white'
                      : 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {rep.label}
                </button>
              );
            })}
          </div>

          <article
            id="print-area"
            className="bg-white rounded-xl border border-[#e2e7e2] p-6 sm:p-8 max-w-5xl mx-auto space-y-6"
          >
            <div className="border-b-2 border-forest-950 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-forest-950 text-white flex items-center justify-center shrink-0">
                  <GenilangitPineMark className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-forest-950 uppercase tracking-wide">
                    WISATA ALAM GENILANGIT
                  </h2>
                  <p className="text-xs text-slate-700">
                    Desa Genilangit, Kecamatan Poncol, Kabupaten Magetan, Jawa Timur
                  </p>
                  <p className="text-xs text-slate-600 font-medium">
                    Sistem Informasi Sumber Daya Manusia (GENILANGIT HRIS)
                  </p>
                </div>
              </div>
              <div className="sm:text-right text-xs text-slate-700">
                <div className="font-bold text-slate-900 text-sm">{currentMeta.heading}</div>
                <div>Tanggal Cetak: {printDateText || '-'}</div>
                <div>Dicetak oleh: Administrator SDM</div>
              </div>
            </div>

            <div className="overflow-x-auto space-y-3">
              {reportType === 'petugas' && (
                <>
                  <table className="w-full text-left text-xs border border-slate-300 tabular-nums">
                    <thead className="bg-slate-100 font-bold border-b border-slate-300 text-slate-900">
                      <tr>
                        <th className="p-2.5 border-r border-slate-300">No</th>
                        <th className="p-2.5 border-r border-slate-300">Nama Petugas</th>
                        <th className="p-2.5 border-r border-slate-300">Jenis Kelamin</th>
                        <th className="p-2.5 border-r border-slate-300">Jabatan</th>
                        <th className="p-2.5 border-r border-slate-300">No. HP</th>
                        <th className="p-2.5 border-r border-slate-300">Tgl Bergabung</th>
                        <th className="p-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {db.petugas.map((p, idx) => {
                        const jab = lookups.jabatanById.get(p.jabatanId)?.nama ?? '-';
                        return (
                          <tr key={p.id}>
                            <td className="p-2.5 border-r border-slate-300 text-center">
                              {idx + 1}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-bold">{p.nama}</td>
                            <td className="p-2.5 border-r border-slate-300">{p.jk}</td>
                            <td className="p-2.5 border-r border-slate-300">{jab}</td>
                            <td className="p-2.5 border-r border-slate-300">{p.hp}</td>
                            <td className="p-2.5 border-r border-slate-300 font-mono">{p.tgl}</td>
                            <td className="p-2.5 font-bold">{p.status}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="text-right text-xs font-bold text-slate-800 tabular-nums">
                    Total Petugas: {db.petugas.length} Orang
                  </div>
                </>
              )}

              {reportType === 'jadwal' && (
                <>
                  <table className="w-full text-left text-xs border border-slate-300 tabular-nums">
                    <thead className="bg-slate-100 font-bold border-b border-slate-300 text-slate-900">
                      <tr>
                        <th className="p-2.5 border-r border-slate-300">No</th>
                        <th className="p-2.5 border-r border-slate-300">Tanggal</th>
                        <th className="p-2.5 border-r border-slate-300">Nama Petugas</th>
                        <th className="p-2.5 border-r border-slate-300">Shift</th>
                        <th className="p-2.5 border-r border-slate-300">Jam Kerja</th>
                        <th className="p-2.5">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {db.jadwal.map((j, idx) => {
                        const pet = lookups.petugasById.get(j.petugasId)?.nama ?? '-';
                        const shf = lookups.shiftById.get(j.shiftId);
                        return (
                          <tr key={j.id}>
                            <td className="p-2.5 border-r border-slate-300 text-center">
                              {idx + 1}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-mono">
                              {j.tanggal}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-bold">{pet}</td>
                            <td className="p-2.5 border-r border-slate-300">
                              {shf?.nama ?? '-'}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-mono">
                              {shf ? `${shf.mulai} - ${shf.selesai}` : '-'}
                            </td>
                            <td className="p-2.5">{j.ket || '-'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="text-right text-xs font-bold text-slate-800 tabular-nums">
                    Total Jadwal Terjadwal: {db.jadwal.length} Shift
                  </div>
                </>
              )}

              {reportType === 'absensi' && (
                <>
                  <table className="w-full text-left text-xs border border-slate-300 tabular-nums">
                    <thead className="bg-slate-100 font-bold border-b border-slate-300 text-slate-900">
                      <tr>
                        <th className="p-2.5 border-r border-slate-300">No</th>
                        <th className="p-2.5 border-r border-slate-300">Tgl Jadwal</th>
                        <th className="p-2.5 border-r border-slate-300">Nama Petugas</th>
                        <th className="p-2.5 border-r border-slate-300">Jam Masuk</th>
                        <th className="p-2.5 border-r border-slate-300">Jam Keluar</th>
                        <th className="p-2.5 border-r border-slate-300">Status</th>
                        <th className="p-2.5">Ketepatan Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {db.absensi.map((a, idx) => {
                        const jad = lookups.jadwalById.get(a.jadwalId);
                        const pet = jad ? lookups.petugasById.get(jad.petugasId)?.nama ?? '-' : '-';
                        const shf = jad ? lookups.shiftById.get(jad.shiftId) : undefined;
                        const evalW = evaluateAttendancePunctuality(a, shf);
                        return (
                          <tr key={a.id}>
                            <td className="p-2.5 border-r border-slate-300 text-center">
                              {idx + 1}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-mono">
                              {jad?.tanggal ?? '-'}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-bold">{pet}</td>
                            <td className="p-2.5 border-r border-slate-300 font-mono">
                              {a.masuk || '-'}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-mono">
                              {a.keluar || '-'}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-bold">
                              {a.status}
                            </td>
                            <td
                              className={`p-2.5 font-bold ${
                                evalW === 'Terlambat'
                                  ? 'text-rose-800'
                                  : evalW === 'Tepat Waktu'
                                    ? 'text-emerald-800'
                                    : 'text-slate-600'
                              }`}
                            >
                              {evalW}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="text-right text-xs font-bold text-slate-800 tabular-nums">
                    Total Absensi: {db.absensi.length} Catatan
                  </div>
                </>
              )}

              {reportType === 'penugasan' && (
                <>
                  <table className="w-full text-left text-xs border border-slate-300 tabular-nums">
                    <thead className="bg-slate-100 font-bold border-b border-slate-300 text-slate-900">
                      <tr>
                        <th className="p-2.5 border-r border-slate-300">No</th>
                        <th className="p-2.5 border-r border-slate-300">Tanggal</th>
                        <th className="p-2.5 border-r border-slate-300">Nama Tugas</th>
                        <th className="p-2.5 border-r border-slate-300">Prioritas</th>
                        <th className="p-2.5 border-r border-slate-300">Petugas Pelaksana</th>
                        <th className="p-2.5">Status Pengerjaan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {db.penugasan.map((p, idx) => {
                        const t = lookups.tugasById.get(p.tugasId);
                        const pet = lookups.petugasById.get(p.petugasId)?.nama ?? '-';
                        return (
                          <tr key={p.id}>
                            <td className="p-2.5 border-r border-slate-300 text-center">
                              {idx + 1}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-mono">
                              {p.tanggal}
                            </td>
                            <td className="p-2.5 border-r border-slate-300 font-bold">
                              {t?.nama ?? '-'}
                            </td>
                            <td className="p-2.5 border-r border-slate-300">
                              {t?.prioritas ?? '-'}
                            </td>
                            <td className="p-2.5 border-r border-slate-300">{pet}</td>
                            <td className="p-2.5 font-bold">{p.status}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="text-right text-xs font-bold text-slate-800 tabular-nums">
                    Total Penugasan: {db.penugasan.length} Tugas
                  </div>
                </>
              )}
            </div>

            <div className="pt-8 flex flex-col sm:flex-row justify-between gap-8 text-xs text-slate-800">
              <div>
                <p>Mengetahui,</p>
                <p className="font-bold text-slate-900 mt-1">Koordinator Pengelola Wisata</p>
                <div className="h-16" />
                <p className="font-bold underline">( PENGELOLA GENILANGIT )</p>
              </div>
              <div className="sm:text-right">
                <p>Magetan, {printDateText || '2026'}</p>
                <p className="font-bold text-slate-900 mt-1">Staf Administrasi SDM</p>
                <div className="h-16" />
                <p className="font-bold underline">( ADMINISTRATOR HRIS )</p>
              </div>
            </div>
          </article>
        </div>
      </DataViewState>
    </div>
  );
}
