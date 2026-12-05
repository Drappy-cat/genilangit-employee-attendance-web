import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCsvContent,
  buildParkZonePlacements,
  buildUpdatedAbsensiRecord,
  buildWeekDateRange,
  computeShiftDurationLabel,
  evaluateAttendancePunctuality,
  executeCopyScheduleBatch,
  extractPhonePin4,
  formatCurrentTimeWib,
  formatPosKeterangan,
  getAvailableSchedulesForAttendance,
  getInitials,
  getUnverifiedSchedules,
  hasAttendanceForSchedule,
  hasScheduleConflict,
  isDateInRange,
  parseExplicitZoneName,
  parseImportedAccessJson,
  planCopySchedules,
  resolveEffectiveSubmitTime,
  resolveEmployeeAttendanceState,
  shouldInvalidateEmployeeSession,
  stepGalleryIndex,
  validateScenicGalleryEntries,
  verifyAdminCredentials,
  verifyEmployeeCredentials,
} from '../src/lib/hris-logic.ts';
import { GENILANGIT_SCENIC_PHOTOS } from '../src/lib/genilangit-photos.ts';

test('getInitials and computeShiftDurationLabel format accurately', () => {
  assert.equal(getInitials('Budi Santoso'), 'BS');
  assert.equal(getInitials('Siti'), 'SI');
  assert.equal(computeShiftDurationLabel('07:00', '14:00'), '7 jam');
  assert.equal(computeShiftDurationLabel('08:00', '15:30'), '7j 30m');
  assert.equal(computeShiftDurationLabel('14:00', '07:00'), '-');
});

test('hasScheduleConflict enforces composite unique (petugasId + tanggal + shiftId)', () => {
  const jadwals = [
    { id: 1, petugasId: 1, shiftId: 1, tanggal: '2026-11-27', ket: 'Pagi' },
  ];
  assert.equal(hasScheduleConflict(jadwals, 1, '2026-11-27', 1), true);
  assert.equal(hasScheduleConflict(jadwals, 1, '2026-11-27', 2), false);
  assert.equal(hasScheduleConflict(jadwals, 2, '2026-11-27', 1), false);
});

test('hasAttendanceForSchedule enforces One-to-One attendance', () => {
  const absensi = [{ id: 1, jadwalId: 5, masuk: '07:00', keluar: '14:00', status: 'Hadir', ket: '' }];
  assert.equal(hasAttendanceForSchedule(absensi, 5), true);
  assert.equal(hasAttendanceForSchedule(absensi, 6), false);
});

test('evaluateAttendancePunctuality distinguishes Tepat Waktu and Terlambat', () => {
  const shift = { id: 1, nama: 'Shift Pagi', mulai: '07:00', selesai: '14:00' };
  assert.equal(
    evaluateAttendancePunctuality(
      { id: 1, jadwalId: 1, masuk: '06:55:00', keluar: '14:00', status: 'Hadir', ket: '' },
      shift
    ),
    'Tepat Waktu'
  );
  assert.equal(
    evaluateAttendancePunctuality(
      { id: 2, jadwalId: 2, masuk: '07:15', keluar: '14:00', status: 'Hadir', ket: '' },
      shift
    ),
    'Terlambat'
  );
  assert.equal(
    evaluateAttendancePunctuality(
      { id: 3, jadwalId: 3, masuk: '', keluar: '', status: 'Izin', ket: 'Urusan keluarga' },
      shift
    ),
    '-'
  );
});

test('getUnverifiedSchedules and getAvailableSchedulesForAttendance filter accurately', () => {
  const jadwals = [
    { id: 1, petugasId: 1, shiftId: 1, tanggal: '2026-11-24', ket: '' },
    { id: 2, petugasId: 2, shiftId: 1, tanggal: '2026-11-25', ket: '' },
    { id: 3, petugasId: 3, shiftId: 1, tanggal: '2026-11-27', ket: '' },
  ];
  const absensi = [{ id: 1, jadwalId: 2, masuk: '07:00', keluar: '14:00', status: 'Hadir', ket: '' }];

  const unverified = getUnverifiedSchedules(jadwals, absensi, '2026-11-27');
  assert.deepEqual(
    unverified.map((j) => j.id),
    [1]
  );

  const available = getAvailableSchedulesForAttendance(jadwals, absensi);
  assert.deepEqual(
    available.map((j) => j.id),
    [1, 3]
  );
});

