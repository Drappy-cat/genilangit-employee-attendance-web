import { getRelativeDateStr } from '@/lib/hris-logic';
import type { HrisDatabase, Jabatan, Petugas, Shift, Tugas } from '@/types/hris';

export const MASTER_JABATAN: Jabatan[] = [
  {
    id: 1,
    nama: 'Pemandu Wisata',
    deskripsi: 'Memandu dan memberikan informasi kepada pengunjung selama berwisata di area Genilangit',
  },
  {
    id: 2,
    nama: 'Kasir & Tiket',
    deskripsi: 'Mengelola penjualan tiket masuk dan transaksi keuangan harian wisata',
  },
  {
    id: 3,
    nama: 'Keamanan',
    deskripsi: 'Menjaga keamanan dan ketertiban seluruh area wisata Genilangit',
  },
  {
    id: 4,
    nama: 'Kebersihan',
    deskripsi: 'Menjaga kebersihan, kerapian, dan keindahan seluruh area wisata',
  },
  {
    id: 5,
    nama: 'Parkir',
    deskripsi: 'Mengelola area parkir kendaraan pengunjung dan membantu kelancaran lalu lintas',
  },
  {
    id: 6,
    nama: 'Administrasi',
    deskripsi: 'Mengelola administrasi, dokumentasi, dan koordinasi operasional wisata',
  },
];

export const MASTER_SHIFT: Shift[] = [
  { id: 1, nama: 'Shift Pagi', mulai: '07:00', selesai: '14:00' },
  { id: 2, nama: 'Shift Siang', mulai: '14:00', selesai: '21:00' },
  { id: 3, nama: 'Shift Full Day', mulai: '08:00', selesai: '17:00' },
];

export const MASTER_PETUGAS: Petugas[] = [
  { id: 1, nama: 'Budi Santoso', jk: 'Laki-laki', jabatanId: 1, hp: '0812-3456-7890', tgl: '2023-03-01', alamat: 'Desa Takeran, Magetan', status: 'Aktif' },
  { id: 2, nama: 'Siti Rahayu', jk: 'Perempuan', jabatanId: 1, hp: '0813-2345-6789', tgl: '2023-04-15', alamat: 'Kelurahan Selosari, Magetan', status: 'Aktif' },
  { id: 3, nama: 'Ahmad Fauzi', jk: 'Laki-laki', jabatanId: 1, hp: '0857-1234-5678', tgl: '2023-06-10', alamat: 'Desa Genilangit, Poncol, Magetan', status: 'Aktif' },
  { id: 4, nama: 'Dewi Lestari', jk: 'Perempuan', jabatanId: 2, hp: '0821-3456-7891', tgl: '2023-01-01', alamat: 'Desa Sidorejo, Magetan', status: 'Aktif' },
  { id: 5, nama: 'Roni Haryanto', jk: 'Laki-laki', jabatanId: 2, hp: '0856-7654-3210', tgl: '2023-02-20', alamat: 'Kelurahan Magetan, Magetan', status: 'Aktif' },
  { id: 6, nama: 'Joko Widiyanto', jk: 'Laki-laki', jabatanId: 3, hp: '0819-8765-4321', tgl: '2023-01-05', alamat: 'Desa Poncol, Magetan', status: 'Aktif' },
  { id: 7, nama: 'Hendra Gunawan', jk: 'Laki-laki', jabatanId: 3, hp: '0877-6543-2109', tgl: '2023-03-12', alamat: 'Desa Umbulrejo, Magetan', status: 'Aktif' },
  { id: 8, nama: 'Sri Wahyuni', jk: 'Perempuan', jabatanId: 4, hp: '0898-5432-1098', tgl: '2023-02-01', alamat: 'Kelurahan Rejomulyo, Magetan', status: 'Aktif' },
  { id: 9, nama: 'Eko Prasetyo', jk: 'Laki-laki', jabatanId: 4, hp: '0831-4321-0987', tgl: '2023-04-08', alamat: 'Desa Tawanganom, Magetan', status: 'Aktif' },
  { id: 10, nama: 'Yuni Astuti', jk: 'Perempuan', jabatanId: 4, hp: '0852-3210-9876', tgl: '2023-05-14', alamat: 'Kelurahan Tambran, Magetan', status: 'Aktif' },
  { id: 11, nama: 'Dian Permatasari', jk: 'Perempuan', jabatanId: 5, hp: '0864-2109-8765', tgl: '2023-03-01', alamat: 'Desa Cepoko, Magetan', status: 'Aktif' },
  { id: 12, nama: 'Cahyo Nugroho', jk: 'Laki-laki', jabatanId: 6, hp: '0875-1098-7654', tgl: '2023-01-15', alamat: 'Kelurahan Magetan, Magetan', status: 'Aktif' },
];

