'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { createDefaultDatabase } from '@/data/seed';
import {
  buildCsvContent,
  getRelativeDateStr,
  hasAttendanceForSchedule,
  hasScheduleConflict,
  parseImportedAccessJson,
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
  updatePenugasanStatusInStore,
  updatePetugasStatusInStore,
} from '@/lib/repository';
import type {
  Absensi,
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
  | 'penugasan'
  | 'access-sync';

interface ConfirmState {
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
}

interface HrisContextValue {
  db: HrisDatabase;
  lookups: HrisLookups;
  todayIso: string;
  mode: StorageMode;
  isLoading: boolean;
  error: string | null;
  isEmptyCloud: boolean;
  toasts: ToastItem[];
  activeModal: ActiveModalType;
  preselectedJadwalId: number | null;
  confirmDialog: ConfirmState | null;
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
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
  addPenugasan: (input: Omit<Penugasan, 'id'>) => Promise<void>;
  updatePenugasanStatus: (penugasanId: number, statusBaru: PenugasanStatus) => Promise<void>;
  exportCsv: (type: 'petugas' | 'jadwal' | 'absensi') => void;
  exportAccessSyncJson: () => void;
  importAccessJson: (rawJsonText: string) => Promise<void>;
  seedCloudFromDefault: () => Promise<void>;
  resetSimulationData: () => void;
}

const HrisContext = createContext<HrisContextValue | null>(null);

const EMPTY_DATABASE: HrisDatabase = {
  jabatan: [],
  shift: [],
  petugas: [],
  tugas: [],
  jadwal: [],
  absensi: [],
  penugasan: [],
};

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

  const lookups = useMemo<HrisLookups>(() => {
    return {
      jabatanById: new Map(db.jabatan.map((j) => [j.id, j])),
      shiftById: new Map(db.shift.map((s) => [s.id, s])),
      tugasById: new Map(db.tugas.map((t) => [t.id, t])),
      petugasById: new Map(db.petugas.map((p) => [p.id, p])),
      jadwalById: new Map(db.jadwal.map((j) => [j.id, j])),
      absensiByJadwalId: new Map(db.absensi.map((a) => [a.jadwalId, a])),
    };
  }, [db]);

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
      const msg = err instanceof Error ? err.message : 'Gagal memuat data HRIS.';
      setError(msg);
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
        const msg = err instanceof Error ? err.message : 'Gagal memuat data HRIS.';
        setError(msg);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistLocal = useCallback(
    (updater: (prev: HrisDatabase) => HrisDatabase) => {
      setDb((prev) => {
        const next = updater(prev);
        if (mode === 'local') {
          saveLocalDatabase(next);
        }
        return next;
      });
    },
    [mode]
  );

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
      const created = await insertPetugas(mode, db, input);
      persistLocal((prev) => ({ ...prev, petugas: [...prev.petugas, created] }));
      showToast(`Petugas ${created.nama} berhasil ditambahkan.`, 'success');
    },
    [db, mode, persistLocal, showToast]
  );

  const togglePetugasStatus = useCallback(
    async (petugasId: number) => {
      const target = lookups.petugasById.get(petugasId);
      if (!target) return;
      const nextStatus = target.status === 'Aktif' ? 'Tidak Aktif' : 'Aktif';
      await updatePetugasStatusInStore(mode, petugasId, nextStatus);
      persistLocal((prev) => ({
        ...prev,
        petugas: prev.petugas.map((p) =>
          p.id === petugasId ? { ...p, status: nextStatus } : p
        ),
      }));
      showToast(`Status ${target.nama} diubah menjadi ${nextStatus}.`, 'success');
    },
    [lookups.petugasById, mode, persistLocal, showToast]
  );

  const addJabatan = useCallback(
    async (input: Omit<Jabatan, 'id'>) => {
      const created = await insertJabatan(mode, db, input);
      persistLocal((prev) => ({ ...prev, jabatan: [...prev.jabatan, created] }));
      showToast(`Jabatan ${created.nama} berhasil ditambahkan.`, 'success');
    },
    [db, mode, persistLocal, showToast]
  );

  const addShift = useCallback(
    async (input: Omit<Shift, 'id'>) => {
      const created = await insertShift(mode, db, input);
      persistLocal((prev) => ({ ...prev, shift: [...prev.shift, created] }));
      showToast(`Shift ${created.nama} berhasil ditambahkan.`, 'success');
    },
    [db, mode, persistLocal, showToast]
  );

  const addJadwal = useCallback(
    async (input: Omit<Jadwal, 'id'>) => {
      if (hasScheduleConflict(db.jadwal, input.petugasId, input.tanggal, input.shiftId)) {
        throw new Error(
          'Jadwal bentrok: petugas ini sudah terdaftar pada tanggal dan shift yang sama.'
        );
      }
      const created = await insertJadwal(mode, db, input);
      persistLocal((prev) => ({ ...prev, jadwal: [...prev.jadwal, created] }));
      showToast('Jadwal kerja berhasil dibuat.', 'success');
    },
    [db, mode, persistLocal, showToast]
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
          await removeJadwalInStore(mode, jadwalId);
          persistLocal((prev) => ({
            ...prev,
            jadwal: prev.jadwal.filter((j) => j.id !== jadwalId),
            absensi: prev.absensi.filter((a) => a.jadwalId !== jadwalId),
          }));
          showToast('Jadwal kerja dan absensi terkait telah dihapus.', 'info');
        },
      });
    },
    [mode, persistLocal, requestConfirm, showToast]
  );

  const addAbsensi = useCallback(
    async (input: Omit<Absensi, 'id'>) => {
      if (hasAttendanceForSchedule(db.absensi, input.jadwalId)) {
        throw new Error('Absensi ganda: jadwal ini sudah memiliki catatan kehadiran.');
      }
      const created = await insertAbsensi(mode, db, input);
      persistLocal((prev) => ({ ...prev, absensi: [...prev.absensi, created] }));
      showToast('Catatan absensi berhasil disimpan.', 'success');
    },
    [db, mode, persistLocal, showToast]
  );

  const addPenugasan = useCallback(
    async (input: Omit<Penugasan, 'id'>) => {
      const created = await insertPenugasan(mode, db, input);
      persistLocal((prev) => ({ ...prev, penugasan: [...prev.penugasan, created] }));
      showToast('Penugasan baru berhasil didelegasikan.', 'success');
    },
    [db, mode, persistLocal, showToast]
  );

  const updatePenugasanStatus = useCallback(
    async (penugasanId: number, statusBaru: PenugasanStatus) => {
      await updatePenugasanStatusInStore(mode, penugasanId, statusBaru);
      persistLocal((prev) => ({
        ...prev,
        penugasan: prev.penugasan.map((p) =>
          p.id === penugasanId ? { ...p, status: statusBaru } : p
        ),
      }));
      showToast(`Status penugasan diperbarui ke "${statusBaru}".`, 'success');
    },
    [mode, persistLocal, showToast]
  );

  const exportCsv = useCallback(
    (type: 'petugas' | 'jadwal' | 'absensi') => {
      const { content, fileName } = buildCsvContent(db, type);
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(`File ${fileName} berhasil diunduh.`, 'success');
    },
    [db, showToast]
  );

  const exportAccessSyncJson = useCallback(() => {
    const payload = {
      source: 'GENILANGIT_HRIS_WEB',
      exportedAt: new Date().toISOString(),
      data: db,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `genilangit_accdb_sync_${getRelativeDateStr(0)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('File JSON sinkronisasi Microsoft Access berhasil diunduh.', 'success');
  }, [db, showToast]);

  const importAccessJson = useCallback(
    async (rawJsonText: string) => {
      const parsedDb = parseImportedAccessJson(rawJsonText);
      await replaceFullDatasetInStore(mode, parsedDb);
      setDb(parsedDb);
      setIsEmptyCloud(false);
      showToast(
        `Berhasil mengimpor ${parsedDb.petugas.length} petugas dan ${parsedDb.jadwal.length} jadwal dari snapshot Access.`,
        'success'
      );
    },
    [mode, showToast]
  );

  const seedCloudFromDefault = useCallback(async () => {
    const fresh = createDefaultDatabase();
    await replaceFullDatasetInStore(mode, fresh);
    setDb(fresh);
    setIsEmptyCloud(false);
    showToast('Data simulasi awal berhasil dimuat ke basis data.', 'success');
  }, [mode, showToast]);

  const resetSimulationData = useCallback(() => {
    requestConfirm({
      title: 'Reset Data ke Kondisi Awal',
      message:
        mode === 'supabase'
          ? 'Kembalikan seluruh isi tabel Supabase ke data awal dari GENILANGIT_HRIS.accdb?'
          : 'Kembalikan seluruh data lokal browser ke kondisi simulasi awal?',
      confirmLabel: 'Reset Data',
      destructive: true,
      onConfirm: async () => {
        const fresh = createDefaultDatabase();
        await replaceFullDatasetInStore(mode, fresh);
        setDb(fresh);
        setIsEmptyCloud(false);
        showToast('Seluruh data berhasil dikembalikan ke kondisi simulasi awal.', 'info');
      },
    });
  }, [mode, requestConfirm, showToast]);

  const value = useMemo<HrisContextValue>(
    () => ({
      db,
      lookups,
      todayIso,
      mode,
      isLoading,
      error,
      isEmptyCloud,
      toasts,
      activeModal,
      preselectedJadwalId,
      confirmDialog,
      showToast,
      dismissToast,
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
      toasts,
      activeModal,
      preselectedJadwalId,
      confirmDialog,
      showToast,
      dismissToast,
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
      addPenugasan,
      updatePenugasanStatus,
      exportCsv,
      exportAccessSyncJson,
      importAccessJson,
      seedCloudFromDefault,
      resetSimulationData,
    ]
  );

  return <HrisContext.Provider value={value}>{children}</HrisContext.Provider>;
}

export function useHris(): HrisContextValue {
  const ctx = useContext(HrisContext);
  if (!ctx) {
    throw new Error('useHris must be used inside HrisProvider');
  }
  return ctx;
}
