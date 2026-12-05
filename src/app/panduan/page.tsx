'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { useHris } from '@/context/HrisContext';
import {
  BookIcon,
  CheckIcon,
  CloseIcon,
  DatabaseIcon,
  DownloadIcon,
  PrintIcon,
  ShieldLockIcon,
  UsersIcon,
} from '@/components/Icons';

type GuideFilter = 'semua' | 'karyawan' | 'admin' | 'perangkat';

interface GuideStep {
  stepNumber: number;
  title: string;
  summary: string;
  bullets: string[];
  tip: string;
  imageSrc: string;
  imageAlt: string;
  width: number;
  height: number;
}

const PDF_DOWNLOAD_PATH = '/docs/Panduan_Penggunaan_GENILANGIT_HRIS.pdf';

const EMPLOYEE_STEPS: GuideStep[] = [
  {
    stepNumber: 1,
    title: 'Masuk ke Akun Karyawan',
    summary:
      'Setiap petugas memiliki sesi absensi pribadi tanpa mengganggu data rekan kerja lain.',
    bullets: [
      'Pastikan tab Karyawan (Absensi) dalam keadaan aktif.',
      'Di sebelah panel masuk (atau gulir ke bawah pada HP), tersedia Peta Lokasi & 7 Pos Wisata untuk memantau posisi tugas karyawan Genilangit.',
      'Ketik nama Anda pada kotak pencarian, masukkan PIN 4 angka terakhir nomor HP, lalu tekan Masuk ke Sesi Absensi Karyawan.',
    ],
    tip: 'Contoh akun uji coba: pilih Budi Santoso (PIN 7890) atau Ahmad Fauzi (PIN 5678).',
    imageSrc: '/images/panduan/01-login-karyawan.png',
    imageAlt: 'Tampilan layar masuk Portal GENILANGIT HRIS untuk memilih nama karyawan dan PIN',
    width: 1920,
    height: 1976,
  },
  {
    stepNumber: 2,
    title: 'Catat Jam Masuk, Izin, atau Sakit',
    summary:
      'Setelah masuk, halaman Absensi Saya langsung membuka formulir kehadiran untuk hari ini.',
    bullets: [
      'Jika Anda sudah terjadwal hari ini, pilih jadwal shift tersebut. Jika belum ada jadwal khusus, pilih shift pada kolom Pilih Shift Kerja Hari Ini.',
      'Pilih status Hadir, Izin, atau Sakit sesuai kondisi Anda.',
      'Sesuaikan Area / Pos Jaga Hari Ini (misalnya Loket Utama atau Gardu Pandang) serta catatan singkat jika perlu.',
      'Tekan tombol Jam Sekarang bila ingin mengisi jam otomatis, lalu simpan kehadiran.',
    ],
    tip: 'Toleransi keterlambatan adalah 10 menit dari jam mulai shift.',
    imageSrc: '/images/panduan/02-absensi-karyawan-checkin.png',
    imageAlt: 'Formulir Catat Kehadiran Hari Ini pada Portal Absensi Karyawan',
    width: 1920,
    height: 1260,
  },
  {
    stepNumber: 3,
    title: 'Catat Jam Pulang Saat Shift Selesai',
    summary:
      'Ketika sudah masuk kerja, kartu absensi otomatis berubah menjadi panel penanda sedang bertugas.',
    bullets: [
      'Saat jam kerja selesai, buka kembali halaman Absensi Saya.',
      'Periksa waktu pada kotak Jam Pulang (WIB) atau tekan tombol Jam Sekarang.',
      'Klik tombol hijau Catat Jam Pulang Sekarang agar riwayat hari ini lengkap.',
    ],
    tip: 'Riwayat kehadiran dan evaluasi Tepat Waktu / Terlambat langsung muncul di tabel bawah.',
    imageSrc: '/images/panduan/03-absensi-karyawan-checkout.png',
    imageAlt: 'Tampilan kartu Anda Sedang Bertugas Hari Ini dengan tombol Catat Jam Pulang Sekarang',
    width: 1920,
    height: 1260,
  },
  {
    stepNumber: 4,
    title: 'Periksa Jadwal Kerja Pribadi',
    summary:
      'Gunakan menu Jadwal Saya untuk melihat giliran shift hari berikutnya agar tidak terlewat.',
    bullets: [
      'Klik menu Jadwal Saya pada daftar menu kiri (atau ikon kalender di bar bawah HP).',
      'Lihat tanggal shift, jam masuk dan pulang, serta status apakah absen sudah tercatat.',
    ],
    tip: 'Bila jadwal terasa keliru atau perlu tukar shift, sampaikan kepada Admin SDM sebelum hari kerja dimulai.',
    imageSrc: '/images/panduan/04-jadwal-karyawan.png',
    imageAlt: 'Halaman Jadwal Saya pada tampilan akun Karyawan',
    width: 1920,
    height: 1260,
  },
  {
    stepNumber: 5,
    title: 'Pantau Penugasan Lapangan',
    summary:
      'Menu Tugas Saya merangkum pekerjaan khusus di area wisata di luar rutinitas pos jaga.',
    bullets: [
      'Klik Tugas Saya untuk melihat rincian tugas, tingkat prioritas, dan tanggal target.',
      'Periksa status tugas (Belum Dikerjakan, Sedang Dikerjakan, atau Selesai) secara baca saja sesuai pembaruan Admin SDM.',
    ],
    tip: 'Karyawan hanya dapat memantau daftar tugas dan riwayat tanpa hak mengubah data; perubahan status tugas dilakukan oleh Admin SDM.',
    imageSrc: '/images/panduan/05-penugasan-karyawan.png',
    imageAlt: 'Halaman Tugas Saya yang menampilkan daftar tugas lapangan milik karyawan',
    width: 1920,
    height: 1260,
  },
];