test('buildCsvContent neutralizes formula injection prefixes', () => {
  const db = {
    jabatan: [{ id: 1, nama: 'Pemandu', deskripsi: '' }],
    shift: [],
    tugas: [],
    petugas: [
      {
        id: 1,
        nama: '=CMD|calc',
        jk: 'Laki-laki',
        jabatanId: 1,
        hp: '+62812',
        tgl: '2026-01-01',
        alamat: 'Magetan',
        status: 'Aktif',
      },
    ],
    jadwal: [],
    absensi: [],
    penugasan: [],
  };
  const { content } = buildCsvContent(db, 'petugas');
  assert.ok(content.includes('"\'=CMD|calc"'));
  assert.ok(content.includes('"\'+62812"'));
});

test('parseImportedAccessJson parses raw OLEDB table dump format from Access', () => {
  const rawAccessDump = JSON.stringify({
    tbl_Jabatan: [{ ID_Jabatan: 1, Nama_Jabatan: 'Pemandu', Deskripsi_Jabatan: 'Info' }],
    tbl_Shift: [{ ID_Shift: 1, Nama_Shift: 'Pagi', Jam_Mulai: '1899-12-30 07:00:00', Jam_Selesai: '1899-12-30 14:00:00' }],
    tbl_Tugas: [{ ID_Tugas: 1, Nama_Tugas: 'Briefing', Deskripsi_Tugas: 'Rapat', Prioritas: 'Tinggi' }],
    tbl_Petugas: [
      {
        ID_Petugas: 1,
        Nama_Petugas: 'Budi',
        Jenis_Kelamin: 'Laki-laki',
        ID_Jabatan: 1,
        No_HP: '0812',
        Tanggal_Bergabung: '2023-03-01 00:00:00',
        Alamat: 'Magetan',
        Status_Petugas: 'Aktif',
      },
    ],
    tbl_Jadwal: [
      { ID_Jadwal: 1, ID_Petugas: 1, ID_Shift: 1, Tanggal_Kerja: '2026-11-10 00:00:00', Keterangan: 'Rutin' },
    ],
    tbl_Absensi: [
      {
        ID_Absensi: 1,
        ID_Jadwal: 1,
        Jam_Masuk: '1899-12-30 07:00:00',
        Jam_Keluar: '1899-12-30 14:05:00',
        Status_Absensi: 'Hadir',
        Keterangan: '',
      },
    ],
    tbl_Penugasan: [
      {
        ID_Penugasan: 1,
        ID_Petugas: 1,
        ID_Tugas: 1,
        Tanggal_Penugasan: '2026-11-10 00:00:00',
        Status_Pengerjaan: 'Selesai',
        Keterangan: 'Ok',
      },
    ],
  });

  const normalized = parseImportedAccessJson(rawAccessDump);
  assert.equal(normalized.jabatan[0].nama, 'Pemandu');
  assert.equal(normalized.shift[0].mulai, '07:00');
  assert.equal(normalized.petugas[0].tgl, '2023-03-01');
  assert.equal(normalized.absensi[0].keluar, '14:05');
  assert.equal(normalized.penugasan[0].status, 'Selesai');
});

test('extractPhonePin4 and verifyEmployeeCredentials handle active, empty-phone, and invalid staff', () => {
  const staff = [
    { id: 1, nama: 'Budi Santoso', jk: 'Laki-laki', jabatanId: 1, hp: '0812-3456-7890', tgl: '2023-03-01', alamat: 'Magetan', status: 'Aktif' },
    { id: 2, nama: 'Siti Rahayu', jk: 'Perempuan', jabatanId: 1, hp: '-', tgl: '2023-04-15', alamat: 'Magetan', status: 'Aktif' },
    { id: 3, nama: 'Nonaktif', jk: 'Laki-laki', jabatanId: 1, hp: '0812-0000-9999', tgl: '2023-01-01', alamat: 'Magetan', status: 'Tidak Aktif' },
  ];

  assert.equal(extractPhonePin4('0812-3456-7890'), '7890');
  assert.equal(extractPhonePin4('-'), null);
  assert.equal(extractPhonePin4('123'), null);
  assert.equal(verifyEmployeeCredentials(staff, 1, '7890').ok, true);
  assert.equal(verifyEmployeeCredentials(staff, 1, '0000').ok, false);
  assert.equal(verifyEmployeeCredentials(staff, 2, '').ok, true);
  assert.equal(verifyEmployeeCredentials(staff, 3, '9999').ok, false);
  assert.equal(verifyEmployeeCredentials(staff, 999, '7890').ok, false);
});

