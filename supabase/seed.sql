-- Data Awal GENILANGIT HRIS (Diekstrak dari GENILANGIT_HRIS.accdb)
-- Gunakan setelah menjalankan supabase/schema.sql

TRUNCATE TABLE absensi, penugasan, jadwal, petugas, tugas, shift, jabatan RESTART IDENTITY CASCADE;

INSERT INTO jabatan (id, nama, deskripsi) VALUES
  (1, 'Pemandu Wisata', 'Memandu dan memberikan informasi kepada pengunjung selama berwisata di area Genilangit'),
  (2, 'Kasir & Tiket', 'Mengelola penjualan tiket masuk dan transaksi keuangan harian wisata'),
  (3, 'Keamanan', 'Menjaga keamanan dan ketertiban seluruh area wisata Genilangit'),
  (4, 'Kebersihan', 'Menjaga kebersihan, kerapian, dan keindahan seluruh area wisata'),
  (5, 'Parkir', 'Mengelola area parkir kendaraan pengunjung dan membantu kelancaran lalu lintas'),
  (6, 'Administrasi', 'Mengelola administrasi, dokumentasi, dan koordinasi operasional wisata');

INSERT INTO shift (id, nama, jam_mulai, jam_selesai) VALUES
  (1, 'Shift Pagi', '07:00', '14:00'),
  (2, 'Shift Siang', '14:00', '21:00'),
  (3, 'Shift Full Day', '08:00', '17:00');

INSERT INTO petugas (id, nama, jenis_kelamin, jabatan_id, no_hp, tanggal_bergabung, alamat, status) VALUES
  (1, 'Budi Santoso', 'Laki-laki', 1, '0812-3456-7890', '2023-03-01', 'Desa Takeran, Magetan', 'Aktif'),
  (2, 'Siti Rahayu', 'Perempuan', 1, '0813-2345-6789', '2023-04-15', 'Kelurahan Selosari, Magetan', 'Aktif'),
  (3, 'Ahmad Fauzi', 'Laki-laki', 1, '0857-1234-5678', '2023-06-10', 'Desa Genilangit, Poncol, Magetan', 'Aktif'),
  (4, 'Dewi Lestari', 'Perempuan', 2, '0821-3456-7891', '2023-01-01', 'Desa Sidorejo, Magetan', 'Aktif'),
  (5, 'Roni Haryanto', 'Laki-laki', 2, '0856-7654-3210', '2023-02-20', 'Kelurahan Magetan, Magetan', 'Aktif'),
  (6, 'Joko Widiyanto', 'Laki-laki', 3, '0819-8765-4321', '2023-01-05', 'Desa Poncol, Magetan', 'Aktif'),
  (7, 'Hendra Gunawan', 'Laki-laki', 3, '0877-6543-2109', '2023-03-12', 'Desa Umbulrejo, Magetan', 'Aktif'),
  (8, 'Sri Wahyuni', 'Perempuan', 4, '0898-5432-1098', '2023-02-01', 'Kelurahan Rejomulyo, Magetan', 'Aktif'),
  (9, 'Eko Prasetyo', 'Laki-laki', 4, '0831-4321-0987', '2023-04-08', 'Desa Tawanganom, Magetan', 'Aktif'),
  (10, 'Yuni Astuti', 'Perempuan', 4, '0852-3210-9876', '2023-05-14', 'Kelurahan Tambran, Magetan', 'Aktif'),
  (11, 'Dian Permatasari', 'Perempuan', 5, '0864-2109-8765', '2023-03-01', 'Desa Cepoko, Magetan', 'Aktif'),
  (12, 'Cahyo Nugroho', 'Laki-laki', 6, '0875-1098-7654', '2023-01-15', 'Kelurahan Magetan, Magetan', 'Aktif');

INSERT INTO tugas (id, nama, deskripsi, prioritas) VALUES
  (1, 'Pembuatan Laporan Bulanan', 'Menyusun laporan jumlah kunjungan wisatawan dan rekapitulasi operasional bulanan', 'Tinggi'),
  (2, 'Perawatan Jalur Trekking', 'Membersihkan dan memperbaiki jalur trekking untuk kenyamanan pengunjung', 'Sedang'),
  (3, 'Briefing Mingguan Petugas', 'Rapat koordinasi operasional mingguan seluruh petugas wisata Genilangit', 'Tinggi'),
  (4, 'Pembaruan Papan Informasi', 'Memperbarui informasi tarif dan jam buka di papan informasi pengunjung', 'Rendah'),
  (5, 'Inventaris Peralatan', 'Mendata dan memeriksa kondisi seluruh peralatan operasional wisata', 'Sedang');