export const MASTER_TUGAS: Tugas[] = [
  { id: 1, nama: 'Pembuatan Laporan Bulanan', deskripsi: 'Menyusun laporan jumlah kunjungan wisatawan dan rekapitulasi operasional bulanan', prioritas: 'Tinggi' },
  { id: 2, nama: 'Perawatan Jalur Trekking', deskripsi: 'Membersihkan dan memperbaiki jalur trekking untuk kenyamanan pengunjung', prioritas: 'Sedang' },
  { id: 3, nama: 'Briefing Mingguan Petugas', deskripsi: 'Rapat koordinasi operasional mingguan seluruh petugas wisata Genilangit', prioritas: 'Tinggi' },
  { id: 4, nama: 'Pembaruan Papan Informasi', deskripsi: 'Memperbarui informasi tarif dan jam buka di papan informasi pengunjung', prioritas: 'Rendah' },
  { id: 5, nama: 'Inventaris Peralatan', deskripsi: 'Mendata dan memeriksa kondisi seluruh peralatan operasional wisata', prioritas: 'Sedang' },
];

/**
 * Generates initial operational data matching GENILANGIT_HRIS.accdb using dates
 * relative to the current day so daily KPI metrics stay coherent on any run date.
 */
export function createDefaultDatabase(baseDate = new Date()): HrisDatabase {
  const today = getRelativeDateStr(0, baseDate);
  const yesterday = getRelativeDateStr(-1, baseDate);
  const twoDaysAgo = getRelativeDateStr(-2, baseDate);
  const threeDaysAgo = getRelativeDateStr(-3, baseDate);
  const tomorrow = getRelativeDateStr(1, baseDate);

  return {
    jabatan: MASTER_JABATAN.map((j) => ({ ...j })),
    shift: MASTER_SHIFT.map((s) => ({ ...s })),
    petugas: MASTER_PETUGAS.map((p) => ({ ...p })),
    tugas: MASTER_TUGAS.map((t) => ({ ...t })),
    jadwal: [
      { id: 1, petugasId: 1, shiftId: 1, tanggal: today, ket: 'Jadwal pemandu pagi' },
      { id: 2, petugasId: 2, shiftId: 1, tanggal: today, ket: 'Jadwal pemandu pagi' },
      { id: 3, petugasId: 4, shiftId: 3, tanggal: today, ket: 'Shift tiket full day' },
      { id: 4, petugasId: 6, shiftId: 1, tanggal: today, ket: 'Keamanan pos depan' },
      { id: 5, petugasId: 8, shiftId: 3, tanggal: today, ket: 'Kebersihan area utama' },
      { id: 6, petugasId: 11, shiftId: 3, tanggal: today, ket: 'Pengaturan parkir bus' },

      { id: 7, petugasId: 1, shiftId: 1, tanggal: yesterday, ket: 'Jadwal rutin' },
      { id: 8, petugasId: 3, shiftId: 2, tanggal: yesterday, ket: 'Shift siang pemandu' },
      { id: 9, petugasId: 5, shiftId: 3, tanggal: yesterday, ket: 'Kasir tiket' },
      { id: 10, petugasId: 7, shiftId: 2, tanggal: yesterday, ket: 'Keamanan malam' },
      { id: 11, petugasId: 9, shiftId: 1, tanggal: yesterday, ket: 'Kebersihan pagi' },

      { id: 12, petugasId: 2, shiftId: 1, tanggal: twoDaysAgo, ket: 'Pemandu wisata' },
      { id: 13, petugasId: 4, shiftId: 3, tanggal: twoDaysAgo, ket: 'Kasir tiket' },
      { id: 14, petugasId: 6, shiftId: 2, tanggal: twoDaysAgo, ket: 'Keamanan pos 2' },

      { id: 15, petugasId: 1, shiftId: 1, tanggal: threeDaysAgo, ket: 'Jadwal evaluasi' },
      { id: 16, petugasId: 3, shiftId: 1, tanggal: threeDaysAgo, ket: 'Jadwal evaluasi' },

      { id: 17, petugasId: 1, shiftId: 1, tanggal: tomorrow, ket: 'Jadwal besok' },
      { id: 18, petugasId: 2, shiftId: 2, tanggal: tomorrow, ket: 'Shift siang' },
      { id: 19, petugasId: 12, shiftId: 3, tanggal: tomorrow, ket: 'Administrasi kantor' },
    ],
    absensi: [
      { id: 1, jadwalId: 1, masuk: '06:55', keluar: '14:05', status: 'Hadir', ket: '' },
      { id: 2, jadwalId: 2, masuk: '07:15', keluar: '14:00', status: 'Hadir', ket: 'Terlambat 15 menit' },
      { id: 3, jadwalId: 3, masuk: '07:50', keluar: '17:05', status: 'Hadir', ket: '' },
      { id: 4, jadwalId: 4, masuk: '', keluar: '', status: 'Izin', ket: 'Urusan keluarga mendesak' },

      { id: 5, jadwalId: 7, masuk: '07:00', keluar: '14:00', status: 'Hadir', ket: '' },
      { id: 6, jadwalId: 8, masuk: '14:05', keluar: '21:05', status: 'Hadir', ket: '' },
      { id: 7, jadwalId: 9, masuk: '07:55', keluar: '17:00', status: 'Hadir', ket: '' },
      { id: 8, jadwalId: 10, masuk: '', keluar: '', status: 'Sakit', ket: 'Demam, surat dokter' },
      { id: 9, jadwalId: 11, masuk: '06:50', keluar: '14:00', status: 'Hadir', ket: '' },

      { id: 10, jadwalId: 12, masuk: '07:00', keluar: '14:00', status: 'Hadir', ket: '' },
      { id: 11, jadwalId: 13, masuk: '08:00', keluar: '17:00', status: 'Hadir', ket: '' },
      { id: 12, jadwalId: 14, masuk: '14:00', keluar: '21:00', status: 'Hadir', ket: '' },
    ],
    penugasan: [
      { id: 1, petugasId: 12, tugasId: 1, tanggal: getRelativeDateStr(-5, baseDate), status: 'Selesai', ket: 'Laporan bulanan diserahkan' },
      { id: 2, petugasId: 1, tugasId: 2, tanggal: getRelativeDateStr(-3, baseDate), status: 'Selesai', ket: 'Jalur trekking pohon pinus rapi' },
      { id: 3, petugasId: 12, tugasId: 3, tanggal: getRelativeDateStr(-7, baseDate), status: 'Selesai', ket: 'Briefing mingguan 12 staf hadir' },
      { id: 4, petugasId: 8, tugasId: 4, tanggal: yesterday, status: 'Sedang Dikerjakan', ket: 'Papan tarif baru proses pasang' },
      { id: 5, petugasId: 9, tugasId: 5, tanggal: twoDaysAgo, status: 'Sedang Dikerjakan', ket: 'Cek inventaris sapu & tempat sampah' },
      { id: 6, petugasId: 12, tugasId: 1, tanggal: today, status: 'Belum Dikerjakan', ket: 'Rekap data absensi bulan berjalan' },
      { id: 7, petugasId: 3, tugasId: 2, tanggal: tomorrow, status: 'Belum Dikerjakan', ket: 'Pembersihan gardu pandang atas' },
      { id: 8, petugasId: 1, tugasId: 3, tanggal: getRelativeDateStr(2, baseDate), status: 'Belum Dikerjakan', ket: 'Persiapan briefing akhir pekan' },
      { id: 9, petugasId: 10, tugasId: 4, tanggal: today, status: 'Belum Dikerjakan', ket: 'Pengecatan ulang marka petunjuk' },
      { id: 10, petugasId: 12, tugasId: 5, tanggal: getRelativeDateStr(3, baseDate), status: 'Belum Dikerjakan', ket: 'Inventaris tiket fisik loket' },
    ],
  };
}
