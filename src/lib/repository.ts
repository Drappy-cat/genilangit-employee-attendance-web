import { createDefaultDatabase } from '@/data/seed';
import { formatTimeShort } from '@/lib/hris-logic';
import { getSupabaseClient } from '@/lib/supabase';
import type {
  Absensi,
  HrisDatabase,
  Jabatan,
  Jadwal,
  Penugasan,
  PenugasanStatus,
  Petugas,
  PetugasStatus,
  Shift,
  StorageMode,
} from '@/types/hris';

const LOCAL_STORAGE_KEY = 'GENILANGIT_HRIS_DATA_V1';

export interface LoadResult {
  data: HrisDatabase;
  mode: StorageMode;
  isEmptyCloud: boolean;
}

function getNextId(items: readonly { id: number }[]): number {
  let max = 0;
  for (const item of items) {
    if (item.id > max) max = item.id;
  }
  return max + 1;
}

function requireSupabase() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Koneksi Supabase tidak tersedia.');
  }
  return supabase;
}

function assertNoError(error: { message: string } | null, context?: string): void {
  if (error) {
    throw new Error(context ? `${context}: ${error.message}` : error.message);
  }
}

export function loadLocalDatabase(): HrisDatabase {
  if (typeof window === 'undefined') {
    return createDefaultDatabase();
  }
  try {
    const saved = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as HrisDatabase;
      if (Array.isArray(parsed.petugas) && Array.isArray(parsed.jabatan)) {
        return parsed;
      }
    }
  } catch {
    // Corrupted or restricted local cache falls back cleanly to default seed
  }
  const initial = createDefaultDatabase();
  saveLocalDatabase(initial);
  return initial;
}

export function saveLocalDatabase(db: HrisDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota or private-mode errors to keep UI interactive
  }
}

export async function loadDatabase(): Promise<LoadResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      data: loadLocalDatabase(),
      mode: 'local',
      isEmptyCloud: false,
    };
  }

  const [jabRes, shfRes, tugRes, petRes, jadRes, absRes, penRes] = await Promise.all([
    supabase.from('jabatan').select('*').order('id'),
    supabase.from('shift').select('*').order('id'),
    supabase.from('tugas').select('*').order('id'),
    supabase.from('petugas').select('*').order('id'),
    supabase.from('jadwal').select('*').order('tanggal_kerja', { ascending: false }).order('id'),
    supabase.from('absensi').select('*').order('id'),
    supabase.from('penugasan').select('*').order('id'),
  ]);

  const firstError =
    jabRes.error ||
    shfRes.error ||
    tugRes.error ||
    petRes.error ||
    jadRes.error ||
    absRes.error ||
    penRes.error;
  assertNoError(firstError, 'Gagal memuat data dari Supabase');

  const jabatan: Jabatan[] = (jabRes.data ?? []).map((r) => ({
    id: r.id,
    nama: r.nama,
    deskripsi: r.deskripsi ?? '',
  }));

  const shift: Shift[] = (shfRes.data ?? []).map((r) => ({
    id: r.id,
    nama: r.nama,
    mulai: formatTimeShort(r.jam_mulai),
    selesai: formatTimeShort(r.jam_selesai),
  }));

  const tugas = (tugRes.data ?? []).map((r) => ({
    id: r.id,
    nama: r.nama,
    deskripsi: r.deskripsi ?? '',
    prioritas: r.prioritas,
  }));

  const petugas: Petugas[] = (petRes.data ?? []).map((r) => ({
    id: r.id,
    nama: r.nama,
    jk: r.jenis_kelamin,
    jabatanId: r.jabatan_id,
    hp: r.no_hp ?? '-',
    tgl: r.tanggal_bergabung,
    alamat: r.alamat ?? '-',
    status: r.status,
  }));

  const jadwal: Jadwal[] = (jadRes.data ?? []).map((r) => ({
    id: r.id,
    petugasId: r.petugas_id,
    shiftId: r.shift_id,
    tanggal: r.tanggal_kerja,
    ket: r.keterangan ?? '',
  }));

  const absensi: Absensi[] = (absRes.data ?? []).map((r) => ({
    id: r.id,
    jadwalId: r.jadwal_id,
    masuk: formatTimeShort(r.jam_masuk),
    keluar: formatTimeShort(r.jam_keluar),
    status: r.status,
    ket: r.keterangan ?? '',
  }));

  const penugasan: Penugasan[] = (penRes.data ?? []).map((r) => ({
    id: r.id,
    petugasId: r.petugas_id,
    tugasId: r.tugas_id,
    tanggal: r.tanggal,
    status: r.status,
    ket: r.catatan ?? '',
  }));

  const isEmptyCloud =
    jabatan.length === 0 && shift.length === 0 && petugas.length === 0;

  return {
    data: { jabatan, shift, petugas, tugas, jadwal, absensi, penugasan },
    mode: 'supabase',
    isEmptyCloud,
  };
}