const ADMIN_STEPS: GuideStep[] = [
  {
    stepNumber: 1,
    title: 'Masuk ke Akun Admin SDM',
    summary:
      'Gunakan pintasan Masuk Admin atau tab Admin (Dashboard) di layar awal untuk membuka seluruh fitur kelola SDM.',
    bullets: [
      'Klik tombol Masuk Admin di pojok kanan atas atau tab Admin (Dashboard) pada panel masuk.',
      'Pada kotak Akun Simulasi Admin, klik tombol Klik untuk Lihat untuk membuka username dan password tersembunyi, lalu tekan Isi Otomatis jika ingin mengisi kolom login secara cepat.',
      'Anda juga dapat mengklik ikon mata di kotak password untuk memeriksa ketikan sebelum menekan Masuk ke Dashboard & Riwayat Admin.',
    ],
    tip: 'Akun simulasi Admin: username admin, password admin123. Karyawan biasa tidak dapat mengubah data maupun masuk ke panel Admin.',
    imageSrc: '/images/panduan/06-login-admin.png',
    imageAlt: 'Layar login Admin SDM dengan kotak Akun Simulasi Admin yang sudah dibuka serta tombol Isi Otomatis',
    width: 1920,
    height: 1976,
  },
  {
    stepNumber: 2,
    title: 'Pantau Ringkasan Harian di Dashboard',
    summary:
      'Setelah masuk sebagai Admin SDM, halaman Ringkasan Operasional & SDM langsung menampilkan KPI dan grafik hari ini.',
    bullets: [
      'Kartu hijau kiri atas memperlihatkan persentase dan jumlah staf yang sudah hadir pada jadwal hari ini.',
      'Kartu kuning Belum Diabsen menghitung jadwal lalu yang belum tercatat status kehadirannya.',
      'Dua panel grafik memperlihatkan tren kehadiran 7 hari serta komposisi status petugas aktif saat ini.',
    ],
    tip: 'Gunakan tombol cepat di bawah ringkasan atau menu kiri (menu bawah di HP) untuk berpindah halaman.',
    imageSrc: '/images/panduan/07-admin-dashboard.png',
    imageAlt: 'Dashboard Ringkasan Operasional dan SDM Admin GENILANGIT HRIS',
    width: 1920,
    height: 1260,
  },
  {
    stepNumber: 3,
    title: 'Atur Penempatan 7 Pos Wisata di Peta',
    summary:
      'Pada bagian bawah Dashboard tersedia Peta Lokasi & Penempatan Karyawan Genilangit untuk memantau dan menugaskan posisi pos jaga.',
    bullets: [
      'Pilih tab Peta 7 Pos Wisata untuk melihat skema titik pos taman, atau Google Maps Lokasi untuk membuka lokasi asli di Poncol, Magetan.',
      'Klik pin pos di peta (misalnya Gardu Pandang, Jalur Trekking, atau Loket Utama) untuk melihat staf yang sedang bertugas hari ini dan personel siaga divisi terkait.',
      'Pada panel kanan Atur Penempatan Karyawan ke Pos Ini, pilih Pos Penempatan, Shift, dan Karyawan Aktif lalu tekan Tempatkan ke Pos agar jadwal langsung tersimpan.',
    ],
    tip: 'Peta interaktif 7 pos wisata juga tampil di layar login awal sehingga karyawan dapat melihat pos tugas mereka sebelum absen.',
    imageSrc: '/images/panduan/08-admin-peta-penempatan.png',
    imageAlt: 'Peta Lokasi 7 Pos Wisata Genilangit dan formulir penempatan karyawan di Dashboard Admin',
    width: 1440,
    height: 1053,
  },
  {
    stepNumber: 4,
    title: 'Kelola Data Petugas & Cek PIN (4 Angka No. HP)',
    summary:
      'Seluruh profil pegawai wisata beserta status aktif/nonaktif dikelola dari menu Data Petugas.',
    bullets: [
      'Gunakan tombol + Tambah Petugas untuk mendaftarkan pegawai baru beserta divisi jabatannya.',
      'Pastikan nomor HP diisi benar karena 4 angka terakhir otomatis menjadi PIN login karyawan.',
      'Gunakan tombol daya (Nonaktifkan / Aktifkan Kembali) untuk menyesuaikan keaktifan staf serta Unduh Excel (CSV) untuk rekap di Microsoft Excel.',
    ],
    tip: 'Untuk pegawai yang berhenti bekerja, ubah status menjadi Nonaktif agar arsip absensi lamanya tetap aman.',
    imageSrc: '/images/panduan/09-admin-petugas.png',
    imageAlt: 'Halaman Data Petugas pada panel Admin SDM',
    width: 1920,
    height: 1260,
  },
  {
    stepNumber: 5,
    title: 'Susun & Salin Jadwal Kerja Mingguan',
    summary:
      'Halaman Jadwal Kerja membantu penyusunan shift secara cepat tanpa khawatir jadwal ganda pada hari yang sama.',
    bullets: [
      'Tekan tombol Tampilan Mingguan untuk melihat susunan jadwal 7 hari dalam satu layar.',
      'Gunakan tombol Salin Jadwal, lalu pilih Tanggal Asal dan Tanggal Tujuan untuk menggandakan jadwal secara massal.',
      'Klik tombol hijau Buat Jadwal untuk menambah penugasan shift satuan secara cepat.',
    ],
    tip: 'Jika seorang petugas sudah memiliki jadwal pada tanggal tujuan saat penyalinan, sistem otomatis melewatinya agar tidak bentrok.',
    imageSrc: '/images/panduan/10-admin-jadwal-mingguan.png',
    imageAlt: 'Tampilan Mingguan 7 Hari dan fitur Salin Jadwal pada menu Jadwal Kerja',
    width: 1920,
    height: 1260,
  },
  {
    stepNumber: 6,
    title: 'Lengkapi & Edit Catatan Absensi',
    summary:
      'Admin SDM memantau seluruh catatan kehadiran, menindaklanjuti jadwal terlewat, dan memperbarui data bila ada koreksi.',
    bullets: [
      'Kotak peringatan kuning di atas menampilkan daftar jadwal lalu yang belum memiliki catatan kehadiran.',
      'Klik tombol Cek & Catat Status untuk mengisi jadwal yang belum diabsen (Hadir, Izin, atau Sakit), atau tekan tombol Edit pada baris riwayat untuk mengubah jam masuk, jam keluar, status, dan keterangan.',
      'Gunakan Catat Absensi untuk input manual serta penyaring tanggal dan Unduh Excel (CSV) saat memeriksa keterlambatan.',
    ],
    tip: 'Setiap jadwal hanya terhubung ke satu data absensi sehingga tidak terjadi catatan ganda.',
    imageSrc: '/images/panduan/11-admin-absensi.png',
    imageAlt: 'Halaman Absensi dan Kehadiran Admin beserta peringatan jadwal yang perlu dicek',
    width: 1920,
    height: 1260,
  },
  {
    stepNumber: 7,
    title: 'Buat & Cetak Laporan Resmi Ber-Kop Surat',
    summary:
      'Siapkan arsip bulanan tanpa mengetik ulang di dokumen terpisah lewat menu Pusat Laporan.',
    bullets: [
      'Pilih salah satu dari 4 jenis laporan: Data Petugas, Jadwal Kerja, Rekapitulasi Kehadiran, atau Penugasan.',
      'Saring rentang tanggal atau pilih petugas tertentu sesuai kebutuhan laporan.',
      'Klik tombol hijau Cetak / Simpan PDF untuk mencetak ke printer atau menyimpan dalam format PDF.',
    ],
    tip: 'Kop surat Wisata Alam Genilangit dan tanggal cetak otomatis disesuaikan untuk ukuran kertas A4.',
    imageSrc: '/images/panduan/12-admin-laporan.png',
    imageAlt: 'Pratinjau Laporan Resmi Ber-Kop Surat pada halaman Pusat Laporan Admin SDM',
    width: 1920,
    height: 1260,
  },
];

