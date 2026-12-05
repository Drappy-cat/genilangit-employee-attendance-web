import type {
  Absensi,
  AbsensiStatus,
  AuthSession,
  EmployeeAttendanceState,
  HrisDatabase,
  Jabatan,
  Jadwal,
  Petugas,
  Shift,
} from '@/types/hris';

/**
 * Formats a date relative to today (in local timezone) as YYYY-MM-DD.
 */
export function getRelativeDateStr(offsetDays = 0, baseDate = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTimeShort(timeValue: string | null | undefined): string {
  if (!timeValue) return '';
  return timeValue.slice(0, 5);
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function computeShiftDurationLabel(mulai: string, selesai: string): string {
  const [h1, m1] = mulai.split(':').map(Number);
  const [h2, m2] = selesai.split(':').map(Number);
  if (Number.isNaN(h1) || Number.isNaN(m1) || Number.isNaN(h2) || Number.isNaN(m2)) {
    return '-';
  }
  const diffMinutes = h2 * 60 + m2 - (h1 * 60 + m1);
  if (diffMinutes <= 0) return '-';
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return mins === 0 ? `${hours} jam` : `${hours}j ${mins}m`;
}

/**
 * Enforces the Microsoft Access composite unique constraint on tbl_Jadwal:
 * one staff member cannot hold two shifts on the same date and shift ID.
 */
export function hasScheduleConflict(
  jadwalList: Jadwal[],
  petugasId: number,
  tanggal: string,
  shiftId: number
): boolean {
  return jadwalList.some(
    (j) => j.petugasId === petugasId && j.tanggal === tanggal && j.shiftId === shiftId
  );
}

/**
 * Enforces the One-to-One attendance constraint (tbl_Jadwal -> tbl_Absensi).
 */
export function hasAttendanceForSchedule(absensiList: Absensi[], jadwalId: number): boolean {
  return absensiList.some((a) => a.jadwalId === jadwalId);
}

/**
 * Validates and builds an updated attendance row while preserving 1:1 jadwalId binding.
 */
export function buildUpdatedAbsensiRecord(
  existing: Absensi,
  patch: {
    status: AbsensiStatus;
    masuk: string;
    keluar: string;
    ket: string;
  }
): Absensi {
  const trimmedMasuk = patch.masuk.trim();
  const trimmedKeluar = patch.keluar.trim();
  if (patch.status === 'Hadir' && !trimmedMasuk) {
    throw new Error('Jam masuk wajib diisi untuk status Hadir.');
  }

  return {
    id: existing.id,
    jadwalId: existing.jadwalId,
    status: patch.status,
    masuk: patch.status === 'Hadir' ? formatTimeShort(trimmedMasuk) : '',
    keluar: patch.status === 'Hadir' && trimmedKeluar ? formatTimeShort(trimmedKeluar) : '',
    ket: patch.ket.trim(),
  };
}

export function evaluateAttendancePunctuality(
  absensi: Absensi,
  shift: Shift | undefined
): 'Tepat Waktu' | 'Terlambat' | '-' {
  if (absensi.status !== 'Hadir' || !absensi.masuk || !shift) {
    return '-';
  }
  const masuk = formatTimeShort(absensi.masuk);
  const mulai = formatTimeShort(shift.mulai);
  return masuk > mulai ? 'Terlambat' : 'Tepat Waktu';
}

export function getUnverifiedSchedules(
  jadwalList: Jadwal[],
  absensiList: Absensi[],
  todayIso: string
): Jadwal[] {
  const recordedJadwalIds = new Set(absensiList.map((a) => a.jadwalId));
  return jadwalList.filter((j) => j.tanggal < todayIso && !recordedJadwalIds.has(j.id));
}

export function getAvailableSchedulesForAttendance(
  jadwalList: Jadwal[],
  absensiList: Absensi[]
): Jadwal[] {
  const recordedJadwalIds = new Set(absensiList.map((a) => a.jadwalId));
  return jadwalList.filter((j) => !recordedJadwalIds.has(j.id));
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) before wrapping in CSV quotes.
 */
function escapeCsvCell(raw: string | number | null | undefined): string {
  const str = String(raw ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function buildCsvContent(
  db: HrisDatabase,
  type: 'petugas' | 'jadwal' | 'absensi'
): { content: string; fileName: string } {
  const dateTag = getRelativeDateStr(0);
  const fileName = `Genilangit_HRIS_${type}_${dateTag}.csv`;
  const lines: string[] = [];

  if (type === 'petugas') {
    const jabatanById = new Map(db.jabatan.map((j) => [j.id, j.nama]));
    lines.push('ID,Nama Petugas,Jenis Kelamin,No HP,Jabatan,Alamat,Tanggal Bergabung,Status');
    for (const p of db.petugas) {
      const jab = jabatanById.get(p.jabatanId) ?? '';
      lines.push(
        [p.id, p.nama, p.jk, p.hp, jab, p.alamat, p.tgl, p.status].map(escapeCsvCell).join(',')
      );
    }
  } else if (type === 'jadwal') {
    const petugasById = new Map(db.petugas.map((p) => [p.id, p.nama]));
    const shiftById = new Map(db.shift.map((s) => [s.id, s]));
    lines.push('ID,Tanggal,Nama Petugas,Shift,Jam Mulai,Jam Selesai,Keterangan');
    for (const j of db.jadwal) {
      const pet = petugasById.get(j.petugasId) ?? '';
      const shf = shiftById.get(j.shiftId);
      lines.push(
        [j.id, j.tanggal, pet, shf?.nama ?? '', shf?.mulai ?? '', shf?.selesai ?? '', j.ket]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  } else {
    const jadwalById = new Map(db.jadwal.map((j) => [j.id, j]));
    const petugasById = new Map(db.petugas.map((p) => [p.id, p.nama]));
    const shiftById = new Map(db.shift.map((s) => [s.id, s.nama]));
    lines.push('ID Absensi,ID Jadwal,Tanggal,Nama Petugas,Shift,Jam Masuk,Jam Keluar,Status,Keterangan');
    for (const a of db.absensi) {
      const jad = jadwalById.get(a.jadwalId);
      const pet = jad ? (petugasById.get(jad.petugasId) ?? '') : '';
      const shf = jad ? (shiftById.get(jad.shiftId) ?? '') : '';
      lines.push(
        [a.id, a.jadwalId, jad?.tanggal ?? '', pet, shf, a.masuk, a.keluar, a.status, a.ket]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  return { content: '\uFEFF' + lines.join('\n'), fileName };
}

/**
 * Parses either normalized web JSON or raw GENILANGIT_HRIS.accdb OLEDB JSON dumps.
 */
export function parseImportedAccessJson(rawText: string): HrisDatabase {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  const root = (
    parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed
  ) as Record<string, unknown>;

  if (Array.isArray(root.tbl_Jabatan) && Array.isArray(root.tbl_Petugas)) {
    const asArr = (key: string) =>
      Array.isArray(root[key]) ? (root[key] as Record<string, unknown>[]) : [];

    return {
      jabatan: asArr('tbl_Jabatan').map((r) => ({
        id: Number(r.ID_Jabatan),
        nama: String(r.Nama_Jabatan ?? ''),
        deskripsi: String(r.Deskripsi_Jabatan ?? ''),
      })),
      shift: asArr('tbl_Shift').map((r) => ({
        id: Number(r.ID_Shift),
        nama: String(r.Nama_Shift ?? ''),
        mulai: extractTimeFromAccessString(r.Jam_Mulai),
        selesai: extractTimeFromAccessString(r.Jam_Selesai),
      })),
      tugas: asArr('tbl_Tugas').map((r) => ({
        id: Number(r.ID_Tugas),
        nama: String(r.Nama_Tugas ?? ''),
        deskripsi: String(r.Deskripsi_Tugas ?? ''),
        prioritas: normalizePrioritas(r.Prioritas),
      })),
      petugas: asArr('tbl_Petugas').map((r) => ({
        id: Number(r.ID_Petugas),
        nama: String(r.Nama_Petugas ?? ''),
        jk: r.Jenis_Kelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
        jabatanId: Number(r.ID_Jabatan),
        hp: String(r.No_HP ?? '-'),
        tgl: extractDateFromAccessString(r.Tanggal_Bergabung),
        alamat: String(r.Alamat ?? '-'),
        status: r.Status_Petugas === 'Tidak Aktif' ? 'Tidak Aktif' : 'Aktif',
      })),
      jadwal: asArr('tbl_Jadwal').map((r) => ({
        id: Number(r.ID_Jadwal),
        petugasId: Number(r.ID_Petugas),
        shiftId: Number(r.ID_Shift),
        tanggal: extractDateFromAccessString(r.Tanggal_Kerja),
        ket: String(r.Keterangan ?? ''),
      })),
      absensi: asArr('tbl_Absensi').map((r) => ({
        id: Number(r.ID_Absensi),
        jadwalId: Number(r.ID_Jadwal),
        masuk: extractTimeFromAccessString(r.Jam_Masuk),
        keluar: extractTimeFromAccessString(r.Jam_Keluar),
        status: normalizeAbsensiStatus(r.Status_Absensi),
        ket: String(r.Keterangan ?? ''),
      })),
      penugasan: asArr('tbl_Penugasan').map((r) => ({
        id: Number(r.ID_Penugasan),
        petugasId: Number(r.ID_Petugas),
        tugasId: Number(r.ID_Tugas),
        tanggal: extractDateFromAccessString(r.Tanggal_Penugasan),
        status: normalizePenugasanStatus(r.Status_Pengerjaan),
        ket: String(r.Keterangan ?? ''),
      })),
    };
  }

  const requiredKeys: (keyof HrisDatabase)[] = [
    'jabatan',
    'shift',
    'petugas',
    'tugas',
    'jadwal',
    'absensi',
    'penugasan',
  ];
  for (const key of requiredKeys) {
    if (!Array.isArray(root[key])) {
      throw new Error(`Struktur JSON tidak valid: tabel '${key}' tidak ditemukan.`);
    }
  }
  return root as unknown as HrisDatabase;
}

function extractDateFromAccessString(val: unknown): string {
  if (!val) return '';
  const str = String(val);
  return str.slice(0, 10);
}

function extractTimeFromAccessString(val: unknown): string {
  if (!val) return '';
  const str = String(val);
  const match = str.match(/(\d{2}:\d{2})/);
  return match ? match[1] : '';
}

function normalizePrioritas(val: unknown): 'Tinggi' | 'Sedang' | 'Rendah' {
  if (val === 'Tinggi' || val === 'Rendah') return val;
  return 'Sedang';
}

function normalizeAbsensiStatus(val: unknown): 'Hadir' | 'Izin' | 'Sakit' {
  if (val === 'Izin' || val === 'Sakit') return val;
  return 'Hadir';
}

function normalizePenugasanStatus(
  val: unknown
): 'Belum Dikerjakan' | 'Sedang Dikerjakan' | 'Selesai' {
  if (val === 'Sedang Dikerjakan' || val === 'Selesai') return val;
  return 'Belum Dikerjakan';
}

export const POS_JAGA_OPTIONS = [
  'Loket Utama',
  'Gardu Pandang',
  'Jalur Trekking',
  'Area Parkir',
  'Pos Keamanan',
  'Kebersihan Area',
  'Kantor Admin',
] as const;

export function extractPhonePin4(phone: string | null | undefined): string | null {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 4) return null;
  return digits.slice(-4);
}

export function verifyEmployeeCredentials(
  petugasList: Petugas[],
  petugasId: number,
  pinInput: string
): { ok: true; petugas: Petugas } | { ok: false; error: string } {
  const staff = petugasList.find((p) => p.id === petugasId);
  if (!staff) {
    return { ok: false, error: 'Nama petugas tidak ditemukan dalam daftar.' };
  }
  if (staff.status !== 'Aktif') {
    return {
      ok: false,
      error: 'Status petugas tidak aktif. Hubungi Admin SDM untuk mengaktifkan kembali.',
    };
  }
  const expectedPin = extractPhonePin4(staff.hp);
  if (expectedPin !== null) {
    const cleanInput = pinInput.replace(/\D/g, '');
    if (cleanInput !== expectedPin) {
      return {
        ok: false,
        error: '4 digit terakhir No. HP tidak cocok dengan data petugas.',
      };
    }
  }
  return { ok: true, petugas: staff };
}

export function formatPosKeterangan(pos: string, catatan: string): string {
  const cleanPos = pos.trim();
  const cleanNote = catatan.trim();
  if (!cleanPos) return cleanNote;
  const tag = `[Pos: ${cleanPos}]`;
  if (!cleanNote) return tag;
  if (cleanNote.startsWith('[Pos:')) return cleanNote;
  return `${tag} ${cleanNote}`;
}

export function formatCurrentTimeWib(baseDate = new Date()): string {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(baseDate);
  return formatted.replace('.', ':');
}

export function resolveEmployeeAttendanceState(
  jadwalList: Jadwal[],
  absensiList: Absensi[],
  petugasId: number,
  todayIso: string
): EmployeeAttendanceState {
  if (!todayIso) {
    return { mode: 'walk-in', hasAttendanceToday: false };
  }

  const todayJadwals = jadwalList.filter(
    (j) => j.petugasId === petugasId && j.tanggal === todayIso
  );
  const absensiByJadwal = new Map<number, Absensi>();
  for (const a of absensiList) {
    absensiByJadwal.set(a.jadwalId, a);
  }

  const todayAbsensis: Absensi[] = [];
  const availableTodayJadwals: Jadwal[] = [];

  for (const jad of todayJadwals) {
    const abs = absensiByJadwal.get(jad.id);
    if (abs) {
      todayAbsensis.push(abs);
      if (abs.status === 'Hadir' && !abs.keluar) {
        return { mode: 'checkout-required', activeAbsensi: abs, activeJadwal: jad };
      }
    } else {
      availableTodayJadwals.push(jad);
    }
  }

  if (availableTodayJadwals.length > 0) {
    return { mode: 'scheduled', availableTodayJadwals };
  }

  if (todayAbsensis.length > 0) {
    return { mode: 'completed-today', todayAbsensis };
  }

  return { mode: 'walk-in', hasAttendanceToday: false };
}

export function planCopySchedules(
  jadwalList: Jadwal[],
  sourceDate: string,
  targetDate: string
): {
  toCreate: Omit<Jadwal, 'id'>[];
  skippedConflicts: number;
  sourceEmpty: boolean;
} {
  const sourceJadwals = jadwalList.filter((j) => j.tanggal === sourceDate);
  if (sourceJadwals.length === 0) {
    return { toCreate: [], skippedConflicts: 0, sourceEmpty: true };
  }

  const simulatedList: Jadwal[] = [...jadwalList];
  const toCreate: Omit<Jadwal, 'id'>[] = [];
  let skippedConflicts = 0;

  for (const src of sourceJadwals) {
    if (hasScheduleConflict(simulatedList, src.petugasId, targetDate, src.shiftId)) {
      skippedConflicts++;
      continue;
    }
    const draft: Omit<Jadwal, 'id'> = {
      petugasId: src.petugasId,
      shiftId: src.shiftId,
      tanggal: targetDate,
      ket: src.ket,
    };
    toCreate.push(draft);
    simulatedList.push({ id: -toCreate.length, ...draft });
  }

  return { toCreate, skippedConflicts, sourceEmpty: false };
}

export function isDateInRange(
  dateStr: string,
  fromDate?: string,
  toDate?: string
): boolean {
  if (!dateStr) return false;
  if (fromDate && dateStr < fromDate) return false;
  if (toDate && dateStr > toDate) return false;
  return true;
}

export function shouldInvalidateEmployeeSession(
  session: AuthSession | null,
  petugasList: Petugas[],
  isDbReady: boolean,
  dbError: string | null
): boolean {
  if (!isDbReady || dbError || session?.role !== 'karyawan') {
    return false;
  }
  const found = petugasList.find((p) => p.id === session.petugasId);
  return !found || found.status !== 'Aktif';
}

export function resolveEffectiveSubmitTime(
  editedValue: string,
  hasUserEdited: boolean,
  nowWib: string
): string {
  if (hasUserEdited && editedValue.trim()) {
    return editedValue.trim();
  }
  return nowWib;
}

export async function executeCopyScheduleBatch(
  drafts: Omit<Jadwal, 'id'>[],
  persistOne: (draft: Omit<Jadwal, 'id'>) => Promise<Jadwal>
): Promise<{ created: Jadwal[]; error: unknown | null }> {
  const created: Jadwal[] = [];
  for (const draft of drafts) {
    try {
      const saved = await persistOne(draft);
      created.push(saved);
    } catch (err) {
      return { created, error: err };
    }
  }
  return { created, error: null };
}

export function buildWeekDateRange(startIso: string, days = 7): string[] {
  if (!startIso) return [];
  const [y, m, d] = startIso.split('-').map(Number);
  if (!y || !m || !d) return [];
  const base = new Date(y, m - 1, d);
  return Array.from({ length: days }, (_, idx) => getRelativeDateStr(idx, base));
}

export function stepGalleryIndex(current: number, total: number, delta: 1 | -1): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  const normalizedCurrent = ((Math.trunc(current) % total) + total) % total;
  return (normalizedCurrent + delta + total) % total;
}

export function validateScenicGalleryEntries(
  entries: ReadonlyArray<{ year: number; width: number; height: number }>,
  minYear = 2024
): boolean {
  if (entries.length === 0) return false;
  return entries.every(
    (item) =>
      Number.isFinite(item.year) &&
      item.year >= minYear &&
      Number.isFinite(item.width) &&
      Number.isFinite(item.height) &&
      item.width > item.height
  );
}

export const ADMIN_SIMULATION_USERNAME = 'admin';
export const ADMIN_SIMULATION_PASSWORD = 'admin123';

export function verifyAdminCredentials(
  usernameInput: string,
  passwordInput: string,
  expectedUsername = ADMIN_SIMULATION_USERNAME,
  expectedPassword = ADMIN_SIMULATION_PASSWORD
): { ok: true } | { ok: false; error: string } {
  const cleanUser = usernameInput.trim().toLowerCase();
  const cleanPass = passwordInput.trim();
  if (!cleanUser) {
    return { ok: false, error: 'Username Admin wajib diisi.' };
  }
  if (!cleanPass) {
    return { ok: false, error: 'Password Admin wajib diisi.' };
  }
  if (cleanUser !== expectedUsername.trim().toLowerCase() || cleanPass !== expectedPassword.trim()) {
    return { ok: false, error: 'Username atau password Admin SDM tidak sesuai.' };
  }
  return { ok: true };
}

export interface ParkZoneDefinition {
  readonly id: string;
  readonly nama: string;
  readonly shortLabel: string;
  readonly areaLabel: string;
  readonly elevationLabel: string;
  readonly deskripsi: string;
  readonly defaultDivisions: readonly string[];
  readonly keywords: readonly string[];
  readonly xPct: number;
  readonly yPct: number;
}

export const GENILANGIT_PARK_ZONES: readonly ParkZoneDefinition[] = [
  {
    id: 'gardu-pandang',
    nama: 'Gardu Pandang',
    shortLabel: 'Gardu Atas',
    areaLabel: 'Puncak & Anjungan Kayu',
    elevationLabel: 'Zona Atas',
    deskripsi:
      'Anjungan pandang lereng Gunung Lawu dan spot foto panorama lembah Wonomulyo.',
    defaultDivisions: ['Pemandu Wisata'],
    keywords: ['gardu', 'anjungan', 'puncak', 'panorama'],
    xPct: 52,
    yPct: 24,
  },
  {
    id: 'jalur-trekking',
    nama: 'Jalur Trekking',
    shortLabel: 'Hutan Pinus',
    areaLabel: 'Kawasan Hutan Pinus Tengah',
    elevationLabel: 'Zona Tengah',
    deskripsi:
      'Jalur jalan kaki di bawah tegakan pinus yang dipandu tim pemandu wisata Genilangit.',
    defaultDivisions: ['Pemandu Wisata'],
    keywords: ['trekking', 'pinus', 'pemandu', 'jalur'],
    xPct: 24,
    yPct: 43,
  },
  {
    id: 'kebersihan-area',
    nama: 'Kebersihan Area',
    shortLabel: 'Plaza Taman',
    areaLabel: 'Plaza Air Terjun & Gazebo',
    elevationLabel: 'Zona Plaza',
    deskripsi:
      'Area taman utama, bangku istirahat, gazebo berkabut, dan fasilitas kebersihan pengunjung.',
    defaultDivisions: ['Kebersihan'],
    keywords: ['kebersihan', 'area utama', 'plaza', 'gazebo', 'taman'],
    xPct: 76,
    yPct: 44,
  },
  {
    id: 'loket-utama',
    nama: 'Loket Utama',
    shortLabel: 'Loket Tiket',
    areaLabel: 'Gerbang & Landmark Genilangit',
    elevationLabel: 'Pintu Masuk',
    deskripsi:
      'Pusat penjualan tiket masuk pengunjung, kasir wahana, dan sambutan awal di landmark batu.',
    defaultDivisions: ['Kasir & Tiket'],
    keywords: ['loket', 'tiket', 'kasir', 'gerbang'],
    xPct: 50,
    yPct: 60,
  },
  {
    id: 'kantor-admin',
    nama: 'Kantor Admin',
    shortLabel: 'Kantor SDM',
    areaLabel: 'Pos Informasi & Sekretariat',
    elevationLabel: 'Sisi Timur Plaza',
    deskripsi:
      'Pusat informasi wisata, pengelolaan administrasi staf, penugasan harian, dan arsip laporan.',
    defaultDivisions: ['Administrasi'],
    keywords: ['kantor', 'admin', 'administrasi', 'sekretariat'],
    xPct: 80,
    yPct: 71,
  },
  {
    id: 'pos-keamanan',
    nama: 'Pos Keamanan',
    shortLabel: 'Pos Jaga',
    areaLabel: 'Pos Depan & Patroli Area',
    elevationLabel: 'Akses Gerbang',
    deskripsi:
      'Pengawasan keluar-masuk area wisata, ketertiban titik ramai, dan respon darurat.',
    defaultDivisions: ['Keamanan'],
    keywords: ['keamanan', 'pos depan', 'pos 2', 'patroli'],
    xPct: 50,
    yPct: 82,
  },
  {
    id: 'area-parkir',
    nama: 'Area Parkir',
    shortLabel: 'Parkir',
    areaLabel: 'Pelataran Parkir Bawah',
    elevationLabel: 'Akses Jalan Utama',
    deskripsi:
      'Pengaturan alur kendaraan pribadi, motor, dan bus rombongan wisata dari jalan Desa Genilangit.',
    defaultDivisions: ['Parkir'],
    keywords: ['parkir', 'bus', 'kendaraan'],
    xPct: 18,
    yPct: 82,
  },
] as const;

export interface ZoneAssignedStaff {
  petugas: Petugas;
  jabatanNama: string;
  shiftNama: string;
  shiftWindow: string;
  attendanceStatus: AbsensiStatus | 'Belum Absen';
  jamMasuk: string;
  sourceNote: string;
}

export interface ZoneStandbyStaff {
  petugas: Petugas;
  jabatanNama: string;
}

export interface ParkZonePlacementSummary {
  zone: ParkZoneDefinition;
  assignedToday: ZoneAssignedStaff[];
  standbyStaff: ZoneStandbyStaff[];
  hadirCount: number;
}

export function parseExplicitZoneName(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/\[Pos:\s*([^\]]+)\]/i);
  if (!match) return null;
  return match[1].trim();
}

export function resolveParkZoneForRecord(
  jabatanNama: string,
  jadwalKet?: string,
  absensiKet?: string
): ParkZoneDefinition {
  const combinedHint = [parseExplicitZoneName(absensiKet), parseExplicitZoneName(jadwalKet), absensiKet, jadwalKet]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  for (const zone of GENILANGIT_PARK_ZONES) {
    if (combinedHint.includes(zone.nama.toLowerCase())) {
      return zone;
    }
  }
  for (const zone of GENILANGIT_PARK_ZONES) {
    if (zone.keywords.some((kw) => combinedHint.includes(kw))) {
      return zone;
    }
  }
  const byDivision = GENILANGIT_PARK_ZONES.find((z) =>
    z.defaultDivisions.some((div) => div.toLowerCase() === jabatanNama.toLowerCase())
  );
  return byDivision ?? GENILANGIT_PARK_ZONES[3];
}

export function buildParkZonePlacements(
  petugasList: Petugas[],
  jabatanList: Jabatan[],
  shiftList: Shift[],
  jadwalList: Jadwal[],
  absensiList: Absensi[],
  todayIso: string
): ParkZonePlacementSummary[] {
  const jabById = new Map(jabatanList.map((j) => [j.id, j]));
  const shiftById = new Map(shiftList.map((s) => [s.id, s]));
  const petugasById = new Map(petugasList.map((p) => [p.id, p]));
  const absByJadwalId = new Map(absensiList.map((a) => [a.jadwalId, a]));

  const assignedByZoneId = new Map<string, ZoneAssignedStaff[]>();
  const assignedPetugasTodayByZone = new Map<string, Set<number>>();
  for (const zone of GENILANGIT_PARK_ZONES) {
    assignedByZoneId.set(zone.id, []);
    assignedPetugasTodayByZone.set(zone.id, new Set<number>());
  }

  const todayJadwals = jadwalList.filter((j) => j.tanggal === todayIso);
  for (const j of todayJadwals) {
    const pet = petugasById.get(j.petugasId);
    if (!pet || pet.status !== 'Aktif') continue;
    const jabNama = jabById.get(pet.jabatanId)?.nama ?? 'Petugas Wisata';
    const shf = shiftById.get(j.shiftId);
    const abs = absByJadwalId.get(j.id);
    const zone = resolveParkZoneForRecord(jabNama, j.ket, abs?.ket);

    const list = assignedByZoneId.get(zone.id);
    const seen = assignedPetugasTodayByZone.get(zone.id);
    if (list && seen && !seen.has(pet.id)) {
      seen.add(pet.id);
      list.push({
        petugas: pet,
        jabatanNama: jabNama,
        shiftNama: shf?.nama ?? 'Shift',
        shiftWindow: shf ? `${shf.mulai} - ${shf.selesai}` : '-',
        attendanceStatus: abs?.status ?? 'Belum Absen',
        jamMasuk: abs?.masuk ?? '',
        sourceNote: abs?.ket || j.ket || '',
      });
    }
  }

  return GENILANGIT_PARK_ZONES.map((zone) => {
    const assignedToday = assignedByZoneId.get(zone.id) ?? [];
    const seen = assignedPetugasTodayByZone.get(zone.id) ?? new Set<number>();
    const standbyStaff: ZoneStandbyStaff[] = [];

    for (const pet of petugasList) {
      if (pet.status !== 'Aktif' || seen.has(pet.id)) continue;
      const jabNama = jabById.get(pet.jabatanId)?.nama ?? 'Petugas Wisata';
      if (zone.defaultDivisions.some((div) => div.toLowerCase() === jabNama.toLowerCase())) {
        standbyStaff.push({ petugas: pet, jabatanNama: jabNama });
      }
    }

    const hadirCount = assignedToday.filter((a) => a.attendanceStatus === 'Hadir').length;
    return {
      zone,
      assignedToday,
      standbyStaff,
      hadirCount,
    };
  });
}
