export type Gender = 'Laki-laki' | 'Perempuan';
export type PetugasStatus = 'Aktif' | 'Tidak Aktif';
export type AbsensiStatus = 'Hadir' | 'Izin' | 'Sakit';
export type PrioritasLevel = 'Tinggi' | 'Sedang' | 'Rendah';
export type PenugasanStatus = 'Belum Dikerjakan' | 'Sedang Dikerjakan' | 'Selesai';
export type ReportType = 'petugas' | 'jadwal' | 'absensi' | 'penugasan';
export type StorageMode = 'supabase' | 'local';

export interface Jabatan {
  id: number;
  nama: string;
  deskripsi: string;
}

export interface Shift {
  id: number;
  nama: string;
  mulai: string;
  selesai: string;
}

export interface Tugas {
  id: number;
  nama: string;
  deskripsi: string;
  prioritas: PrioritasLevel;
}

export interface Petugas {
  id: number;
  nama: string;
  jk: Gender;
  jabatanId: number;
  hp: string;
  tgl: string;
  alamat: string;
  status: PetugasStatus;
}

export interface Jadwal {
  id: number;
  petugasId: number;
  shiftId: number;
  tanggal: string;
  ket: string;
}

export interface Absensi {
  id: number;
  jadwalId: number;
  masuk: string;
  keluar: string;
  status: AbsensiStatus;
  ket: string;
}

export interface Penugasan {
  id: number;
  petugasId: number;
  tugasId: number;
  tanggal: string;
  status: PenugasanStatus;
  ket: string;
}

export interface HrisDatabase {
  jabatan: Jabatan[];
  shift: Shift[];
  petugas: Petugas[];
  tugas: Tugas[];
  jadwal: Jadwal[];
  absensi: Absensi[];
  penugasan: Penugasan[];
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export type AuthRole = 'admin' | 'karyawan';

export type AuthSession =
  | { role: 'admin' }
  | { role: 'karyawan'; petugasId: number };

export type EmployeeAttendanceState =
  | { mode: 'checkout-required'; activeAbsensi: Absensi; activeJadwal: Jadwal }
  | { mode: 'scheduled'; availableTodayJadwals: Jadwal[] }
  | { mode: 'walk-in'; hasAttendanceToday: false }
  | { mode: 'completed-today'; todayAbsensis: Absensi[] };
