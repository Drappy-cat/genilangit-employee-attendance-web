'use client';

import React, { useState } from 'react';
import { useHris, useHrisOverlay } from '@/context/HrisContext';
import { getAvailableSchedulesForAttendance } from '@/lib/hris-logic';
import { Modal } from '@/components/Modal';
import { DownloadIcon, WarningIcon } from '@/components/Icons';
import type { AbsensiStatus, Gender } from '@/types/hris';

const INPUT_CLASS =
  'w-full border border-slate-300 dark:border-[#528066] rounded-lg px-3 py-2.5 min-h-[44px] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3] bg-white dark:bg-[#09130D] focus:border-forest-700';
const LABEL_CLASS = 'block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5';
const BTN_CANCEL_CLASS =
  'w-full sm:w-auto px-4 min-h-[44px] rounded-lg bg-slate-100 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-transparent dark:border-[#528066] text-xs font-bold hover:bg-slate-200 dark:hover:bg-[#1E3A2A] transition-colors';
const BTN_SUBMIT_CLASS =
  'w-full sm:w-auto px-5 min-h-[44px] rounded-lg bg-forest-700 text-white text-xs font-bold hover:bg-forest-800 disabled:opacity-60 transition-colors';

function useModalSubmit(onClose: () => void) {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function execute(action: () => Promise<void>, fallbackMessage: string) {
    setSubmitting(true);
    setFormError(null);
    try {
      await action();
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : fallbackMessage);
    } finally {
      setSubmitting(false);
    }
  }

  return { submitting, formError, setFormError, execute };
}

function FormErrorAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="bg-rose-50 dark:bg-[#3B0D18] border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-[#FECDD3] px-3 py-2.5 rounded-lg text-xs font-semibold flex items-start gap-2"
    >
      <WarningIcon className="w-4 h-4 text-rose-700 dark:text-[#FECDD3] shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  );
}

function ModalFormActions({
  onClose,
  submitting,
  submitLabel,
  submitDisabled = false,
}: {
  onClose: () => void;
  submitting: boolean;
  submitLabel: string;
  submitDisabled?: boolean;
}) {
  return (
    <div className="pt-3 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-slate-200 dark:border-[#234230]">
      <button type="button" onClick={onClose} className={BTN_CANCEL_CLASS}>
        Batal
      </button>
      <button
        type="submit"
        disabled={submitting || submitDisabled}
        className={BTN_SUBMIT_CLASS}
      >
        {submitting ? 'Menyimpan...' : submitLabel}
      </button>
    </div>
  );
}

