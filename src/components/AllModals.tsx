'use client';

import React, { useState } from 'react';
import { useHris } from '@/context/HrisContext';
import { getAvailableSchedulesForAttendance } from '@/lib/hris-logic';
import { Modal } from '@/components/Modal';
import { DownloadIcon, WarningIcon } from '@/components/Icons';
import type { AbsensiStatus, Gender } from '@/types/hris';

export function AllModals() {
  const { activeModal, preselectedJadwalId, closeModal } = useHris();

  return (
    <>
      {activeModal === 'petugas' && <PetugasModal onClose={closeModal} />}
      {activeModal === 'jabatan' && <JabatanModal onClose={closeModal} />}
      {activeModal === 'shift' && <ShiftModal onClose={closeModal} />}
      {activeModal === 'jadwal' && <JadwalModal onClose={closeModal} />}
      {activeModal === 'absensi' && (
        <AbsensiModal key={preselectedJadwalId ?? 'new'} onClose={closeModal} />
      )}
      {activeModal === 'penugasan' && <PenugasanModal onClose={closeModal} />}
      {activeModal === 'access-sync' && <AccessSyncModal onClose={closeModal} />}
    </>
  );
}

function FormErrorAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="bg-rose-50 border border-rose-300 text-rose-900 px-3 py-2.5 rounded-lg text-xs font-semibold flex items-start gap-2"
    >
      <WarningIcon className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  );
}

