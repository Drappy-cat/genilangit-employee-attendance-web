'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createDefaultDatabase } from '@/data/seed';
import {
  buildCsvContent,
  buildUpdatedAbsensiRecord,
  evaluateAttendancePunctuality,
  executeCopyScheduleBatch,
  formatPosKeterangan,
  getRelativeDateStr,
  hasAttendanceForSchedule,
  hasScheduleConflict,
  parseImportedAccessJson,
  planCopySchedules,
  resolveEmployeeAttendanceState,
} from '@/lib/hris-logic';
import {
  insertAbsensi,
  insertJabatan,
  insertJadwal,
  insertPenugasan,
  insertPetugas,
  insertShift,
  loadDatabase,
  removeJadwalInStore,
  replaceFullDatasetInStore,
  saveLocalDatabase,
  updateAbsensiCheckoutInStore,
  updateAbsensiInStore,
  updatePenugasanStatusInStore,
  updatePetugasStatusInStore,
} from '@/lib/repository';
import type {
  Absensi,
  AbsensiStatus,
  HrisDatabase,
  Jabatan,
  Jadwal,
  Penugasan,
  PenugasanStatus,
  Petugas,
  Shift,
  StorageMode,
  ToastItem,
  Tugas,
} from '@/types/hris';

export type ActiveModalType =
  | null
  | 'petugas'
  | 'jabatan'
  | 'shift'
  | 'jadwal'
  | 'absensi'
  | 'edit-absensi'
  | 'penugasan'
  | 'access-sync';

export interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void> | void;
}

export interface HrisLookups {
  jabatanById: Map<number, Jabatan>;
  shiftById: Map<number, Shift>;
  tugasById: Map<number, Tugas>;
  petugasById: Map<number, Petugas>;
  jadwalById: Map<number, Jadwal>;
  absensiByJadwalId: Map<number, Absensi>;
  activePetugas: Petugas[];
  activePetugasByJabatanId: Map<number, Petugas[]>;
}

interface HrisContextValue {
  db: HrisDatabase;
  lookups: HrisLookups;
  todayIso: string;
  mode: StorageMode;
  isLoading: boolean;
  error: string | null;
  isEmptyCloud: boolean;
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  openModal: (modal: ActiveModalType, jadwalId?: number) => void;
  closeModal: () => void;
  requestConfirm: (state: ConfirmState) => void;
  closeConfirm: () => void;
  refreshData: () => Promise<void>;
  addPetugas: (input: Omit<Petugas, 'id'>) => Promise<void>;
  togglePetugasStatus: (petugasId: number) => Promise<void>;
  addJabatan: (input: Omit<Jabatan, 'id'>) => Promise<void>;
  addShift: (input: Omit<Shift, 'id'>) => Promise<void>;
  addJadwal: (input: Omit<Jadwal, 'id'>) => Promise<void>;
  deleteJadwal: (jadwalId: number) => void;
  addAbsensi: (input: Omit<Absensi, 'id'>) => Promise<void>;
  updateAbsensi: (
    absensiId: number,
    patch: { status: AbsensiStatus; masuk: string; keluar: string; ket: string }
  ) => Promise<void>;
  checkoutAbsensi: (absensiId: number, jamKeluar: string) => Promise<void>;
  submitSelfAttendance: (input: {
    petugasId: number;
    tanggal: string;
    jadwalId?: number;
    shiftId?: number;
    status: AbsensiStatus;
    masuk: string;
    pos: string;
    catatan: string;
  }) => Promise<{ punctuality: 'Tepat Waktu' | 'Terlambat' | '-' }>;
  copySchedulesFromDate: (
    sourceDate: string,
    targetDate: string
  ) => Promise<{ created: number; skipped: number }>;
  addPenugasan: (input: Omit<Penugasan, 'id'>) => Promise<void>;
  updatePenugasanStatus: (penugasanId: number, statusBaru: PenugasanStatus) => Promise<void>;
  exportCsv: (type: 'petugas' | 'jadwal' | 'absensi') => void;
  exportAccessSyncJson: () => void;
  importAccessJson: (rawJsonText: string) => Promise<void>;
  seedCloudFromDefault: () => Promise<void>;
  resetSimulationData: () => void;
}