export function AllModals() {
  const { closeModal } = useHris();
  const { activeModal, preselectedJadwalId } = useHrisOverlay();

  return (
    <>
      {activeModal === 'petugas' && <PetugasModal onClose={closeModal} />}
      {activeModal === 'jabatan' && <JabatanModal onClose={closeModal} />}
      {activeModal === 'shift' && <ShiftModal onClose={closeModal} />}
      {activeModal === 'jadwal' && <JadwalModal onClose={closeModal} />}
      {activeModal === 'absensi' && (
        <AbsensiModal key={preselectedJadwalId ?? 'new'} onClose={closeModal} />
      )}
      {activeModal === 'edit-absensi' && (
        <EditAbsensiModal
          key={preselectedJadwalId ?? 'edit'}
          absensiId={preselectedJadwalId}
          onClose={closeModal}
        />
      )}
      {activeModal === 'penugasan' && <PenugasanModal onClose={closeModal} />}
      {activeModal === 'access-sync' && <AccessSyncModal onClose={closeModal} />}
    </>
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
  const { submitting, formError, setFormError, execute } = useModalSubmit(onClose);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim()) {
      setFormError('Nama lengkap petugas wajib diisi.');
      return;
    }
    void execute(
      () =>
        addPetugas({
          nama: nama.trim(),
          jk,
          jabatanId,
          hp: hp.trim() || '-',
          tgl,
          alamat: alamat.trim() || '-',
          status: 'Aktif',
        }),
      'Gagal menyimpan petugas.'
    );
  }

  return (
    <Modal open title="Tambah Petugas Wisata Baru" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-petugas-nama" className={LABEL_CLASS}>
            Nama Lengkap Petugas *
          </label>
          <input
            id="m-petugas-nama"
            type="text"
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Masukkan nama lengkap"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-petugas-jk" className={LABEL_CLASS}>
              Jenis Kelamin *
            </label>
            <select
              id="m-petugas-jk"
              required
              value={jk}
              onChange={(e) => setJk(e.target.value as Gender)}
              className={INPUT_CLASS}
            >
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>
          <div>
            <label htmlFor="m-petugas-jabatan" className={LABEL_CLASS}>
              Jabatan *
            </label>
            <select
              id="m-petugas-jabatan"
              required
              value={jabatanId}
              onChange={(e) => setJabatanId(Number(e.target.value))}
              className={INPUT_CLASS}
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
            <label htmlFor="m-petugas-hp" className={LABEL_CLASS}>
              Nomor HP
            </label>
            <input
              id="m-petugas-hp"
              type="tel"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              placeholder="08xx-xxxx-xxxx"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="m-petugas-tgl" className={LABEL_CLASS}>
              Tanggal Bergabung *
            </label>
            <input
              id="m-petugas-tgl"
              type="date"
              required
              value={tgl}
              onChange={(e) => setTgl(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="m-petugas-alamat" className={LABEL_CLASS}>
            Alamat Domisili (Magetan)
          </label>
          <textarea
            id="m-petugas-alamat"
            rows={2}
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            placeholder="Nama desa atau kelurahan"
            className={INPUT_CLASS}
          />
        </div>

        <ModalFormActions onClose={onClose} submitting={submitting} submitLabel="Simpan Petugas" />
      </form>
    </Modal>
  );
}

function JabatanModal({ onClose }: { onClose: () => void }) {
  const { addJabatan } = useHris();
  const [nama, setNama] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const { submitting, formError, setFormError, execute } = useModalSubmit(onClose);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim()) {
      setFormError('Nama jabatan wajib diisi.');
      return;
    }
    void execute(
      () => addJabatan({ nama: nama.trim(), deskripsi: deskripsi.trim() }),
      'Gagal menambah jabatan.'
    );
  }

  return (
    <Modal open title="Tambah Master Jabatan Baru" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-jabatan-nama" className={LABEL_CLASS}>
            Nama Jabatan / Divisi *
          </label>
          <input
            id="m-jabatan-nama"
            type="text"
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Contoh: Operator Wahana"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="m-jabatan-desk" className={LABEL_CLASS}>
            Deskripsi Tugas Pokok
          </label>
          <textarea
            id="m-jabatan-desk"
            rows={3}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Jelaskan tanggung jawab divisi ini"
            className={INPUT_CLASS}
          />
        </div>
        <ModalFormActions onClose={onClose} submitting={submitting} submitLabel="Simpan Jabatan" />
      </form>
    </Modal>
  );
}

