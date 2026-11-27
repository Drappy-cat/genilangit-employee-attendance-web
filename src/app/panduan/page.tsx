'use client';

import React from 'react';
import { useHris } from '@/context/HrisContext';
import { DatabaseIcon, DownloadIcon, PrintIcon } from '@/components/Icons';

export default function PanduanPage() {
  const { mode, openModal, exportAccessSyncJson } = useHris();

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="pb-4 border-b border-[#e2e7e2] dark:border-[#234230] no-print">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
          Buku Panduan & Sinkronisasi Microsoft Access
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5">
          Panduan arsitektur 7 tabel GENILANGIT_HRIS.accdb, aturan integritas data, dan jembatan sinkronisasi ke Supabase / Vercel.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2 space-y-4 sm:space-y-5">
          <section className="bg-white dark:bg-[#102017] p-4 sm:p-6 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-3">
            <h2 className="text-base font-bold text-forest-950 dark:text-[#86EFAC]">
              Tentang Proyek GENILANGIT HRIS
            </h2>
            <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
              Aplikasi ini dikembangkan untuk mendigitalisasi tata kelola staf di destinasi{' '}
              <strong className="text-slate-900 dark:text-[#F1F5F3]">
                Wisata Alam Genilangit, Kecamatan Poncol, Kabupaten Magetan
              </strong>
              . Sistem mencakup 5 pilar utama manajemen personalia: pendataan petugas, klasifikasi jabatan, penjadwalan shift kerja dengan validasi anti-bentrok, pemantauan absensi harian, dan pembagian tugas operasional lapangan.
            </p>
          </section>

          <section className="bg-white dark:bg-[#102017] p-4 sm:p-6 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-3">
            <h2 className="text-base font-bold text-forest-950 dark:text-[#86EFAC]">
              Arsitektur Database 7 Tabel (Microsoft Access & PostgreSQL)
            </h2>
            <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
              Skema web di Supabase PostgreSQL (<code className="break-all">supabase/schema.sql</code>) dirancang 1:1 mengikuti 7 tabel di file <code className="break-all">GENILANGIT_HRIS.accdb</code>:
            </p>
            <ul className="text-xs text-slate-800 dark:text-[#F1F5F3] space-y-2 list-disc pl-5 leading-relaxed">
              <li>
                <strong>tbl_Jabatan</strong> (<code>jabatan</code>): Master data divisi kerja di area wisata.
              </li>
              <li>
                <strong>tbl_Petugas</strong> (<code>petugas</code>): Master data biodata, nomor kontak, dan status aktif staf.
              </li>
              <li>
                <strong>tbl_Shift</strong> (<code>shift</code>): Pengaturan jam operasional Shift Pagi (07:00-14:00), Shift Siang (14:00-21:00), dan Shift Full Day (08:00-17:00).
              </li>
              <li>
                <strong>tbl_Jadwal</strong> (<code>jadwal</code>): Transaksi jadwal dengan <em>composite unique constraint</em> pencegah jadwal bentrok.
              </li>
              <li>
                <strong>tbl_Absensi</strong> (<code>absensi</code>): Catatan jam masuk dan pulang dengan relasi One-to-One terhadap jadwal.
              </li>
              <li>
                <strong>tbl_Tugas</strong> & <strong>tbl_Penugasan</strong> (<code>tugas</code> & <code>penugasan</code>): Pelacakan prioritas dan penyelesaian tugas lapangan.
              </li>
            </ul>
          </section>

          <section className="bg-white dark:bg-[#102017] p-4 sm:p-6 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-3">
            <h2 className="text-base font-bold text-forest-950 dark:text-[#86EFAC]">
              Aturan Bisnis & Validasi Integritas Sistem
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 bg-[#fafbfa] dark:bg-[#162B1F] rounded-lg border border-slate-200 dark:border-[#234230]">
                <h3 className="font-bold text-slate-900 dark:text-[#F1F5F3] mb-1">
                  Anti-Jadwal Bentrok
                </h3>
                <p className="text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
                  Sistem menolak penjadwalan baru apabila petugas sudah terdaftar pada tanggal dan shift yang sama.
                </p>
              </div>
              <div className="p-3.5 bg-[#fafbfa] dark:bg-[#162B1F] rounded-lg border border-slate-200 dark:border-[#234230]">
                <h3 className="font-bold text-slate-900 dark:text-[#F1F5F3] mb-1">
                  Status Verifikasi Absensi
                </h3>
                <p className="text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
                  Jadwal lampau tanpa catatan absensi ditandai sebagai Perlu Verifikasi agar dicek terlebih dahulu sebelum ditetapkan statusnya.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-[#102017] p-4 sm:p-6 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-3">
            <h2 className="text-base font-bold text-forest-950 dark:text-[#86EFAC]">
              Cara Sinkronisasi dengan Microsoft Access (.accdb)
            </h2>
            <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
              Karena Vercel berjalan di server Linux serverless yang tidak mendukung driver Windows ODBC Access, proyek ini menyertakan jembatan skrip <code className="break-all">scripts/sync_access.ps1</code>:
            </p>
            <ol className="text-xs text-slate-800 dark:text-[#F1F5F3] space-y-2.5 list-decimal pl-5 leading-relaxed">
              <li>
                <strong>Ekspor dari Access ke Web:</strong> jalankan <code className="break-all">.\scripts\sync_access.ps1 -Action ExportJson</code> lalu impor file <code className="break-all">genilangit_accdb_sync.json</code> melalui tombol Sinkronisasi MS Access.
              </li>
              <li>
                <strong>Dorong Langsung Access ke Supabase:</strong> jalankan <code className="break-all">.\scripts\sync_access.ps1 -Action PushToSupabase</code> dengan mengisi URL dan Key Supabase.
              </li>
              <li>
                <strong>Tarik Data Web Kembali ke Access:</strong> klik <em>Unduh Snapshot JSON Website</em>, simpan sebagai <code className="break-all">scripts/genilangit_accdb_sync.json</code>, lalu jalankan <code className="break-all">.\scripts\sync_access.ps1 -Action ImportJsonToAccess</code>.
              </li>
            </ol>
          </section>
        </div>

        <aside className="space-y-4 no-print">
          <div className="bg-forest-950 dark:bg-[#123320] border border-transparent dark:border-[#2F6143] text-white p-4 sm:p-5 rounded-xl space-y-3">
            <h2 className="font-bold text-sm">Panel Sinkronisasi & Cetak</h2>
            <p className="text-xs text-emerald-100 leading-relaxed">
              Mode penyimpanan aktif:{' '}
              <strong>
                {mode === 'supabase' ? 'Supabase Cloud (PostgreSQL)' : 'LocalStorage Browser'}
              </strong>
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => openModal('access-sync')}
                className="w-full bg-forest-700 hover:bg-forest-600 text-white font-bold min-h-[44px] px-4 rounded-lg text-xs transition-colors flex items-center justify-center gap-2"
              >
                <DatabaseIcon className="w-4 h-4" />
                <span>Buka Menu Sinkron Access</span>
              </button>
              <button
                type="button"
                onClick={exportAccessSyncJson}
                className="w-full bg-white hover:bg-slate-100 text-slate-900 font-bold min-h-[44px] px-4 rounded-lg text-xs transition-colors flex items-center justify-center gap-2"
              >
                <DownloadIcon className="w-4 h-4 text-forest-800" />
                <span>Unduh Snapshot JSON</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full bg-forest-900 hover:bg-forest-800 border border-forest-700 text-white font-bold min-h-[44px] px-4 rounded-lg text-xs transition-colors flex items-center justify-center gap-2"
              >
                <PrintIcon className="w-4 h-4" />
                <span>Cetak Panduan</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
