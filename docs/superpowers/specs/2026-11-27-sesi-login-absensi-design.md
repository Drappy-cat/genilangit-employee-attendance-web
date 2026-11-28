# Desain Final: Sesi Login 2 Peran, Portal Absensi Karyawan & Peningkatan Operasional GENILANGIT HRIS

**Status:** Menunggu Persetujuan Implementasi  
**Tanggal:** 2026-11-27  
**Cakupan:** Sesi Autentikasi Operasional 2 Peran + Absensi Mandiri + Pos Jaga + Filter Laporan/Absensi + Roster Mingguan & Salin Jadwal + PWA Manifest

---

## 1. Tujuan & Keputusan Terkonfirmasi
Berdasarkan pilihan pengguna (**Opsi 1**, **Aturan Harian Ketat**, serta memasukkan **seluruh poin Kelompok A & B**), fitur ini mengubah aplikasi menjadi portal operasional siap-lapangan untuk **Wisata Alam Genilangit** dengan pemisahan sesi antara **Karyawan** dan **Admin SDM**, sambil menjaga **100% kompatibilitas skema 7 tabel `GENILANGIT_HRIS.accdb` dan `supabase/schema.sql`**.

### Aturan Ketat Harian yang Disetujui (`1. iya`)
1. **Wajib Check-Out Dulu:** Selama karyawan masih memiliki catatan berstatus `Hadir` hari ini dengan `keluar === ''`, panel absensi memfokuskan aksi utama pada **Catat Jam Pulang**. Shift kedua belum bisa di-check-in sebelum shift aktif ditutup jam pulangnya.
2. **Shift Dadakan (Walk-In) Maksimal 1x/Hari:** Jika karyawan sudah memiliki catatan absensi hari ini (`Hadir`, `Izin`, atau `Sakit`), form **Mulai Shift Dadakan** tidak lagi tersedia pada hari itu. Karyawan tetap dapat mencatat kehadiran shift kedua **hanya jika Admin SDM sudah menjadwalkan shift ke-2 tersebut terlebih dahulu** pada tanggal hari ini.

---

## 2. Arsitektur Sesi & Kontrol Akses (`AuthContext`)
- **Penyimpanan Sesi:** `GENILANGIT_AUTH_SESSION_V1` di `localStorage` dengan `useSyncExternalStore` + `AuthProvider` agar zero hydration warning dan kompatibel dengan `cacheComponents: true` di Next.js 16.
- **Layar Masuk (`LoginGate`):** Ditampilkan sebelum shell aplikasi saat belum ada sesi aktif (mendukung Light & Dark mode, mobile-first):
  - **Tab Karyawan (Masuk Absensi):**
    - Pencarian & daftar pilih cepat **Nama Petugas Aktif** lengkap dengan nama jabatan (mencegah salah ketik nama).
    - Input **4 Digit Akhir No. HP** yang dicocokkan terhadap data `petugas.hp`. Jika data master petugas belum memiliki 4 digit angka (`-`), sistem mengizinkan masuk dengan pilihan nama saja.
    - Panel info uji coba transparan untuk penguji (menunjukkan contoh petugas aktif yang tersedia di data awal).
  - **Tab Admin SDM:**
    - Input kode akses pengelola (default `GENILANGIT2026`, dapat diganti lewat `NEXT_PUBLIC_ADMIN_PASSCODE`, disertai keterangan jelas untuk pengujian aplikasi).
- **Pembatasan Rute & Navigasi (`AppShell` + `AuthRouteGuard`):**
  - **Peran `admin`:** Melihat seluruh 8 rute, kontrol CRUD penuh, ekspor CSV, cetak kop PDF, dan Sinkronisasi MS Access.
  - **Peran `karyawan` (`petugasId`):**
    - Otomatis diarahkan ke `/absensi` setelah login.
    - Sidebar, drawer mobile, dan bottom nav hanya menampilkan **3 menu**: **Absensi Saya** (`/absensi`), **Jadwal Saya** (`/jadwal`), dan **Tugas Saya** (`/penugasan`) sesuai aturan `antislop` R-24.
    - Membuka rute admin (`/`, `/petugas`, `/jabatan-shift`, `/laporan`, `/panduan`) secara langsung menampilkan kartu **Akses Khusus Admin SDM** dengan tombol kembali ke `/absensi` atau tombol **Masuk sebagai Admin SDM**.
    - Topbar dan sidebar menampilkan identitas sesi aktif (`Nama (Karyawan)` / `Admin SDM`) serta tombol **Keluar** (`min-h-[44px]`).
  - **Catatan Transparansi Keamanan (`antislop` R-36):** Karena skema `.accdb` tidak memiliki tabel kredensial server, sesi browser ini memisahkan alur operasional harian Admin vs Karyawan tanpa mengganti atau menambahkan sistem hash password di sisi database.

---

## 3. Portal Absensi Mandiri, 1-Ketuk & Pos Jaga (`/absensi`)
### Mode Karyawan (`karyawan`)
1. **Kartu Ringkasan Sesi Atas:**
   - Menampilkan sapaan pribadi (`Selamat bertugas, [Nama]`), jabatan, tanggal hari ini, jadwal shift besok (`tomorrow`) jika ada, jumlah tugas aktif miliknya, serta ringkasan rekap pribadinya (Hadir, Tepat Waktu, Terlambat, Izin/Sakit).