interface ToastContextValue {
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
}

interface OverlayContextValue {
  activeModal: ActiveModalType;
  preselectedJadwalId: number | null;
  confirmDialog: ConfirmState | null;
}

const HrisContext = createContext<HrisContextValue | null>(null);
const ToastContext = createContext<ToastContextValue | null>(null);
const OverlayContext = createContext<OverlayContextValue | null>(null);

const EMPTY_DATABASE: HrisDatabase = {
  jabatan: [],
  shift: [],
  petugas: [],
  tugas: [],
  jadwal: [],
  absensi: [],
  penugasan: [],
};

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Delay revocation slightly so mobile browsers complete saving the blob URL
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function HrisProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<HrisDatabase>(EMPTY_DATABASE);
  const [todayIso, setTodayIso] = useState<string>('');
  const [mode, setMode] = useState<StorageMode>('local');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isEmptyCloud, setIsEmptyCloud] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [preselectedJadwalId, setPreselectedJadwalId] = useState<number | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmState | null>(null);

  const dbRef = useRef<HrisDatabase>(db);
  const modeRef = useRef<StorageMode>(mode);

  useEffect(() => {
    dbRef.current = db;
    modeRef.current = mode;
  }, [db, mode]);

  const lookups = useMemo<HrisLookups>(() => {
    const activePetugas: Petugas[] = [];
    const activePetugasByJabatanId = new Map<number, Petugas[]>();
    const petugasById = new Map<number, Petugas>();

    for (const p of db.petugas) {
      petugasById.set(p.id, p);
      if (p.status === 'Aktif') {
        activePetugas.push(p);
        const list = activePetugasByJabatanId.get(p.jabatanId);
        if (list) {
          list.push(p);
        } else {
          activePetugasByJabatanId.set(p.jabatanId, [p]);
        }
      }
    }

    return {
      jabatanById: new Map(db.jabatan.map((j) => [j.id, j])),
      shiftById: new Map(db.shift.map((s) => [s.id, s])),
      tugasById: new Map(db.tugas.map((t) => [t.id, t])),
      petugasById,
      jadwalById: new Map(db.jadwal.map((j) => [j.id, j])),
      absensiByJadwalId: new Map(db.absensi.map((a) => [a.jadwalId, a])),
      activePetugas,
      activePetugasByJabatanId,
    };
  }, [db]);

  const lookupsRef = useRef<HrisLookups>(lookups);
  useEffect(() => {
    lookupsRef.current = lookups;
  }, [lookups]);

  const showToast = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setTodayIso(getRelativeDateStr(0));
    try {
      const res = await loadDatabase();
      setDb(res.data);
      setMode(res.mode);
      setIsEmptyCloud(res.isEmptyCloud);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data HRIS.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await loadDatabase();
        if (cancelled) return;
        setDb(res.data);
        setMode(res.mode);
        setIsEmptyCloud(res.isEmptyCloud);
        setTodayIso(getRelativeDateStr(0));
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat data HRIS.');
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }
    void init();
    const syncDateOnFocus = () => {
      if (!document.hidden) {
        setTodayIso(getRelativeDateStr(0));
      }
    };
    window.addEventListener('focus', syncDateOnFocus);
    document.addEventListener('visibilitychange', syncDateOnFocus);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', syncDateOnFocus);
      document.removeEventListener('visibilitychange', syncDateOnFocus);
    };
  }, []);

  const persistLocal = useCallback((updater: (prev: HrisDatabase) => HrisDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      if (modeRef.current === 'local') {
        saveLocalDatabase(next);
      }
      return next;
    });
  }, []);

  const openModal = useCallback((modal: ActiveModalType, jadwalId?: number) => {
    setPreselectedJadwalId(jadwalId ?? null);
    setActiveModal(modal);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
    setPreselectedJadwalId(null);
  }, []);

  const requestConfirm = useCallback((state: ConfirmState) => {
    setConfirmDialog(state);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const addPetugas = useCallback(
    async (input: Omit<Petugas, 'id'>) => {
      const created = await insertPetugas(modeRef.current, dbRef.current, input);
      persistLocal((prev) => ({ ...prev, petugas: [...prev.petugas, created] }));
      showToast(`Petugas ${created.nama} berhasil ditambahkan.`, 'success');
    },
    [persistLocal, showToast]
  );

  const togglePetugasStatus = useCallback(
    async (petugasId: number) => {
      const target = lookupsRef.current.petugasById.get(petugasId);
      if (!target) return;
      const nextStatus = target.status === 'Aktif' ? 'Tidak Aktif' : 'Aktif';
      await updatePetugasStatusInStore(modeRef.current, petugasId, nextStatus);
      persistLocal((prev) => ({
        ...prev,
        petugas: prev.petugas.map((p) =>
          p.id === petugasId ? { ...p, status: nextStatus } : p
        ),
      }));
      showToast(`Status ${target.nama} diubah menjadi ${nextStatus}.`, 'success');
    },
    [persistLocal, showToast]
  );

  const addJabatan = useCallback(
    async (input: Omit<Jabatan, 'id'>) => {
      const created = await insertJabatan(modeRef.current, dbRef.current, input);
      persistLocal((prev) => ({ ...prev, jabatan: [...prev.jabatan, created] }));
      showToast(`Jabatan ${created.nama} berhasil ditambahkan.`, 'success');
    },
    [persistLocal, showToast]
  );

  const addShift = useCallback(
    async (input: Omit<Shift, 'id'>) => {
      const created = await insertShift(modeRef.current, dbRef.current, input);
      persistLocal((prev) => ({ ...prev, shift: [...prev.shift, created] }));
      showToast(`Shift ${created.nama} berhasil ditambahkan.`, 'success');
    },
    [persistLocal, showToast]
  );

  const addJadwal = useCallback(
    async (input: Omit<Jadwal, 'id'>) => {
      const currentDb = dbRef.current;
      if (hasScheduleConflict(currentDb.jadwal, input.petugasId, input.tanggal, input.shiftId)) {
        throw new Error(
          'Jadwal bentrok: petugas ini sudah terdaftar pada tanggal dan shift yang sama.'
        );
      }
      const created = await insertJadwal(modeRef.current, currentDb, input);
      persistLocal((prev) => ({ ...prev, jadwal: [...prev.jadwal, created] }));
      showToast('Jadwal kerja berhasil dibuat.', 'success');
    },
    [persistLocal, showToast]
  );

  const deleteJadwal = useCallback(
    (jadwalId: number) => {
      requestConfirm({
        title: 'Hapus Jadwal Kerja',
        message:
          'Hapus jadwal kerja ini? Catatan absensi yang terhubung pada jadwal ini juga akan ikut dihapus.',
        confirmLabel: 'Hapus Jadwal',
        destructive: true,
        onConfirm: async () => {
          await removeJadwalInStore(modeRef.current, jadwalId);
          persistLocal((prev) => ({
            ...prev,
            jadwal: prev.jadwal.filter((j) => j.id !== jadwalId),
            absensi: prev.absensi.filter((a) => a.jadwalId !== jadwalId),
          }));
          showToast('Jadwal kerja dan absensi terkait telah dihapus.', 'info');
        },
      });
    },
    [persistLocal, requestConfirm, showToast]
  );

  const addAbsensi = useCallback(
    async (input: Omit<Absensi, 'id'>) => {
      const currentDb = dbRef.current;
      if (hasAttendanceForSchedule(currentDb.absensi, input.jadwalId)) {
        throw new Error('Absensi ganda: jadwal ini sudah memiliki catatan kehadiran.');
      }
      const created = await insertAbsensi(modeRef.current, currentDb, input);
      persistLocal((prev) => ({ ...prev, absensi: [...prev.absensi, created] }));
      showToast('Catatan absensi berhasil disimpan.', 'success');
    },
    [persistLocal, showToast]
  );

  const checkoutAbsensi = useCallback(
    async (absensiId: number, jamKeluar: string) => {
      if (!jamKeluar) {
        throw new Error('Jam pulang wajib diisi.');
      }
      await updateAbsensiCheckoutInStore(modeRef.current, absensiId, jamKeluar);
      persistLocal((prev) => ({
        ...prev,
        absensi: prev.absensi.map((a) =>
          a.id === absensiId ? { ...a, keluar: jamKeluar } : a
        ),
      }));
      showToast(`Jam pulang berhasil dicatat (${jamKeluar} WIB).`, 'success');
    },
    [persistLocal, showToast]
  );

  const updateAbsensi = useCallback(
    async (
      absensiId: number,
      patch: { status: AbsensiStatus; masuk: string; keluar: string; ket: string }
    ) => {
      const existing = dbRef.current.absensi.find((a) => a.id === absensiId);
      if (!existing) {
        throw new Error('Catatan absensi tidak ditemukan.');
      }
      const updated = buildUpdatedAbsensiRecord(existing, patch);
      await updateAbsensiInStore(modeRef.current, absensiId, updated);
      persistLocal((prev) => ({
        ...prev,
        absensi: prev.absensi.map((a) => (a.id === absensiId ? updated : a)),
      }));
      showToast('Perubahan data absensi berhasil disimpan.', 'success');
    },
    [persistLocal, showToast]
  );

  const submitSelfAttendance = useCallback(
    async (input: {
      petugasId: number;
      tanggal: string;
      jadwalId?: number;
      shiftId?: number;
      status: AbsensiStatus;
      masuk: string;
      pos: string;
      catatan: string;
    }): Promise<{ punctuality: 'Tepat Waktu' | 'Terlambat' | '-' }> => {
      const currentDb = dbRef.current;
      const activeMode = modeRef.current;
      const state = resolveEmployeeAttendanceState(
        currentDb.jadwal,
        currentDb.absensi,
        input.petugasId,
        input.tanggal
      );

      if (state.mode === 'checkout-required') {
        throw new Error(
          'Harap catat jam pulang shift aktif terlebih dahulu sebelum absen shift berikutnya.'
        );
      }
      if (state.mode === 'completed-today') {
        throw new Error(
          'Anda sudah mencatat kehadiran hari ini. Shift kedua hanya tersedia bila dijadwalkan Admin SDM.'
        );
      }

      let targetJadwal: Jadwal;
      let workingDb = currentDb;

      if (input.jadwalId !== undefined) {
        if (state.mode !== 'scheduled') {
          throw new Error('Jadwal tidak tersedia untuk pencatatan absensi.');
        }
        const found = state.availableTodayJadwals.find((j) => j.id === input.jadwalId);
        if (!found) {
          throw new Error('Jadwal tersebut tidak valid atau sudah memiliki catatan absensi.');
        }
        targetJadwal = found;
      } else {
        if (state.mode !== 'walk-in') {
          throw new Error(
            'Shift dadakan hanya berlaku 1 kali per hari ketika belum ada absensi hari ini.'
          );
        }
        if (!input.shiftId) {
          throw new Error('Pilih shift kerja terlebih dahulu.');
        }
        const createdJadwal = await insertJadwal(activeMode, currentDb, {
          petugasId: input.petugasId,
          shiftId: input.shiftId,
          tanggal: input.tanggal,
          ket: 'Shift mandiri karyawan',
        });
        persistLocal((prev) => ({ ...prev, jadwal: [...prev.jadwal, createdJadwal] }));
        targetJadwal = createdJadwal;
        workingDb = { ...currentDb, jadwal: [...currentDb.jadwal, createdJadwal] };
      }

      const createdAbsensi = await insertAbsensi(activeMode, workingDb, {
        jadwalId: targetJadwal.id,
        status: input.status,
        masuk: input.status === 'Hadir' ? input.masuk : '',
        keluar: '',
        ket: formatPosKeterangan(input.pos, input.catatan),
      });
      persistLocal((prev) => ({ ...prev, absensi: [...prev.absensi, createdAbsensi] }));

      const shift = lookupsRef.current.shiftById.get(targetJadwal.shiftId);
      const punctuality = evaluateAttendancePunctuality(createdAbsensi, shift);

      showToast(
        input.status === 'Hadir'
          ? `Absensi Hadir tercatat (${punctuality}). Selamat bertugas.`
          : `Catatan ${input.status} berhasil disimpan ke absensi.`,
        'success'
      );
      return { punctuality };
    },
    [persistLocal, showToast]
  );

  const copySchedulesFromDate = useCallback(
    async (
      sourceDate: string,
      targetDate: string
    ): Promise<{ created: number; skipped: number }> => {
      if (!sourceDate || !targetDate) {
        throw new Error('Tanggal sumber dan tanggal tujuan wajib diisi.');
      }
      if (sourceDate === targetDate) {
        throw new Error('Tanggal sumber dan tanggal tujuan tidak boleh sama.');
      }

      const plan = planCopySchedules(dbRef.current.jadwal, sourceDate, targetDate);
      if (plan.sourceEmpty) {
        throw new Error(`Tidak ditemukan jadwal pada tanggal ${sourceDate}.`);
      }
      if (plan.toCreate.length === 0) {
        throw new Error(
          `Seluruh jadwal dari ${sourceDate} sudah ada di ${targetDate} (bentrok dicegah).`
        );
      }

      let runningDb = dbRef.current;
      const batchResult = await executeCopyScheduleBatch(plan.toCreate, async (draft) => {
        const created = await insertJadwal(modeRef.current, runningDb, draft);
        runningDb = { ...runningDb, jadwal: [...runningDb.jadwal, created] };
        return created;
      });

      if (batchResult.created.length > 0) {
        persistLocal((prev) => ({ ...prev, jadwal: [...prev.jadwal, ...batchResult.created] }));
      }
      if (batchResult.error) {
        throw batchResult.error instanceof Error
          ? batchResult.error
          : new Error('Sebagian jadwal gagal disalin ke penyimpanan.');
      }

      showToast(
        `${batchResult.created.length} jadwal berhasil disalin ke ${targetDate}${
          plan.skippedConflicts > 0
            ? ` (${plan.skippedConflicts} dilewati karena sudah terdaftar)`
            : ''
        }.`,
        'success'
      );
      return { created: batchResult.created.length, skipped: plan.skippedConflicts };
    },
    [persistLocal, showToast]
  );

  const addPenugasan = useCallback(
    async (input: Omit<Penugasan, 'id'>) => {
      const created = await insertPenugasan(modeRef.current, dbRef.current, input);
      persistLocal((prev) => ({ ...prev, penugasan: [...prev.penugasan, created] }));
      showToast('Penugasan baru berhasil didelegasikan.', 'success');
    },
    [persistLocal, showToast]
  );

  const updatePenugasanStatus = useCallback(
    async (penugasanId: number, statusBaru: PenugasanStatus) => {
      await updatePenugasanStatusInStore(modeRef.current, penugasanId, statusBaru);
      persistLocal((prev) => ({
        ...prev,
        penugasan: prev.penugasan.map((p) =>
          p.id === penugasanId ? { ...p, status: statusBaru } : p
        ),
      }));
      showToast(`Status penugasan diperbarui ke "${statusBaru}".`, 'success');
    },
    [persistLocal, showToast]
  );

  const exportCsv = useCallback(
    (type: 'petugas' | 'jadwal' | 'absensi') => {
      const { content, fileName } = buildCsvContent(dbRef.current, type);
      triggerBrowserDownload(new Blob([content], { type: 'text/csv;charset=utf-8;' }), fileName);
      showToast(`File ${fileName} berhasil diunduh.`, 'success');
    },
    [showToast]
  );

  const exportAccessSyncJson = useCallback(() => {
    const payload = {
      source: 'GENILANGIT_HRIS_WEB',
      exportedAt: new Date().toISOString(),
      data: dbRef.current,
    };
    const fileName = `genilangit_accdb_sync_${getRelativeDateStr(0)}.json`;
    triggerBrowserDownload(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      fileName
    );
    showToast('File JSON sinkronisasi Microsoft Access berhasil diunduh.', 'success');
  }, [showToast]);

  const importAccessJson = useCallback(
    async (rawJsonText: string) => {
      const parsedDb = parseImportedAccessJson(rawJsonText);
      await replaceFullDatasetInStore(modeRef.current, parsedDb);
      setDb(parsedDb);
      setIsEmptyCloud(false);
      showToast(
        `Berhasil mengimpor ${parsedDb.petugas.length} petugas dan ${parsedDb.jadwal.length} jadwal dari snapshot Access.`,
        'success'
      );
    },
    [showToast]
  );

  const seedCloudFromDefault = useCallback(async () => {
    const fresh = createDefaultDatabase();
    await replaceFullDatasetInStore(modeRef.current, fresh);
    setDb(fresh);
    setIsEmptyCloud(false);
    showToast('Data simulasi awal berhasil dimuat ke basis data.', 'success');
  }, [showToast]);

  const resetSimulationData = useCallback(() => {
    requestConfirm({
      title: 'Reset Data ke Kondisi Awal',
      message:
        modeRef.current === 'supabase'
          ? 'Kembalikan seluruh isi tabel Supabase ke data awal dari GENILANGIT_HRIS.accdb?'
          : 'Kembalikan seluruh data lokal browser ke kondisi simulasi awal?',
      confirmLabel: 'Reset Data',
      destructive: true,
      onConfirm: async () => {
        const fresh = createDefaultDatabase();
        await replaceFullDatasetInStore(modeRef.current, fresh);
        setDb(fresh);
        setIsEmptyCloud(false);
        showToast('Seluruh data berhasil dikembalikan ke kondisi simulasi awal.', 'info');
      },
    });
  }, [requestConfirm, showToast]);

  const value = useMemo<HrisContextValue>(
    () => ({
      db,
      lookups,
      todayIso,
      mode,
      isLoading,
      error,
      isEmptyCloud,
      showToast,
      openModal,
      closeModal,
      requestConfirm,
      closeConfirm,
      refreshData,
      addPetugas,
      togglePetugasStatus,
      addJabatan,
      addShift,
      addJadwal,
      deleteJadwal,
      addAbsensi,
      updateAbsensi,
      checkoutAbsensi,
      submitSelfAttendance,
      copySchedulesFromDate,
      addPenugasan,
      updatePenugasanStatus,
      exportCsv,
      exportAccessSyncJson,
      importAccessJson,
      seedCloudFromDefault,
      resetSimulationData,
    }),
    [
      db,
      lookups,
      todayIso,
      mode,
      isLoading,
      error,
      isEmptyCloud,
      showToast,
      openModal,
      closeModal,
      requestConfirm,
      closeConfirm,
      refreshData,
      addPetugas,
      togglePetugasStatus,
      addJabatan,
      addShift,
      addJadwal,
      deleteJadwal,
      addAbsensi,
      updateAbsensi,
      checkoutAbsensi,
      submitSelfAttendance,
      copySchedulesFromDate,
      addPenugasan,
      updatePenugasanStatus,
      exportCsv,
      exportAccessSyncJson,
      importAccessJson,
      seedCloudFromDefault,
      resetSimulationData,
    ]
  );

  const toastValue = useMemo<ToastContextValue>(
    () => ({ toasts, dismissToast }),
    [toasts, dismissToast]
  );

  const overlayValue = useMemo<OverlayContextValue>(
    () => ({ activeModal, preselectedJadwalId, confirmDialog }),
    [activeModal, preselectedJadwalId, confirmDialog]
  );

  return (
    <HrisContext.Provider value={value}>
      <OverlayContext.Provider value={overlayValue}>
        <ToastContext.Provider value={toastValue}>{children}</ToastContext.Provider>
      </OverlayContext.Provider>
    </HrisContext.Provider>
  );
}

export function useHris(): HrisContextValue {
  const ctx = useContext(HrisContext);
  if (!ctx) {
    throw new Error('useHris must be used inside HrisProvider');
  }
  return ctx;
}

export function useToasts(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToasts must be used inside HrisProvider');
  }
  return ctx;
}

export function useHrisOverlay(): OverlayContextValue {
  const ctx = useContext(OverlayContext);
  if (!ctx) {
    throw new Error('useHrisOverlay must be used inside HrisProvider');
  }
  return ctx;
}