INSERT INTO jadwal (id, petugas_id, shift_id, tanggal_kerja, keterangan) VALUES
  (1, 1, 1, CURRENT_DATE, 'Jadwal pemandu pagi'),
  (2, 2, 1, CURRENT_DATE, 'Jadwal pemandu pagi'),
  (3, 4, 3, CURRENT_DATE, 'Shift tiket full day'),
  (4, 6, 1, CURRENT_DATE, 'Keamanan pos depan'),
  (5, 8, 3, CURRENT_DATE, 'Kebersihan area utama'),
  (6, 11, 3, CURRENT_DATE, 'Pengaturan parkir bus'),
  (7, 1, 1, CURRENT_DATE - INTERVAL '1 day', 'Jadwal rutin'),
  (8, 3, 2, CURRENT_DATE - INTERVAL '1 day', 'Shift siang pemandu'),
  (9, 5, 3, CURRENT_DATE - INTERVAL '1 day', 'Kasir tiket'),
  (10, 7, 2, CURRENT_DATE - INTERVAL '1 day', 'Keamanan malam'),
  (11, 9, 1, CURRENT_DATE - INTERVAL '1 day', 'Kebersihan pagi'),
  (12, 2, 1, CURRENT_DATE - INTERVAL '2 days', 'Pemandu wisata'),
  (13, 4, 3, CURRENT_DATE - INTERVAL '2 days', 'Kasir tiket'),
  (14, 6, 2, CURRENT_DATE - INTERVAL '2 days', 'Keamanan pos 2'),
  (15, 1, 1, CURRENT_DATE - INTERVAL '3 days', 'Jadwal evaluasi'),
  (16, 3, 1, CURRENT_DATE - INTERVAL '3 days', 'Jadwal evaluasi'),
  (17, 1, 1, CURRENT_DATE + INTERVAL '1 day', 'Jadwal besok'),
  (18, 2, 2, CURRENT_DATE + INTERVAL '1 day', 'Shift siang'),
  (19, 12, 3, CURRENT_DATE + INTERVAL '1 day', 'Administrasi kantor');

INSERT INTO absensi (id, jadwal_id, jam_masuk, jam_keluar, status, keterangan) VALUES
  (1, 1, '06:55', '14:05', 'Hadir', ''),
  (2, 2, '07:15', '14:00', 'Hadir', 'Terlambat 15 menit'),
  (3, 3, '07:50', '17:05', 'Hadir', ''),
  (4, 4, NULL, NULL, 'Izin', 'Urusan keluarga mendesak'),
  (5, 7, '07:00', '14:00', 'Hadir', ''),
  (6, 8, '14:05', '21:05', 'Hadir', ''),
  (7, 9, '07:55', '17:00', 'Hadir', ''),
  (8, 10, NULL, NULL, 'Sakit', 'Demam, surat dokter'),
  (9, 11, '06:50', '14:00', 'Hadir', ''),
  (10, 12, '07:00', '14:00', 'Hadir', ''),
  (11, 13, '08:00', '17:00', 'Hadir', ''),
  (12, 14, '14:00', '21:00', 'Hadir', '');

INSERT INTO penugasan (id, petugas_id, tugas_id, tanggal, status, catatan) VALUES
  (1, 12, 1, CURRENT_DATE - INTERVAL '5 days', 'Selesai', 'Laporan telah diserahkan ke manajemen'),
  (2, 1, 2, CURRENT_DATE - INTERVAL '3 days', 'Selesai', 'Jalur trekking sudah diperbaiki'),
  (3, 12, 3, CURRENT_DATE - INTERVAL '7 days', 'Selesai', 'Briefing dilaksanakan, 10 petugas hadir'),
  (4, 8, 4, CURRENT_DATE - INTERVAL '1 day', 'Sedang Dikerjakan', 'Papan sedang diperbarui'),
  (5, 9, 5, CURRENT_DATE - INTERVAL '2 days', 'Sedang Dikerjakan', 'Inventaris sebagian sudah dicek'),
  (6, 12, 1, CURRENT_DATE, 'Belum Dikerjakan', 'Rekap data absensi bulan berjalan'),
  (7, 3, 2, CURRENT_DATE + INTERVAL '1 day', 'Belum Dikerjakan', 'Pembersihan gardu pandang atas'),
  (8, 1, 3, CURRENT_DATE + INTERVAL '2 days', 'Belum Dikerjakan', 'Persiapan briefing akhir pekan'),
  (9, 10, 4, CURRENT_DATE, 'Belum Dikerjakan', 'Pengecatan ulang marka petunjuk'),
  (10, 12, 5, CURRENT_DATE + INTERVAL '3 days', 'Belum Dikerjakan', 'Inventaris tiket fisik loket');

-- Sinkronkan ulang sequence ID agar insert berikutnya tidak bentrok
SELECT setval(pg_get_serial_sequence('jabatan', 'id'), COALESCE((SELECT MAX(id) FROM jabatan), 1));
SELECT setval(pg_get_serial_sequence('shift', 'id'), COALESCE((SELECT MAX(id) FROM shift), 1));
SELECT setval(pg_get_serial_sequence('tugas', 'id'), COALESCE((SELECT MAX(id) FROM tugas), 1));
SELECT setval(pg_get_serial_sequence('petugas', 'id'), COALESCE((SELECT MAX(id) FROM petugas), 1));
SELECT setval(pg_get_serial_sequence('jadwal', 'id'), COALESCE((SELECT MAX(id) FROM jadwal), 1));
SELECT setval(pg_get_serial_sequence('absensi', 'id'), COALESCE((SELECT MAX(id) FROM absensi), 1));
SELECT setval(pg_get_serial_sequence('penugasan', 'id'), COALESCE((SELECT MAX(id) FROM penugasan), 1));