function GuideStepCard({
  step,
  accentLabel,
  onZoom,
}: {
  step: GuideStep;
  accentLabel: string;
  onZoom: (item: {
    src: string;
    alt: string;
    title: string;
    width: number;
    height: number;
  }) => void;
}) {
  return (
    <article className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div className="flex items-start gap-3">
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-forest-700 text-white text-sm font-bold flex items-center justify-center shrink-0">
            {step.stepNumber}
          </span>
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-forest-700 dark:text-[#86EFAC]">
              {accentLabel} | Langkah {step.stepNumber}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F1F5F3] leading-snug">
              {step.title}
            </h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
        <div className="xl:col-span-5 space-y-3">
          <p className="text-xs sm:text-sm text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
            {step.summary}
          </p>
          <ol className="space-y-2 text-xs text-slate-700 dark:text-[#E2ECE6] leading-relaxed">
            {step.bullets.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckIcon className="w-4 h-4 text-forest-700 dark:text-[#86EFAC] shrink-0 mt-0.5" />
                <span>{bullet}</span>
              </li>
            ))}
          </ol>
          <div className="rounded-lg bg-forest-50 dark:bg-[#162B1F] border border-emerald-200 dark:border-[#234230] px-3 py-2.5 text-[11px] text-forest-950 dark:text-[#D1FAE5] leading-relaxed">
            <strong>Catatan:</strong> {step.tip}
          </div>
        </div>

        <div className="xl:col-span-7 space-y-2">
          <button
            type="button"
            onClick={() =>
              onZoom({
                src: step.imageSrc,
                alt: step.imageAlt,
                title: `${accentLabel} - Langkah ${step.stepNumber}: ${step.title}`,
                width: step.width,
                height: step.height,
              })
            }
            aria-label={`Perbesar gambar ${step.title}`}
            className="group relative w-full overflow-hidden rounded-lg border border-slate-200 dark:border-[#234230] bg-slate-100 dark:bg-[#09130D] text-left focus:outline-none focus:ring-2 focus:ring-forest-600"
          >
            <Image
              src={step.imageSrc}
              alt={step.imageAlt}
              width={step.width}
              height={step.height}
              loading="eager"
              sizes="(max-width: 1279px) 100vw, 720px"
              className="w-full h-auto block transition-transform duration-200 group-hover:scale-[1.01]"
            />
            <span className="inline-flex items-center gap-1.5 absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-md bg-slate-900/80 text-white text-[11px] font-semibold backdrop-blur-xs no-print">
              Klik untuk perbesar
            </span>
          </button>
          <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE]">{step.imageAlt}</p>
        </div>
      </div>
    </article>
  );
}