function PetugasModal({ onClose }: { onClose: () => void }) {
  const { db, todayIso, addPetugas } = useHris();
  const [nama, setNama] = useState('');
  const [jk, setJk] = useState<Gender>('Laki-laki');
  const [jabatanId, setJabatanId] = useState<number>(db.jabatan[0]?.id ?? 1);
  const [hp, setHp] = useState('');
  const [tgl, setTgl] = useState(todayIso);
  const [alamat, setAlamat] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim()) {
      setFormError('Nama lengkap petugas wajib diisi.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await addPetugas({
        nama: nama.trim(),
        jk,
        jabatanId,
        hp: hp.trim() || '-',
        tgl,
        alamat: alamat.trim() || '-',
        status: 'Aktif',
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan petugas.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title="Tambah Petugas Wisata Baru" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-petugas-nama" className="block font-bold text-slate-800 mb-1">
            Nama Lengkap Petugas *
          </label>
          <input
            id="m-petugas-nama"
            type="text"
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Masukkan nama lengkap"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white focus:border-forest-700"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-petugas-jk" className="block font-bold text-slate-800 mb-1">
              Jenis Kelamin *
            </label>
            <select
              id="m-petugas-jk"
              required
              value={jk}
              onChange={(e) => setJk(e.target.value as Gender)}
              className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
            >
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>
          <div>
            <label htmlFor="m-petugas-jabatan" className="block font-bold text-slate-800 mb-1">
              Jabatan *
            </label>
            <select
              id="m-petugas-jabatan"
              required
              value={jabatanId}
              onChange={(e) => setJabatanId(Number(e.target.value))}
              className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
            >
              {db.jabatan.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-petugas-hp" className="block font-bold text-slate-800 mb-1">
              Nomor HP
            </label>
            <input
              id="m-petugas-hp"
              type="text"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              placeholder="08xx-xxxx-xxxx"
              className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
            />
          </div>
          <div>
            <label htmlFor="m-petugas-tgl" className="block font-bold text-slate-800 mb-1">
              Tanggal Bergabung *
            </label>
            <input
              id="m-petugas-tgl"
              type="date"
              required
              value={tgl}
              onChange={(e) => setTgl(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="m-petugas-alamat" className="block font-bold text-slate-800 mb-1">
            Alamat Domisili (Magetan)
          </label>
          <textarea
            id="m-petugas-alamat"
            rows={2}
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            placeholder="Nama desa atau kelurahan"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] rounded-lg bg-slate-100 text-slate-800 font-bold hover:bg-slate-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 min-h-[44px] rounded-lg bg-forest-700 text-white font-bold hover:bg-forest-800"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Petugas'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function JabatanModal({ onClose }: { onClose: () => void }) {
  const { addJabatan } = useHris();
  const [nama, setNama] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim()) {
      setFormError('Nama jabatan wajib diisi.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await addJabatan({ nama: nama.trim(), deskripsi: deskripsi.trim() });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambah jabatan.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title="Tambah Master Jabatan Baru" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-jabatan-nama" className="block font-bold text-slate-800 mb-1">
            Nama Jabatan / Divisi *
          </label>
          <input
            id="m-jabatan-nama"
            type="text"
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Contoh: Operator Wahana"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>
        <div>
          <label htmlFor="m-jabatan-desk" className="block font-bold text-slate-800 mb-1">
            Deskripsi Tugas Pokok
          </label>
          <textarea
            id="m-jabatan-desk"
            rows={3}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Jelaskan tanggung jawab divisi ini"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>
        <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] rounded-lg bg-slate-100 text-slate-800 font-bold hover:bg-slate-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 min-h-[44px] rounded-lg bg-forest-700 text-white font-bold hover:bg-forest-800"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Jabatan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ShiftModal({ onClose }: { onClose: () => void }) {
  const { addShift } = useHris();
  const [nama, setNama] = useState('');
  const [mulai, setMulai] = useState('08:00');
  const [selesai, setSelesai] = useState('16:00');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim()) {
      setFormError('Nama shift wajib diisi.');
      return;
    }
    if (selesai <= mulai) {
      setFormError('Jam selesai harus lebih akhir daripada jam mulai.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await addShift({ nama: nama.trim(), mulai, selesai });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambah shift.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title="Tambah Shift Kerja Operasional" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-shift-nama" className="block font-bold text-slate-800 mb-1">
            Nama Shift *
          </label>
          <input
            id="m-shift-nama"
            type="text"
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Contoh: Shift Akhir Pekan"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-shift-mulai" className="block font-bold text-slate-800 mb-1">
              Jam Mulai *
            </label>
            <input
              id="m-shift-mulai"
              type="time"
              required
              value={mulai}
              onChange={(e) => setMulai(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
            />
          </div>
          <div>
            <label htmlFor="m-shift-selesai" className="block font-bold text-slate-800 mb-1">
              Jam Selesai *
            </label>
            <input
              id="m-shift-selesai"
              type="time"
              required
              value={selesai}
              onChange={(e) => setSelesai(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
            />
          </div>
        </div>
        <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] rounded-lg bg-slate-100 text-slate-800 font-bold hover:bg-slate-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 min-h-[44px] rounded-lg bg-forest-700 text-white font-bold hover:bg-forest-800"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Shift'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function JadwalModal({ onClose }: { onClose: () => void }) {
  const { db, todayIso, addJadwal } = useHris();
  const activePetugas = db.petugas.filter((p) => p.status === 'Aktif');
  const [petugasId, setPetugasId] = useState<number>(activePetugas[0]?.id ?? 1);
  const [shiftId, setShiftId] = useState<number>(db.shift[0]?.id ?? 1);
  const [tanggal, setTanggal] = useState(todayIso);
  const [ket, setKet] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await addJadwal({
        petugasId,
        shiftId,
        tanggal,
        ket: ket.trim() || 'Jadwal reguler',
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal membuat jadwal.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title="Atur Jadwal Petugas" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-jadwal-petugas" className="block font-bold text-slate-800 mb-1">
            Pilih Petugas Aktif *
          </label>
          <select
            id="m-jadwal-petugas"
            required
            value={petugasId}
            onChange={(e) => setPetugasId(Number(e.target.value))}
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          >
            {activePetugas.map((p) => {
              const jab = db.jabatan.find((j) => j.id === p.jabatanId)?.nama ?? '-';
              return (
                <option key={p.id} value={p.id}>
                  {p.nama} ({jab})
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="m-jadwal-shift" className="block font-bold text-slate-800 mb-1">
            Pilih Shift Kerja *
          </label>
          <select
            id="m-jadwal-shift"
            required
            value={shiftId}
            onChange={(e) => setShiftId(Number(e.target.value))}
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          >
            {db.shift.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama} ({s.mulai} - {s.selesai})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="m-jadwal-tanggal" className="block font-bold text-slate-800 mb-1">
            Tanggal Bertugas *
          </label>
          <input
            id="m-jadwal-tanggal"
            type="date"
            required
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>

        <div>
          <label htmlFor="m-jadwal-ket" className="block font-bold text-slate-800 mb-1">
            Keterangan Khusus
          </label>
          <input
            id="m-jadwal-ket"
            type="text"
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder="Contoh: Penjagaan gerbang utama"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] rounded-lg bg-slate-100 text-slate-800 font-bold hover:bg-slate-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting || activePetugas.length === 0}
            className="px-5 min-h-[44px] rounded-lg bg-forest-700 text-white font-bold hover:bg-forest-800"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Jadwal'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AbsensiModal({ onClose }: { onClose: () => void }) {
  const { db, preselectedJadwalId, addAbsensi } = useHris();
  const availableJadwals = getAvailableSchedulesForAttendance(db.jadwal, db.absensi);
  const [jadwalId, setJadwalId] = useState<number>(
    preselectedJadwalId ?? availableJadwals[0]?.id ?? 0
  );
  const [status, setStatus] = useState<AbsensiStatus>('Hadir');
  const [masuk, setMasuk] = useState('07:00');
  const [keluar, setKeluar] = useState('14:10');
  const [ket, setKet] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!jadwalId) {
      setFormError('Tidak ada jadwal tersedia yang perlu dicatat absensinya.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await addAbsensi({
        jadwalId,
        status,
        masuk: status === 'Hadir' ? masuk : '',
        keluar: status === 'Hadir' ? keluar : '',
        ket: ket.trim(),
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan absensi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title="Pencatatan Kehadiran" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-absen-jadwal" className="block font-bold text-slate-800 mb-1">
            Pilih Jadwal Petugas *
          </label>
          {availableJadwals.length === 0 ? (
            <p className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700">
              Seluruh jadwal yang ada sudah memiliki catatan absensi. Buat jadwal baru terlebih dahulu untuk mencatat kehadiran berikutnya.
            </p>
          ) : (
            <select
              id="m-absen-jadwal"
              required
              value={jadwalId}
              onChange={(e) => setJadwalId(Number(e.target.value))}
              className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
            >
              {availableJadwals.map((j) => {
                const pet = db.petugas.find((p) => p.id === j.petugasId)?.nama ?? '-';
                const shf = db.shift.find((s) => s.id === j.shiftId)?.nama ?? '-';
                return (
                  <option key={j.id} value={j.id}>
                    {j.tanggal} - {pet} ({shf})
                  </option>
                );
              })}
            </select>
          )}
        </div>

        <div>
          <label htmlFor="m-absen-status" className="block font-bold text-slate-800 mb-1">
            Status Kehadiran *
          </label>
          <select
            id="m-absen-status"
            required
            value={status}
            onChange={(e) => setStatus(e.target.value as AbsensiStatus)}
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white font-bold"
          >
            <option value="Hadir">Hadir</option>
            <option value="Izin">Izin</option>
            <option value="Sakit">Sakit</option>
          </select>
        </div>

        {status === 'Hadir' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="m-absen-in" className="block font-bold text-slate-800 mb-1">
                Jam Masuk
              </label>
              <input
                id="m-absen-in"
                type="time"
                value={masuk}
                onChange={(e) => setMasuk(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
              />
            </div>
            <div>
              <label htmlFor="m-absen-out" className="block font-bold text-slate-800 mb-1">
                Jam Keluar
              </label>
              <input
                id="m-absen-out"
                type="time"
                value={keluar}
                onChange={(e) => setKeluar(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="m-absen-ket" className="block font-bold text-slate-800 mb-1">
            Catatan atau Alasan
          </label>
          <input
            id="m-absen-ket"
            type="text"
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder="Alasan izin atau catatan tambahan"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] rounded-lg bg-slate-100 text-slate-800 font-bold hover:bg-slate-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting || availableJadwals.length === 0}
            className="px-5 min-h-[44px] rounded-lg bg-forest-700 text-white font-bold hover:bg-forest-800"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Absensi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PenugasanModal({ onClose }: { onClose: () => void }) {
  const { db, todayIso, addPenugasan } = useHris();
  const activePetugas = db.petugas.filter((p) => p.status === 'Aktif');
  const [petugasId, setPetugasId] = useState<number>(activePetugas[0]?.id ?? 1);
  const [tugasId, setTugasId] = useState<number>(db.tugas[0]?.id ?? 1);
  const [tanggal, setTanggal] = useState(todayIso);
  const [ket, setKet] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await addPenugasan({
        petugasId,
        tugasId,
        tanggal,
        status: 'Belum Dikerjakan',
        ket: ket.trim(),
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan penugasan.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title="Delegasi Tugas Lapangan" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-tugas-petugas" className="block font-bold text-slate-800 mb-1">
            Tugaskan Kepada *
          </label>
          <select
            id="m-tugas-petugas"
            required
            value={petugasId}
            onChange={(e) => setPetugasId(Number(e.target.value))}
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          >
            {activePetugas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="m-tugas-jenis" className="block font-bold text-slate-800 mb-1">
            Jenis Pekerjaan *
          </label>
          <select
            id="m-tugas-jenis"
            required
            value={tugasId}
            onChange={(e) => setTugasId(Number(e.target.value))}
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          >
            {db.tugas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nama} [Prioritas: {t.prioritas}]
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="m-tugas-tgl" className="block font-bold text-slate-800 mb-1">
            Target Tanggal Pengerjaan *
          </label>
          <input
            id="m-tugas-tgl"
            type="date"
            required
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>

        <div>
          <label htmlFor="m-tugas-ket" className="block font-bold text-slate-800 mb-1">
            Instruksi Khusus atau Lokasi
          </label>
          <input
            id="m-tugas-ket"
            type="text"
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder="Contoh: Area spot foto gardu pandang"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-slate-900 bg-white"
          />
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] rounded-lg bg-slate-100 text-slate-800 font-bold hover:bg-slate-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting || activePetugas.length === 0}
            className="px-5 min-h-[44px] rounded-lg bg-forest-700 text-white font-bold hover:bg-forest-800"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Penugasan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AccessSyncModal({ onClose }: { onClose: () => void }) {
  const { mode, exportAccessSyncJson, importAccessJson } = useHris();
  const [importing, setImporting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setFormError(null);
    try {
      const text = await file.text();
      await importAccessJson(text);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'File JSON sinkronisasi Access tidak valid.'
      );
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  }

  return (
    <Modal
      open
      title="Sinkronisasi Basis Data & Microsoft Access"
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 text-xs text-slate-700">
        <FormErrorAlert message={formError} />

        <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
          <p className="font-bold text-slate-900">
            Status Penyimpanan Aktif:{' '}
            <span className="text-forest-800">
              {mode === 'supabase' ? 'Supabase PostgreSQL (Cloud)' : 'LocalStorage Browser'}
            </span>
          </p>
          <p className="leading-relaxed text-slate-600">
            Aplikasi cloud di Vercel tidak dapat membaca file <code>.accdb</code> lokal Windows secara langsung. Gunakan jembatan skrip PowerShell <code>scripts/sync_access.ps1</code> untuk menyinkronkan data antara <code>GENILANGIT_HRIS.accdb</code> dan website ini.
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-bold text-slate-900">1. Impor dari GENILANGIT_HRIS.accdb ke Website</p>
          <p className="text-slate-600 leading-relaxed">
            Jalankan <code>.\scripts\sync_access.ps1 -Action ExportJson</code> di Windows, lalu unggah file <code>genilangit_accdb_sync.json</code> di bawah ini:
          </p>
          <label
            htmlFor="access-json-upload"
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white font-bold transition-colors"
          >
            <span>{importing ? 'Mengimpor...' : 'Pilih File JSON Ekspor Access'}</span>
            <input
              id="access-json-upload"
              type="file"
              accept="application/json,.json"
              disabled={importing}
              onChange={(e) => void handleFileUpload(e)}
              className="sr-only"
            />
          </label>
        </div>

        <div className="space-y-2 pt-3 border-t border-slate-200">
          <p className="font-bold text-slate-900">2. Ekspor dari Website untuk Disimpan ke Access</p>
          <p className="text-slate-600 leading-relaxed">
            Unduh seluruh perubahan data dari website dalam format JSON, lalu jalankan <code>.\scripts\sync_access.ps1 -Action ImportJsonToAccess</code> untuk memperbarui file <code>GENILANGIT_HRIS.accdb</code>.
          </p>
          <button
            type="button"
            onClick={exportAccessSyncJson}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 font-bold transition-colors"
          >
            <DownloadIcon className="w-4 h-4 text-forest-800" />
            <span>Unduh Snapshot JSON Website</span>
          </button>
        </div>

        <div className="pt-3 flex justify-end border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] rounded-lg bg-slate-100 text-slate-800 font-bold hover:bg-slate-200"
          >
            Tutup
          </button>
        </div>
      </div>
    </Modal>
  );
}
