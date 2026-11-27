import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCsvContent,
  computeShiftDurationLabel,
  evaluateAttendancePunctuality,
  getAvailableSchedulesForAttendance,
  getInitials,
  getUnverifiedSchedules,
  hasAttendanceForSchedule,
  hasScheduleConflict,
  parseImportedAccessJson,
} from '../src/lib/hris-logic.ts';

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