test('resolveEmployeeAttendanceState prioritizes open checkout and restricts second walk-in', () => {
  const today = '2026-11-27';
  const jadwalList = [
    { id: 1, petugasId: 1, shiftId: 1, tanggal: today, ket: 'Pagi' },
    { id: 2, petugasId: 1, shiftId: 2, tanggal: today, ket: 'Siang lembur admin' },
  ];

  const openCheckoutState = resolveEmployeeAttendanceState(
    jadwalList,
    [{ id: 10, jadwalId: 1, masuk: '07:00', keluar: '', status: 'Hadir', ket: '' }],
    1,
    today
  );
  assert.equal(openCheckoutState.mode, 'checkout-required');
  assert.equal(openCheckoutState.activeAbsensi.id, 10);
  assert.equal(openCheckoutState.activeJadwal.id, 1);

  const scheduledSecondState = resolveEmployeeAttendanceState(
    jadwalList,
    [{ id: 10, jadwalId: 1, masuk: '07:00', keluar: '14:00', status: 'Hadir', ket: '' }],
    1,
    today
  );
  assert.equal(scheduledSecondState.mode, 'scheduled');
  assert.deepEqual(
    scheduledSecondState.availableTodayJadwals.map((j) => j.id),
    [2]
  );

  const walkInOnlyOne = resolveEmployeeAttendanceState(
    [{ id: 1, petugasId: 1, shiftId: 1, tanggal: today, ket: '' }],
    [{ id: 10, jadwalId: 1, masuk: '07:00', keluar: '14:00', status: 'Hadir', ket: '' }],
    1,
    today
  );
  assert.equal(walkInOnlyOne.mode, 'completed-today');
  assert.equal(walkInOnlyOne.todayAbsensis.length, 1);

  const unscheduledFirstTime = resolveEmployeeAttendanceState([], [], 1, today);
  assert.equal(unscheduledFirstTime.mode, 'walk-in');

  const emptyDateGuard = resolveEmployeeAttendanceState([], [], 1, '');
  assert.equal(emptyDateGuard.mode, 'walk-in');
});

test('planCopySchedules copies non-conflicting rows and avoids duplicate targets', () => {
  const existing = [
    { id: 1, petugasId: 1, shiftId: 1, tanggal: '2026-11-26', ket: 'Pagi' },
    { id: 2, petugasId: 2, shiftId: 3, tanggal: '2026-11-26', ket: 'Full' },
    { id: 3, petugasId: 1, shiftId: 1, tanggal: '2026-11-27', ket: 'Sudah ada' },
  ];
  const plan = planCopySchedules(existing, '2026-11-26', '2026-11-27');
  assert.equal(plan.sourceEmpty, false);
  assert.equal(plan.skippedConflicts, 1);
  assert.equal(plan.toCreate.length, 1);
  assert.equal(plan.toCreate[0].petugasId, 2);
  assert.equal(plan.toCreate[0].tanggal, '2026-11-27');

  const emptyPlan = planCopySchedules(existing, '2026-11-20', '2026-11-27');
  assert.equal(emptyPlan.sourceEmpty, true);
  assert.equal(emptyPlan.toCreate.length, 0);
});

test('formatPosKeterangan, isDateInRange, and formatCurrentTimeWib work as expected', () => {
  assert.equal(formatPosKeterangan('Loket Utama', 'Shift lancar'), '[Pos: Loket Utama] Shift lancar');
  assert.equal(formatPosKeterangan('Loket Utama', ''), '[Pos: Loket Utama]');
  assert.equal(formatPosKeterangan('', 'Catatan'), 'Catatan');
  assert.equal(formatPosKeterangan('Loket Utama', '[Pos: Loket Utama] Shift lancar'), '[Pos: Loket Utama] Shift lancar');
  assert.equal(isDateInRange('2026-11-27', '2026-11-01', '2026-11-30'), true);
  assert.equal(isDateInRange('2026-10-31', '2026-11-01', '2026-11-30'), false);
  assert.equal(isDateInRange('2026-11-27', '', ''), true);
  assert.match(formatCurrentTimeWib(new Date('2026-11-27T10:05:00Z')), /^\d{2}:\d{2}$/);
  assert.equal(formatCurrentTimeWib(new Date('2026-11-27T10:05:00Z')), '17:05');
});