export async function insertPetugas(
  mode: StorageMode,
  currentDb: HrisDatabase,
  input: Omit<Petugas, 'id'>
): Promise<Petugas> {
  if (mode !== 'supabase') {
    return { id: getNextId(currentDb.petugas), ...input };
  }
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('petugas')
    .insert({
      nama: input.nama,
      jenis_kelamin: input.jk,
      jabatan_id: input.jabatanId,
      no_hp: input.hp,
      tanggal_bergabung: input.tgl,
      alamat: input.alamat,
      status: input.status,
    })
    .select()
    .single();
  assertNoError(error);
  return {
    id: data.id,
    nama: data.nama,
    jk: data.jenis_kelamin,
    jabatanId: data.jabatan_id,
    hp: data.no_hp ?? '-',
    tgl: data.tanggal_bergabung,
    alamat: data.alamat ?? '-',
    status: data.status,
  };
}

export async function updatePetugasStatusInStore(
  mode: StorageMode,
  petugasId: number,
  nextStatus: PetugasStatus
): Promise<void> {
  if (mode !== 'supabase') return;
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('petugas')
    .update({ status: nextStatus })
    .eq('id', petugasId);
  assertNoError(error);
}

export async function insertJabatan(
  mode: StorageMode,
  currentDb: HrisDatabase,
  input: Omit<Jabatan, 'id'>
): Promise<Jabatan> {
  if (mode !== 'supabase') {
    return { id: getNextId(currentDb.jabatan), ...input };
  }
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('jabatan')
    .insert({ nama: input.nama, deskripsi: input.deskripsi })
    .select()
    .single();
  assertNoError(error);
  return { id: data.id, nama: data.nama, deskripsi: data.deskripsi ?? '' };
}

export async function insertShift(
  mode: StorageMode,
  currentDb: HrisDatabase,
  input: Omit<Shift, 'id'>
): Promise<Shift> {
  if (mode !== 'supabase') {
    return { id: getNextId(currentDb.shift), ...input };
  }
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('shift')
    .insert({
      nama: input.nama,
      jam_mulai: input.mulai,
      jam_selesai: input.selesai,
    })
    .select()
    .single();
  assertNoError(error);
  return {
    id: data.id,
    nama: data.nama,
    mulai: formatTimeShort(data.jam_mulai),
    selesai: formatTimeShort(data.jam_selesai),
  };
}

export async function insertJadwal(
  mode: StorageMode,
  currentDb: HrisDatabase,
  input: Omit<Jadwal, 'id'>
): Promise<Jadwal> {
  if (mode !== 'supabase') {
    return { id: getNextId(currentDb.jadwal), ...input };
  }
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('jadwal')
    .insert({
      petugas_id: input.petugasId,
      shift_id: input.shiftId,
      tanggal_kerja: input.tanggal,
      keterangan: input.ket,
    })
    .select()
    .single();
  assertNoError(error);
  return {
    id: data.id,
    petugasId: data.petugas_id,
    shiftId: data.shift_id,
    tanggal: data.tanggal_kerja,
    ket: data.keterangan ?? '',
  };
}

export async function removeJadwalInStore(mode: StorageMode, jadwalId: number): Promise<void> {
  if (mode !== 'supabase') return;
  const supabase = requireSupabase();
  const { error } = await supabase.from('jadwal').delete().eq('id', jadwalId);
  assertNoError(error);
}

export async function insertAbsensi(
  mode: StorageMode,
  currentDb: HrisDatabase,
  input: Omit<Absensi, 'id'>
): Promise<Absensi> {
  if (mode !== 'supabase') {
    return { id: getNextId(currentDb.absensi), ...input };
  }
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('absensi')
    .insert({
      jadwal_id: input.jadwalId,
      jam_masuk: input.status === 'Hadir' && input.masuk ? input.masuk : null,
      jam_keluar: input.status === 'Hadir' && input.keluar ? input.keluar : null,
      status: input.status,
      keterangan: input.ket,
    })
    .select()
    .single();
  assertNoError(error);
  return {
    id: data.id,
    jadwalId: data.jadwal_id,
    masuk: formatTimeShort(data.jam_masuk),
    keluar: formatTimeShort(data.jam_keluar),
    status: data.status,
    ket: data.keterangan ?? '',
  };
}