export default function PanduanPage() {
  const { session } = useAuth();
  const { mode, openModal, exportAccessSyncJson } = useHris();
  const isAdmin = session?.role === 'admin';

  const [filter, setFilter] = useState<GuideFilter>('semua');
  const [zoomItem, setZoomItem] = useState<{
    src: string;
    alt: string;
    title: string;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!zoomItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomItem]);

  const showEmployee = filter === 'semua' || filter === 'karyawan';
  const showAdmin = filter === 'semua' || filter === 'admin';
  const showDevice = filter === 'semua' || filter === 'perangkat';

  const filterOptions: Array<{ id: GuideFilter; label: string }> = [
    { id: 'semua', label: 'Semua Panduan' },
    { id: 'karyawan', label: 'Untuk Karyawan' },
    { id: 'admin', label: 'Untuk Admin SDM' },
    { id: 'perangkat', label: 'Pasang di HP & Data' },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230] no-print">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            Panduan &amp; Cara Pakai GENILANGIT HRIS
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5">
            Langkah penggunaan sehari-hari lengkap dengan tangkapan layar asli untuk Karyawan dan Admin SDM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={PDF_DOWNLOAD_PATH}
            download="Panduan_Penggunaan_GENILANGIT_HRIS.pdf"
            className="bg-forest-700 hover:bg-forest-800 text-white px-4 min-h-[44px] rounded-lg text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-2"
          >
            <DownloadIcon className="w-4 h-4 shrink-0" />
            <span>Unduh Panduan PDF</span>
          </a>
          <a
            href={PDF_DOWNLOAD_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <BookIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC] shrink-0" />
            <span>Buka Versi PDF</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <PrintIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC] shrink-0" />
            <span>Cetak Halaman</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Akses Cepat */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-1.5">
          <div className="flex items-center gap-2 text-forest-800 dark:text-[#86EFAC] font-bold text-xs uppercase tracking-wider">
            <UsersIcon className="w-4 h-4 shrink-0" />
            <span>Akses Karyawan</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
            Pilih nama petugas lalu isi <strong>PIN = 4 angka terakhir nomor HP</strong>. Contoh demo:{' '}
            <code className="font-mono font-bold text-slate-900 dark:text-[#A7F3D0]">7890</code> (Budi Santoso) atau{' '}
            <code className="font-mono font-bold text-slate-900 dark:text-[#A7F3D0]">5678</code> (Ahmad Fauzi).
          </p>
        </div>

        <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-1.5">
          <div className="flex items-center gap-2 text-forest-800 dark:text-[#86EFAC] font-bold text-xs uppercase tracking-wider">
            <ShieldLockIcon className="w-4 h-4 shrink-0" />
            <span>Akses Admin SDM</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
            Klik tombol <strong>Masuk Admin</strong> atau tab <strong>Admin (Dashboard)</strong>, lalu buka kotak{' '}
            <em>Akun Simulasi Admin</em> dengan menekan <strong>Klik untuk Lihat</strong> untuk melihat
            username <code className="font-mono font-bold text-slate-900 dark:text-[#A7F3D0]">admin</code> &amp; password{' '}
            <code className="font-mono font-bold text-slate-900 dark:text-[#A7F3D0]">admin123</code> (hanya Admin yang bisa mengubah data).
          </p>
        </div>

        <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-1.5">
          <div className="flex items-center gap-2 text-forest-800 dark:text-[#86EFAC] font-bold text-xs uppercase tracking-wider">
            <DownloadIcon className="w-4 h-4 shrink-0" />
            <span>Panduan Versi Cetak (PDF)</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
            Butuh dibagikan lewat WhatsApp atau ditempel di pos jaga? Tekan <strong>Unduh Panduan PDF</strong> di atas
            untuk menyimpan buku saku bergambar dalam format A4.
          </p>
        </div>
      </section>

      {/* Filter Peran */}
      <div
        role="group"
        aria-label="Pilih topik panduan"
        className="flex flex-wrap items-center gap-2 no-print"
      >
        {filterOptions.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`px-3.5 min-h-[44px] rounded-lg text-xs font-bold border transition-colors ${
                active
                  ? 'bg-forest-700 text-white border-forest-700'
                  : 'bg-white dark:bg-[#102017] text-slate-800 dark:text-[#F1F5F3] border-slate-300 dark:border-[#528066] hover:bg-slate-50 dark:hover:bg-[#162B1F]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Bagian 1: Karyawan */}
      {showEmployee && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-1">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-[#F1F5F3]">
                Bagian 1: Panduan Harian Karyawan
              </h2>
              <p className="text-xs text-slate-600 dark:text-[#B7C9BE]">
                Alur penggunaan dari masuk aplikasi sampai mencatat jam pulang kerja.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {EMPLOYEE_STEPS.map((step) => (
              <GuideStepCard
                key={step.stepNumber}
                step={step}
                accentLabel="Karyawan"
                onZoom={setZoomItem}
              />
            ))}
          </div>
        </section>
      )}

      {/* Bagian 2: Admin SDM */}
      {showAdmin && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-1 pt-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-[#F1F5F3]">
                Bagian 2: Panduan Pengelola / Admin SDM
              </h2>
              <p className="text-xs text-slate-600 dark:text-[#B7C9BE]">
                Langkah manajemen petugas, jadwal mingguan, pemeriksaan absensi, dan laporan resmi.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {ADMIN_STEPS.map((step) => (
              <GuideStepCard
                key={step.stepNumber}
                step={step}
                accentLabel="Admin SDM"
                onZoom={setZoomItem}
              />
            ))}
          </div>
        </section>
      )}

      {/* Bagian 3: Pasang di HP, Tanya Jawab, & Sinkronisasi Admin */}
      {showDevice && (
        <section className="space-y-4 pt-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-[#F1F5F3] px-1">
            Bagian 3: Pasang di HP, Penyimpanan, &amp; Tanya Jawab
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#102017] p-4 sm:p-5 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-2.5">
              <h3 className="text-sm font-bold text-forest-950 dark:text-[#86EFAC]">
                Cara Pasang Seperti Aplikasi di HP
              </h3>
              <ul className="text-xs text-slate-700 dark:text-[#B7C9BE] space-y-2 leading-relaxed">
                <li>
                  <strong className="text-slate-900 dark:text-[#F1F5F3]">Android (Chrome):</strong> Buka alamat situs,
                  tekan menu titik tiga di kanan atas, lalu pilih <em>Tambahkan ke Layar Utama</em> atau{' '}
                  <em>Install app</em>.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#F1F5F3]">iPhone (Safari):</strong> Tekan ikon{' '}
                  <em>Bagikan (Share)</em> di bagian bawah layar, lalu pilih <em>Tambahkan ke Layar Utama</em>.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#F1F5F3]">Laptop / PC:</strong> Klik ikon pasang di ujung
                  kanan kolom alamat Chrome/Edge agar aplikasi dapat dibuka langsung dari desktop.
                </li>
              </ul>
            </div>

            <div className="bg-white dark:bg-[#102017] p-4 sm:p-5 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-2.5">
              <h3 className="text-sm font-bold text-forest-950 dark:text-[#86EFAC]">
                Pertanyaan yang Sering Muncul
              </h3>
              <ul className="text-xs text-slate-700 dark:text-[#B7C9BE] space-y-2 leading-relaxed">
                <li>
                  <strong className="text-slate-900 dark:text-[#F1F5F3]">Lupa PIN masuk?</strong> PIN karyawan diambil
                  dari 4 angka terakhir nomor HP. Hubungi Admin SDM untuk mengecek nomor HP yang terdaftar di menu Data Petugas.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#F1F5F3]">Salah tekan jam masuk atau status?</strong>{' '}
                  Laporkan kepada Admin SDM agar status kehadiran, jam masuk/keluar, maupun catatan dapat diperbarui lewat tombol Edit di menu Absensi &amp; Kehadiran.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#F1F5F3]">Kenapa tombol Admin tidak terlihat?</strong>{' '}
                  Tombol pengaturan petugas dan laporan sengaja disembunyikan saat login sebagai Karyawan agar layar
                  lebih ringkas.
                </li>
              </ul>
            </div>

            <div className="bg-white dark:bg-[#102017] p-4 sm:p-5 rounded-xl border border-[#e2e7e2] dark:border-[#234230] space-y-3">
              <h3 className="text-sm font-bold text-forest-950 dark:text-[#86EFAC]">
                Tempat Penyimpanan &amp; Cadangan Data
              </h3>
              <p className="text-xs text-slate-700 dark:text-[#B7C9BE] leading-relaxed">
                Mode aktif saat ini:{' '}
                <strong className="text-slate-900 dark:text-[#F1F5F3]">
                  {mode === 'supabase' ? 'Server Cloud (Supabase)' : 'Penyimpanan Lokal Browser'}
                </strong>
                . Pada mode lokal, data tersimpan langsung di perangkat agar tetap cepat dibuka.
              </p>

              {isAdmin ? (
                <div className="space-y-2 pt-1 no-print">
                  <button
                    type="button"
                    onClick={() => openModal('access-sync')}
                    className="w-full min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <DatabaseIcon className="w-4 h-4 shrink-0" />
                    <span>Sinkronisasi MS Access</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportAccessSyncJson()}
                    className="w-full min-h-[44px] rounded-lg bg-slate-50 dark:bg-[#162B1F] hover:bg-slate-100 dark:hover:bg-[#1E3A2A] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <DownloadIcon className="w-4 h-4 shrink-0" />
                    <span>Unduh Cadangan Data (JSON)</span>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] leading-relaxed bg-slate-50 dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] rounded-lg p-2.5">
                  Menu cadangan data dan sinkronisasi database MS Access tersedia khusus setelah masuk sebagai Admin SDM.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Modal Perbesar Tangkapan Layar */}
      {zoomItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomItem.title}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 no-print"
          onClick={() => setZoomItem(null)}
        >
          <div
            className="bg-white dark:bg-[#102017] rounded-2xl border border-slate-200 dark:border-[#234230] max-w-5xl w-full max-h-[92vh] overflow-auto shadow-2xl p-3 sm:p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F1F5F3]">
                {zoomItem.title}
              </h3>
              <button
                type="button"
                onClick={() => setZoomItem(null)}
                aria-label="Tutup pratinjau gambar"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-slate-100 dark:bg-[#162B1F] hover:bg-slate-200 dark:hover:bg-[#1E3A2A] text-slate-800 dark:text-[#F1F5F3] inline-flex items-center justify-center transition-colors"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-[#234230]">
              <Image
                src={zoomItem.src}
                alt={zoomItem.alt}
                width={zoomItem.width}
                height={zoomItem.height}
                sizes="100vw"
                className="w-full h-auto block"
              />
            </div>
            <p className="text-xs text-slate-600 dark:text-[#B7C9BE]">{zoomItem.alt}</p>
          </div>
        </div>
      )}
    </div>
  );
}