test('shouldInvalidateEmployeeSession preserves session on DB error and clears missing/inactive staff', () => {
  const active = [
    { id: 1, nama: 'Budi', jk: 'Laki-laki', jabatanId: 1, hp: '0812-0000-1111', tgl: '2023-01-01', alamat: '-', status: 'Aktif' },
    { id: 2, nama: 'Lama', jk: 'Laki-laki', jabatanId: 1, hp: '-', tgl: '2023-01-01', alamat: '-', status: 'Tidak Aktif' },
  ];

  // Must NOT wipe session when DB load fails (db.petugas is empty due to network error)
  assert.equal(shouldInvalidateEmployeeSession({ role: 'karyawan', petugasId: 1 }, [], true, 'Gagal memuat Supabase'), false);
  assert.equal(shouldInvalidateEmployeeSession({ role: 'karyawan', petugasId: 1 }, active, false, null), false);
  assert.equal(shouldInvalidateEmployeeSession({ role: 'karyawan', petugasId: 1 }, active, true, null), false);
  assert.equal(shouldInvalidateEmployeeSession({ role: 'karyawan', petugasId: 2 }, active, true, null), true);
  assert.equal(shouldInvalidateEmployeeSession({ role: 'karyawan', petugasId: 99 }, active, true, null), true);
  assert.equal(shouldInvalidateEmployeeSession({ role: 'admin' }, [], true, null), false);
});

test('resolveEffectiveSubmitTime uses live time unless user manually edited input', () => {
  assert.equal(resolveEffectiveSubmitTime('07:05', false, '14:15'), '14:15');
  assert.equal(resolveEffectiveSubmitTime('', false, '14:15'), '14:15');
  assert.equal(resolveEffectiveSubmitTime('14:00', true, '14:15'), '14:00');
  assert.equal(resolveEffectiveSubmitTime('', true, '14:15'), '14:15');
});

test('executeCopyScheduleBatch returns partial created rows if a subsequent persist throws', async () => {
  const drafts = [
    { petugasId: 1, shiftId: 1, tanggal: '2026-11-28', ket: 'Pagi' },
    { petugasId: 2, shiftId: 2, tanggal: '2026-11-28', ket: 'Siang' },
  ];
  let count = 0;
  const result = await executeCopyScheduleBatch(drafts, async (draft) => {
    count++;
    if (count === 2) {
      throw new Error('Network error on row 2');
    }
    return { id: 100 + count, ...draft };
  });

  assert.equal(result.created.length, 1);
  assert.equal(result.created[0].id, 101);
  assert.ok(result.error instanceof Error);
});

test('buildWeekDateRange generates 7 consecutive ISO dates cleanly', () => {
  assert.deepEqual(buildWeekDateRange('2026-11-28', 7), [
    '2026-11-28',
    '2026-11-29',
    '2026-11-30',
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
  ]);
  assert.deepEqual(buildWeekDateRange(''), []);
});

test('stepGalleryIndex wraps forward and backward across gallery bounds', () => {
  assert.equal(stepGalleryIndex(0, 6, 1), 1);
  assert.equal(stepGalleryIndex(5, 6, 1), 0);
  assert.equal(stepGalleryIndex(0, 6, -1), 5);
  assert.equal(stepGalleryIndex(2, 6, -1), 1);
  assert.equal(stepGalleryIndex(0, 0, 1), 0);
});

test('GENILANGIT_SCENIC_PHOTOS meets 2024+ recency and landscape orientation requirements', () => {
  assert.ok(GENILANGIT_SCENIC_PHOTOS.length >= 4);
  assert.equal(validateScenicGalleryEntries(GENILANGIT_SCENIC_PHOTOS, 2024), true);
  assert.equal(
    validateScenicGalleryEntries([{ year: 2023, width: 1200, height: 800 }], 2024),
    false
  );
  assert.equal(
    validateScenicGalleryEntries([{ year: 2025, width: 800, height: 1200 }], 2024),
    false
  );
});