export async function updateAbsensiCheckoutInStore(
  mode: StorageMode,
  absensiId: number,
  jamKeluar: string
): Promise<void> {
  if (mode !== 'supabase') return;
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('absensi')
    .update({ jam_keluar: jamKeluar || null })
    .eq('id', absensiId);
  assertNoError(error);
}

/**
 * Updates an existing attendance record (status, check-in/out times, and note) in Supabase.
 */
export async function updateAbsensiInStore(
  mode: StorageMode,
  absensiId: number,
  patch: Pick<Absensi, 'status' | 'masuk' | 'keluar' | 'ket'>
): Promise<void> {
  if (mode !== 'supabase') return;
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('absensi')
    .update({
      status: patch.status,
      jam_masuk: patch.status === 'Hadir' && patch.masuk ? patch.masuk : null,
      jam_keluar: patch.status === 'Hadir' && patch.keluar ? patch.keluar : null,
      keterangan: patch.ket,
    })
    .eq('id', absensiId);
  assertNoError(error);
}

export async function insertPenugasan(
  mode: StorageMode,
  currentDb: HrisDatabase,
  input: Omit<Penugasan, 'id'>
): Promise<Penugasan> {
  if (mode !== 'supabase') {
    return { id: getNextId(currentDb.penugasan), ...input };
  }
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('penugasan')
    .insert({
      petugas_id: input.petugasId,
      tugas_id: input.tugasId,
      tanggal: input.tanggal,
      status: input.status,
      catatan: input.ket,
    })
    .select()
    .single();
  assertNoError(error);
  return {
    id: data.id,
    petugasId: data.petugas_id,
    tugasId: data.tugas_id,
    tanggal: data.tanggal,
    status: data.status,
    ket: data.catatan ?? '',
  };
}

export async function updatePenugasanStatusInStore(
  mode: StorageMode,
  penugasanId: number,
  nextStatus: PenugasanStatus
): Promise<void> {
  if (mode !== 'supabase') return;
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('penugasan')
    .update({ status: nextStatus })
    .eq('id', penugasanId);
  assertNoError(error);
}

export async function replaceFullDatasetInStore(
  mode: StorageMode,
  dataset: HrisDatabase
): Promise<void> {
  if (mode === 'local') {
    saveLocalDatabase(dataset);
    return;
  }

  const supabase = requireSupabase();

  // Clear child tables before parent tables to satisfy foreign key constraints
  for (const tbl of ['absensi', 'penugasan', 'jadwal', 'petugas', 'tugas', 'shift', 'jabatan']) {
    const { error } = await supabase.from(tbl).delete().neq('id', -1);
    assertNoError(error, `Gagal membersihkan tabel ${tbl}`);
  }

  const tablePayloads: [string, Record<string, unknown>[]][] = [
    ['jabatan', dataset.jabatan as unknown as Record<string, unknown>[]],
    [
      'shift',
      dataset.shift.map((s) => ({
        id: s.id,
        nama: s.nama,
        jam_mulai: s.mulai,
        jam_selesai: s.selesai,
      })),
    ],
    ['tugas', dataset.tugas as unknown as Record<string, unknown>[]],
    [
      'petugas',
      dataset.petugas.map((p) => ({
        id: p.id,
        nama: p.nama,
        jenis_kelamin: p.jk,
        jabatan_id: p.jabatanId,
        no_hp: p.hp,
        tanggal_bergabung: p.tgl,
        alamat: p.alamat,
        status: p.status,
      })),
    ],
    [
      'jadwal',
      dataset.jadwal.map((j) => ({
        id: j.id,
        petugas_id: j.petugasId,
        shift_id: j.shiftId,
        tanggal_kerja: j.tanggal,
        keterangan: j.ket,
      })),
    ],
    [
      'absensi',
      dataset.absensi.map((a) => ({
        id: a.id,
        jadwal_id: a.jadwalId,
        jam_masuk: a.status === 'Hadir' && a.masuk ? a.masuk : null,
        jam_keluar: a.status === 'Hadir' && a.keluar ? a.keluar : null,
        status: a.status,
        keterangan: a.ket,
      })),
    ],
    [
      'penugasan',
      dataset.penugasan.map((p) => ({
        id: p.id,
        petugas_id: p.petugasId,
        tugas_id: p.tugasId,
        tanggal: p.tanggal,
        status: p.status,
        catatan: p.ket,
      })),
    ],
  ];

  for (const [tableName, rows] of tablePayloads) {
    if (rows.length > 0) {
      const { error } = await supabase.from(tableName).upsert(rows);
      assertNoError(error);
    }
  }

  // Advance identity sequences so subsequent inserts do not collide with imported IDs
  await supabase.rpc('sync_hris_sequences');
}
