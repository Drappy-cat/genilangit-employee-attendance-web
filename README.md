# GENILANGIT HRIS Web Application

Aplikasi web HRIS (Human Resource Information System) untuk **Wisata Alam Genilangit, Kec. Poncol, Kab. Magetan, Jawa Timur**, dikonversi ke **Next.js (App Router) + React + TypeScript + Tailwind CSS** dengan dukungan **Supabase PostgreSQL** dan jembatan sinkronisasi **Microsoft Access (`GENILANGIT_HRIS.accdb`)**, siap deploy ke **Vercel**.

## Fitur Utama

1. **Dashboard Eksekutif SDM (`/`)**: 5 kartu KPI live, grafik Chart.js (status kehadiran & distribusi divisi), jadwal kerja hari ini dengan aksi cepat catat absen, dan daftar tugas mendesak.
2. **Manajemen Data Petugas (`/petugas`)**: Pencarian nama/HP/alamat, filter divisi & status, tambah petugas baru, ubah status aktif/nonaktif, ekspor CSV.
3. **Master Jabatan & Shift (`/jabatan-shift`)**: Kelola daftar jabatan dan shift kerja operasional.
4. **Jadwal Kerja (`/jadwal`)**: Filter tanggal, validasi anti-jadwal bentrok (*composite unique*), hapus jadwal dengan konfirmasi, ekspor CSV.
5. **Absensi & Kehadiran (`/absensi`)**: Deteksi otomatis jadwal lampau yang perlu diverifikasi, evaluasi ketepatan waktu (*Tepat Waktu* vs *Terlambat*), relasi *One-to-One* per jadwal.
6. **Distribusi Penugasan (`/penugasan`)**: Filter status pengerjaan dan transisi status tugas lapangan (*Belum Dikerjakan* -> *Sedang Dikerjakan* -> *Selesai*).
7. **Pusat Laporan (`/laporan`)**: 4 format laporan resmi ber-kop Wisata Alam Genilangit siap cetak / ekspor PDF.
8. **Panduan & Jembatan Microsoft Access (`/panduan`)**: Impor/ekspor snapshot JSON serta skrip sinkronisasi `scripts/sync_access.ps1` untuk menghubungkan `GENILANGIT_HRIS.accdb` di Windows.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Tanpa konfigurasi `.env.local`, aplikasi berjalan menggunakan penyimpanan lokal browser (`LocalStorage`) yang telah terisi data simulasi dari `GENILANGIT_HRIS.accdb`.

## Menghubungkan ke Supabase & Deploy ke Vercel

1. Buat project baru di [supabase.com](https://supabase.com).
2. Jalankan SQL pada `supabase/schema.sql`, lalu jalankan `supabase/seed.sql` melalui **SQL Editor** Supabase.
3. Salin `.env.example` menjadi `.env.local` lalu isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Deploy folder `genilangit-hris-web` ke [vercel.com](https://vercel.com) dengan menambahkan dua environment variable tersebut.

## Sinkronisasi dengan `GENILANGIT_HRIS.accdb` (Windows)

```powershell
# Ekspor seluruh tabel Access menjadi JSON untuk diunggah ke web
.\scripts\sync_access.ps1 -Action ExportJson

# Kirim langsung data dari file Access ke Supabase
.\scripts\sync_access.ps1 -Action PushToSupabase -SupabaseUrl "https://xxx.supabase.co" -SupabaseKey "YOUR_KEY"

# Impor perubahan JSON dari web kembali ke GENILANGIT_HRIS.accdb
.\scripts\sync_access.ps1 -Action ImportJsonToAccess
```