test('verifyAdminCredentials validates default simulation admin username and password', () => {
  assert.equal(verifyAdminCredentials('admin', 'admin123').ok, true);
  assert.equal(verifyAdminCredentials(' ADMIN ', ' admin123 ').ok, true);
  assert.equal(verifyAdminCredentials('', 'admin123').ok, false);
  assert.equal(verifyAdminCredentials('admin', '').ok, false);
  assert.equal(verifyAdminCredentials('karyawan', 'admin123').ok, false);
  assert.equal(verifyAdminCredentials('admin', 'GENILANGIT2026').ok, false);
});

test('parseExplicitZoneName and buildParkZonePlacements map today assignments and divisions', () => {
  assert.equal(parseExplicitZoneName('[Pos: Loket Utama] Shift lancar'), 'Loket Utama');
  assert.equal(parseExplicitZoneName('Jadwal pemandu pagi'), null);

  const jabs = [
    { id: 1, nama: 'Pemandu Wisata', deskripsi: '' },
    { id: 2, nama: 'Kasir & Tiket', deskripsi: '' },
  ];
  const shifts = [{ id: 1, nama: 'Shift Pagi', mulai: '07:00', selesai: '14:00' }];
  const staff = [
    { id: 1, nama: 'Budi', jk: 'Laki-laki', jabatanId: 1, hp: '0812-7890', tgl: '2024-01-01', alamat: 'Poncol', status: 'Aktif' },
    { id: 2, nama: 'Dewi', jk: 'Perempuan', jabatanId: 2, hp: '0813-7891', tgl: '2024-01-01', alamat: 'Magetan', status: 'Aktif' },
  ];
  const jadwals = [
    { id: 10, petugasId: 1, shiftId: 1, tanggal: '2026-12-01', ket: 'Pembersihan gardu pandang' },
  ];
  const absensi = [
    { id: 20, jadwalId: 10, masuk: '06:55', keluar: '', status: 'Hadir', ket: '[Pos: Gardu Pandang]' },
  ];

  const summaries = buildParkZonePlacements(staff, jabs, shifts, jadwals, absensi, '2026-12-01');
  const gardu = summaries.find((s) => s.zone.id === 'gardu-pandang');
  const loket = summaries.find((s) => s.zone.id === 'loket-utama');

  assert.equal(gardu.assignedToday.length, 1);
  assert.equal(gardu.assignedToday[0].petugas.nama, 'Budi');
  assert.equal(gardu.hadirCount, 1);
  assert.equal(loket.standbyStaff.length, 1);
  assert.equal(loket.standbyStaff[0].petugas.nama, 'Dewi');
});

test('buildUpdatedAbsensiRecord validates Hadir clock-in and clears times for Izin/Sakit', () => {
  const original = {
    id: 5,
    jadwalId: 12,
    masuk: '07:20:00',
    keluar: '14:05:00',
    status: 'Hadir',
    ket: '[Pos: Loket Utama]',
  };

  const updatedHadir = buildUpdatedAbsensiRecord(original, {
    status: 'Hadir',
    masuk: '06:58',
    keluar: '14:15',
    ket: '  Koreksi jam oleh Admin  ',
  });
  assert.deepEqual(updatedHadir, {
    id: 5,
    jadwalId: 12,
    masuk: '06:58',
    keluar: '14:15',
    status: 'Hadir',
    ket: 'Koreksi jam oleh Admin',
  });

  const switchedToIzin = buildUpdatedAbsensiRecord(original, {
    status: 'Izin',
    masuk: '07:20',
    keluar: '14:05',
    ket: 'Izin urusan keluarga',
  });
  assert.deepEqual(switchedToIzin, {
    id: 5,
    jadwalId: 12,
    masuk: '',
    keluar: '',
    status: 'Izin',
    ket: 'Izin urusan keluarga',
  });

  assert.throws(
    () =>
      buildUpdatedAbsensiRecord(original, {
        status: 'Hadir',
        masuk: '   ',
        keluar: '',
        ket: '',
      }),
    /Jam masuk wajib diisi/i
  );
});