function ShiftModal({ onClose }: { onClose: () => void }) {
  const { addShift } = useHris();
  const [nama, setNama] = useState('');
  const [mulai, setMulai] = useState('08:00');
  const [selesai, setSelesai] = useState('16:00');
  const { submitting, formError, setFormError, execute } = useModalSubmit(onClose);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim()) {
      setFormError('Nama shift wajib diisi.');
      return;
    }
    if (selesai <= mulai) {
      setFormError('Jam selesai harus lebih akhir daripada jam mulai.');
      return;
    }
    void execute(() => addShift({ nama: nama.trim(), mulai, selesai }), 'Gagal menambah shift.');
  }

  return (
    <Modal open title="Tambah Shift Kerja Operasional" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-shift-nama" className={LABEL_CLASS}>
            Nama Shift *
          </label>
          <input
            id="m-shift-nama"
            type="text"
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Contoh: Shift Akhir Pekan"
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-shift-mulai" className={LABEL_CLASS}>
              Jam Mulai *
            </label>
            <input
              id="m-shift-mulai"
              type="time"
              required
              value={mulai}
              onChange={(e) => setMulai(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="m-shift-selesai" className={LABEL_CLASS}>
              Jam Selesai *
            </label>
            <input
              id="m-shift-selesai"
              type="time"
              required
              value={selesai}
              onChange={(e) => setSelesai(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <ModalFormActions onClose={onClose} submitting={submitting} submitLabel="Simpan Shift" />
      </form>
    </Modal>
  );
}

function JadwalModal({ onClose }: { onClose: () => void }) {
  const { db, lookups, todayIso, addJadwal } = useHris();
  const { activePetugas } = lookups;
  const [petugasId, setPetugasId] = useState<number>(activePetugas[0]?.id ?? 1);
  const [shiftId, setShiftId] = useState<number>(db.shift[0]?.id ?? 1);
  const [tanggal, setTanggal] = useState(todayIso);
  const [ket, setKet] = useState('');
  const { submitting, formError, execute } = useModalSubmit(onClose);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void execute(
      () =>
        addJadwal({
          petugasId,
          shiftId,
          tanggal,
          ket: ket.trim() || 'Jadwal reguler',
        }),
      'Gagal membuat jadwal.'
    );
  }

  return (
    <Modal open title="Atur Jadwal Petugas" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-jadwal-petugas" className={LABEL_CLASS}>
            Pilih Petugas Aktif *
          </label>
          <select
            id="m-jadwal-petugas"
            required
            value={petugasId}
            onChange={(e) => setPetugasId(Number(e.target.value))}
            className={INPUT_CLASS}
          >
            {activePetugas.map((p) => {
              const jab = lookups.jabatanById.get(p.jabatanId)?.nama ?? '-';
              return (
                <option key={p.id} value={p.id}>
                  {p.nama} ({jab})
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="m-jadwal-shift" className={LABEL_CLASS}>
            Pilih Shift Kerja *
          </label>
          <select
            id="m-jadwal-shift"
            required
            value={shiftId}
            onChange={(e) => setShiftId(Number(e.target.value))}
            className={INPUT_CLASS}
          >
            {db.shift.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama} ({s.mulai} - {s.selesai})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="m-jadwal-tanggal" className={LABEL_CLASS}>
            Tanggal Bertugas *
          </label>
          <input
            id="m-jadwal-tanggal"
            type="date"
            required
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="m-jadwal-ket" className={LABEL_CLASS}>
            Keterangan Khusus
          </label>
          <input
            id="m-jadwal-ket"
            type="text"
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder="Contoh: Penjagaan gerbang utama"
            className={INPUT_CLASS}
          />
        </div>

        <ModalFormActions
          onClose={onClose}
          submitting={submitting}
          submitLabel="Simpan Jadwal"
          submitDisabled={activePetugas.length === 0}
        />
      </form>
    </Modal>
  );
}

function AttendanceFields({
  idPrefix,
  status,
  onStatusChange,
  masuk,
  onMasukChange,
  keluar,
  onKeluarChange,
  ket,
  onKetChange,
  keluarHint,
}: {
  idPrefix: string;
  status: AbsensiStatus;
  onStatusChange: (nextStatus: AbsensiStatus) => void;
  masuk: string;
  onMasukChange: (val: string) => void;
  keluar: string;
  onKeluarChange: (val: string) => void;
  ket: string;
  onKetChange: (val: string) => void;
  keluarHint?: string;
}) {
  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-status`} className={LABEL_CLASS}>
          Status Kehadiran *
        </label>
        <select
          id={`${idPrefix}-status`}
          required
          value={status}
          onChange={(e) => onStatusChange(e.target.value as AbsensiStatus)}
          className={`${INPUT_CLASS} font-bold`}
        >
          <option value="Hadir">Hadir</option>
          <option value="Izin">Izin</option>
          <option value="Sakit">Sakit</option>
        </select>
      </div>

      {status === 'Hadir' && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${idPrefix}-in`} className={LABEL_CLASS}>
                Jam Masuk
              </label>
              <input
                id={`${idPrefix}-in`}
                type="time"
                value={masuk}
                onChange={(e) => onMasukChange(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={`${idPrefix}-out`} className={LABEL_CLASS}>
                Jam Keluar
              </label>
              <input
                id={`${idPrefix}-out`}
                type="time"
                value={keluar}
                onChange={(e) => onKeluarChange(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          {keluarHint && (
            <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE]">{keluarHint}</p>
          )}
        </div>
      )}

      <div>
        <label htmlFor={`${idPrefix}-ket`} className={LABEL_CLASS}>
          Catatan atau Alasan
        </label>
        <input
          id={`${idPrefix}-ket`}
          type="text"
          value={ket}
          onChange={(e) => onKetChange(e.target.value)}
          placeholder="Alasan izin atau catatan tambahan"
          className={INPUT_CLASS}
        />
      </div>
    </>
  );
}

function AbsensiModal({ onClose }: { onClose: () => void }) {
  const { db, lookups, addAbsensi } = useHris();
  const { preselectedJadwalId } = useHrisOverlay();
  const availableJadwals = getAvailableSchedulesForAttendance(db.jadwal, db.absensi);
  const [jadwalId, setJadwalId] = useState<number>(
    preselectedJadwalId ?? availableJadwals[0]?.id ?? 0
  );
  const [status, setStatus] = useState<AbsensiStatus>('Hadir');
  const [masuk, setMasuk] = useState('07:00');
  const [keluar, setKeluar] = useState('14:10');
  const [ket, setKet] = useState('');
  const { submitting, formError, setFormError, execute } = useModalSubmit(onClose);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!jadwalId) {
      setFormError('Tidak ada jadwal tersedia yang perlu dicatat absensinya.');
      return;
    }
    void execute(
      () =>
        addAbsensi({
          jadwalId,
          status,
          masuk: status === 'Hadir' ? masuk : '',
          keluar: status === 'Hadir' ? keluar : '',
          ket: ket.trim(),
        }),
      'Gagal menyimpan absensi.'
    );
  }

  return (
    <Modal open title="Pencatatan Kehadiran" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-absen-jadwal" className={LABEL_CLASS}>
            Pilih Jadwal Petugas *
          </label>
          {availableJadwals.length === 0 ? (
            <p className="p-3 text-xs bg-slate-50 dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] rounded-lg text-slate-700 dark:text-[#B7C9BE]">
              Seluruh jadwal yang ada sudah memiliki catatan absensi. Buat jadwal baru terlebih dahulu untuk mencatat kehadiran berikutnya.
            </p>
          ) : (
            <select
              id="m-absen-jadwal"
              required
              value={jadwalId}
              onChange={(e) => setJadwalId(Number(e.target.value))}
              className={INPUT_CLASS}
            >
              {availableJadwals.map((j) => {
                const pet = lookups.petugasById.get(j.petugasId)?.nama ?? '-';
                const shf = lookups.shiftById.get(j.shiftId)?.nama ?? '-';
                return (
                  <option key={j.id} value={j.id}>
                    {j.tanggal} - {pet} ({shf})
                  </option>
                );
              })}
            </select>
          )}
        </div>

        <AttendanceFields
          idPrefix="m-absen"
          status={status}
          onStatusChange={setStatus}
          masuk={masuk}
          onMasukChange={setMasuk}
          keluar={keluar}
          onKeluarChange={setKeluar}
          ket={ket}
          onKetChange={setKet}
        />

        <ModalFormActions
          onClose={onClose}
          submitting={submitting}
          submitLabel="Simpan Absensi"
          submitDisabled={availableJadwals.length === 0}
        />
      </form>
    </Modal>
  );
}

function EditAbsensiModal({
  absensiId,
  onClose,
}: {
  absensiId: number | null;
  onClose: () => void;
}) {
  const { db, lookups, updateAbsensi } = useHris();
  const target = absensiId ? db.absensi.find((a) => a.id === absensiId) : undefined;
  const jad = target ? lookups.jadwalById.get(target.jadwalId) : undefined;
  const pet = jad ? lookups.petugasById.get(jad.petugasId) : undefined;
  const shf = jad ? lookups.shiftById.get(jad.shiftId) : undefined;

  const [status, setStatus] = useState<AbsensiStatus>(target?.status ?? 'Hadir');
  const [masuk, setMasuk] = useState(target?.masuk || shf?.mulai || '07:00');
  const [keluar, setKeluar] = useState(target?.keluar || '');
  const [ket, setKet] = useState(target?.ket || '');
  const { submitting, formError, setFormError, execute } = useModalSubmit(onClose);

  function handleStatusChange(nextStatus: AbsensiStatus) {
    setStatus(nextStatus);
    if (nextStatus === 'Hadir' && !masuk) {
      setMasuk(shf?.mulai || '07:00');
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!target) {
      setFormError('Data absensi tidak ditemukan.');
      return;
    }
    if (status === 'Hadir' && !masuk.trim()) {
      setFormError('Jam masuk wajib diisi untuk status Hadir.');
      return;
    }
    void execute(
      () =>
        updateAbsensi(target.id, {
          status,
          masuk: status === 'Hadir' ? masuk : '',
          keluar: status === 'Hadir' ? keluar : '',
          ket: ket.trim(),
        }),
      'Gagal memperbarui data absensi.'
    );
  }

  return (
    <Modal open title="Edit Catatan Absensi" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormErrorAlert message={formError} />
        {!target ? (
          <p className="p-3 text-xs bg-rose-50 dark:bg-[#3B0D18] border border-rose-300 dark:border-rose-700 rounded-lg text-rose-900 dark:text-[#FECDD3]">
            Catatan absensi tidak ditemukan atau sudah dihapus.
          </p>
        ) : (
          <div className="p-3 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] text-xs space-y-0.5">
            <p className="font-bold text-slate-900 dark:text-[#F1F5F3]">
              {pet?.nama ?? 'Petugas'}
            </p>
            <p className="text-slate-600 dark:text-[#B7C9BE] font-mono tabular-nums">
              {jad?.tanggal ?? '-'} | {shf ? `${shf.nama} (${shf.mulai} - ${shf.selesai})` : '-'}
            </p>
          </div>
        )}

        <AttendanceFields
          idPrefix="m-edit-absen"
          status={status}
          onStatusChange={handleStatusChange}
          masuk={masuk}
          onMasukChange={setMasuk}
          keluar={keluar}
          onKeluarChange={setKeluar}
          ket={ket}
          onKetChange={setKet}
          keluarHint="Kosongkan jam keluar jika petugas masih bertugas atau belum pulang."
        />

        <ModalFormActions
          onClose={onClose}
          submitting={submitting}
          submitLabel="Simpan Perubahan"
          submitDisabled={!target}
        />
      </form>
    </Modal>
  );
}

function PenugasanModal({ onClose }: { onClose: () => void }) {
  const { db, lookups, todayIso, addPenugasan } = useHris();
  const { activePetugas } = lookups;
  const [petugasId, setPetugasId] = useState<number>(activePetugas[0]?.id ?? 1);
  const [tugasId, setTugasId] = useState<number>(db.tugas[0]?.id ?? 1);
  const [tanggal, setTanggal] = useState(todayIso);
  const [ket, setKet] = useState('');
  const { submitting, formError, execute } = useModalSubmit(onClose);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void execute(
      () =>
        addPenugasan({
          petugasId,
          tugasId,
          tanggal,
          status: 'Belum Dikerjakan',
          ket: ket.trim(),
        }),
      'Gagal menyimpan penugasan.'
    );
  }

  return (
    <Modal open title="Delegasi Tugas Lapangan" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormErrorAlert message={formError} />
        <div>
          <label htmlFor="m-tugas-petugas" className={LABEL_CLASS}>
            Tugaskan Kepada *
          </label>
          <select
            id="m-tugas-petugas"
            required
            value={petugasId}
            onChange={(e) => setPetugasId(Number(e.target.value))}
            className={INPUT_CLASS}
          >
            {activePetugas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="m-tugas-jenis" className={LABEL_CLASS}>
            Jenis Pekerjaan *
          </label>
          <select
            id="m-tugas-jenis"
            required
            value={tugasId}
            onChange={(e) => setTugasId(Number(e.target.value))}
            className={INPUT_CLASS}
          >
            {db.tugas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nama} [Prioritas: {t.prioritas}]
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="m-tugas-tgl" className={LABEL_CLASS}>
            Target Tanggal Pengerjaan *
          </label>
          <input
            id="m-tugas-tgl"
            type="date"
            required
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="m-tugas-ket" className={LABEL_CLASS}>
            Instruksi Khusus atau Lokasi
          </label>
          <input
            id="m-tugas-ket"
            type="text"
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder="Contoh: Area spot foto gardu pandang"
            className={INPUT_CLASS}
          />
        </div>

        <ModalFormActions
          onClose={onClose}
          submitting={submitting}
          submitLabel="Simpan Penugasan"
          submitDisabled={activePetugas.length === 0}
        />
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
      <div className="space-y-4 text-xs text-slate-700 dark:text-[#B7C9BE]">
        <FormErrorAlert message={formError} />

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-[#234230] bg-slate-50 dark:bg-[#162B1F] space-y-1.5">
          <p className="font-bold text-slate-900 dark:text-[#F1F5F3]">
            Status Penyimpanan Aktif:{' '}
            <span className="text-forest-800 dark:text-[#86EFAC]">
              {mode === 'supabase' ? 'Supabase PostgreSQL (Cloud)' : 'LocalStorage Browser'}
            </span>
          </p>
          <p className="leading-relaxed">
            Aplikasi cloud di Vercel tidak dapat membaca file <code className="break-all">.accdb</code> lokal Windows secara langsung. Gunakan jembatan skrip PowerShell <code className="break-all">scripts/sync_access.ps1</code> untuk menyinkronkan data antara <code className="break-all">GENILANGIT_HRIS.accdb</code> dan website ini.
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-bold text-slate-900 dark:text-[#F1F5F3]">
            1. Impor dari GENILANGIT_HRIS.accdb ke Website
          </p>
          <p className="leading-relaxed">
            Jalankan <code className="break-all">.\scripts\sync_access.ps1 -Action ExportJson</code> di Windows, lalu unggah file <code className="break-all">genilangit_accdb_sync.json</code> di bawah ini:
          </p>
          <label
            htmlFor="access-json-upload"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white font-bold transition-colors"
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

        <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-[#234230]">
          <p className="font-bold text-slate-900 dark:text-[#F1F5F3]">
            2. Ekspor dari Website untuk Disimpan ke Access
          </p>
          <p className="leading-relaxed">
            Unduh seluruh perubahan data dari website dalam format JSON, lalu jalankan <code className="break-all">.\scripts\sync_access.ps1 -Action ImportJsonToAccess</code> untuk memperbarui file <code className="break-all">GENILANGIT_HRIS.accdb</code>.
          </p>
          <button
            type="button"
            onClick={exportAccessSyncJson}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-lg bg-white dark:bg-[#162B1F] border border-slate-300 dark:border-[#528066] hover:bg-slate-100 dark:hover:bg-[#1E3A2A] text-slate-900 dark:text-[#F1F5F3] font-bold transition-colors"
          >
            <DownloadIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC]" />
            <span>Unduh Snapshot JSON Website</span>
          </button>
        </div>

        <div className="pt-3 flex justify-end border-t border-slate-200 dark:border-[#234230]">
          <button type="button" onClick={onClose} className={BTN_CANCEL_CLASS}>
            Tutup
          </button>
        </div>
      </div>
    </Modal>
  );
}