2. **Alur Kehadiran Hari Ini (`submitSelfAttendance` & `checkoutAbsensi`):**
   - **Belum absen & belum punya check-in terbuka:**
     - Jika punya jadwal hari ini tanpa absensi: pilih jadwal hari ini -> pilih status (`Hadir` / `Izin` / `Sakit`) -> tombol cepat **"Hadir (Jam Sekarang WIB)"** atau input jam manual -> pilih **Area Pos Jaga** (*Loket Utama*, *Gardu Pandang*, *Jalur Trekking*, *Area Parkir*, *Pos Keamanan*, *Kebersihan Area*, *Kantor Admin*, atau isi catatan) -> simpan.
     - Jika belum punya jadwal hari ini (dan belum ada catatan absensi hari ini sesuai Aturan Ketat): pilih **Shift Kerja** -> pilih status & pos jaga -> sistem transaksional membuat 1 jadwal hari ini (`insertJadwal`) lalu langsung menyimpan catatan absennya (`insertAbsensi`) dengan pesan konfirmasi ketepatan waktu (*Tepat Waktu* / *Terlambat*).
   - **Sedang Hadir dengan `keluar === ''`:**
     - Menampilkan kartu status **Sedang Bertugas** (jam masuk & shift aktif) beserta tombol utama **"Catat Jam Pulang Sekarang (WIB)"** atau ubah jam pulang manual, yang memanggil `updateAbsensiCheckoutInStore` (`localStorage` + tabel Supabase `absensi`).
   - **Area Pos Jaga Tanpa Ubah Skema Access:** Nilai pos jaga diformat rapi pada field `keterangan` (`[Pos: Loket Utama] catatan`) sehingga tetap tersimpan di kolom `Keterangan` pada `tbl_Absensi` di `.accdb` dan PostgreSQL.
3. **Riwayat Pribadi:** Hanya menampilkan catatan absensi milik `petugasId` yang sedang login.

### Mode Admin & Filter Riwayat + Laporan (`/absensi` & `/laporan`)
- **Filter Periode (Bulan/Rentang Tanggal) & Pencarian/Pilih Petugas** ditambahkan pada halaman **Absensi** (mode Admin) dan **Pusat Laporan** (`/laporan`):
  - Admin dapat menyaring berdasarkan **Semua / Bulan ini / Rentang tanggal (Dari - Sampai)** serta memilih **Semua Petugas / Petugas tertentu**.
  - Di `/laporan`, tabel resmi kop surat (termasuk cetakan `@media print` PDF) otomatis merekap hanya data sesuai filter aktif lengkap dengan periode cetak yang tertera pada kop laporan.

---

## 4. Roster Mingguan & Salin Jadwal (`/jadwal`)
- **Mode Tampilan Tabel/Kartu vs Roster 7 Hari (`Tampilan Daftar` | `Roster 7 Hari`)**:
  - Menampilkan kisi 7 hari mulai tanggal awal yang dipilih (default minggu hari ini) berisi ringkasan petugas per shift & tanggal dalam format responsif desktop (kisi matriks 7 kolom) dan mobile (tab/kartu per hari).
  - **Mode Karyawan:** Hanya menampilkan jadwal milik karyawan yang login (tanpa tombol buat/hapus jadwal).
- **Salin Jadwal Hari Sebelumnya / Minggu Lalu (Khusus Admin):**
  - Di bar aksi admin `/jadwal`, admin dapat memilih tanggal sumber (default kemarin) -> menyalin seluruh shift yang belum bentrok ke tanggal target (default hari ini).
  - Helper `planCopySchedules` memanfaatkan `hasScheduleConflict` sehingga jadwal yang sudah ada tidak terduplikasi dan melaporkan ringkasan jumlah jadwal berhasil disalin vs dilewati karena bentrok.

---

## 5. Dukungan PWA ("Tambahkan ke Layar Utama HP")
- Menambahkan `src/app/manifest.ts` dengan identitas resmi **GENILANGIT HRIS** (`short_name: "Genilangit HRIS"`, `start_url: "/"`, `display: "standalone"`, `background_color: "#f4f6f4"`, `theme_color: "#0F381E"`).
- Menambahkan ikon aplikasi vektor & PNG standar (`src/app/icon.tsx` atau ikon statis SVG + `apple-touch-icon` beresolusi `192x192` dan `512x512` memakai simbol pohon pinus `GenilangitPineMark` di atas latar `#0F381E`, konsisten dengan identitas aplikasi tanpa ilustrasi generik) serta metadata Apple Web App di `src/app/layout.tsx`.

---

## 6. Pengujian & Verifikasi yang Akan Dijalankan
- Penambahan unit test di `tests/hris-logic.test.mjs` untuk:
  - `extractPhonePin4` dan `verifyEmployeeCredentials`
  - Aturan ketat `resolveEmployeeAttendanceState` (check-out wajib didahulukan, walk-in 1x/hari, shift ke-2 terjadwal admin diizinkan setelah check-out)
  - `planCopySchedules` (salin anti-bentrok)
  - Filter periode tanggal + petugas pada laporan & absensi
- Validasi `tsc --noEmit`, `npm run lint`, `npm run build`, pemindaian em-dash, serta deploy ke Vercel produksi.
