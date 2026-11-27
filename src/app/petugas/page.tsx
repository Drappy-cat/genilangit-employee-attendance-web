'use client';

import React, { useMemo, useState } from 'react';
import { useHris } from '@/context/HrisContext';
import { getInitials } from '@/lib/hris-logic';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { DownloadIcon, PlusIcon, PowerIcon, SearchIcon } from '@/components/Icons';

const DIVISION_BADGE_TONES = [
  'bg-emerald-100 text-emerald-900 dark:bg-[#0A3622] dark:text-[#A7F3D0]',
  'bg-sky-100 text-sky-900 dark:bg-[#122647] dark:text-[#BFDBFE]',
  'bg-slate-200 text-slate-900 dark:bg-[#162B1F] dark:text-[#F1F5F3]',
  'bg-forest-100 text-forest-900 dark:bg-[#0A3622] dark:text-[#A7F3D0]',
  'bg-indigo-100 text-indigo-900 dark:bg-[#1E1B4B] dark:text-indigo-200',
  'bg-amber-100 text-amber-900 dark:bg-[#2E1E08] dark:text-[#FDE68A]',
];

export default function PetugasPage() {
  const { db, lookups, openModal, togglePetugasStatus, exportCsv, showToast } = useHris();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterJabatan, setFilterJabatan] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filteredPetugas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.petugas.filter((p) => {
      const matchQ =
        !q ||
        p.nama.toLowerCase().includes(q) ||
        p.hp.toLowerCase().includes(q) ||
        p.alamat.toLowerCase().includes(q);
      const matchJab = filterJabatan ? p.jabatanId === Number(filterJabatan) : true;
      const matchStat = filterStatus ? p.status === filterStatus : true;
      return matchQ && matchJab && matchStat;
    });
  }, [db.petugas, filterJabatan, filterStatus, searchQuery]);

  const activeCount = useMemo(
    () => db.petugas.filter((p) => p.status === 'Aktif').length,
    [db.petugas]
  );

  async function handleToggle(petugasId: number) {
    setBusyId(petugasId);
    try {
      await togglePetugasStatus(petugasId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah status petugas.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230]">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            Manajemen Data Petugas
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5 tabular-nums">
            {activeCount} petugas aktif dari total {db.petugas.length} personel terdaftar di Wisata Alam Genilangit.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportCsv('petugas')}
            className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <DownloadIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC]" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('petugas')}
            className="bg-forest-700 hover:bg-forest-800 text-white px-4 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Tambah Petugas Baru</span>
          </button>
        </div>
      </div>

      <DataViewState>
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#102017] p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative w-full md:w-80">
              <label htmlFor="search-petugas" className="sr-only">
                Cari nama petugas, nomor HP, atau alamat
              </label>
              <SearchIcon className="w-4 h-4 text-slate-600 dark:text-[#B7C9BE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="search-petugas"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama petugas, HP, atau alamat..."
                className="w-full pl-10 pr-4 min-h-[44px] bg-slate-50 dark:bg-[#09130D] border border-slate-300 dark:border-[#528066] rounded-lg text-xs text-slate-900 dark:text-[#F1F5F3] focus:bg-white dark:focus:bg-[#09130D]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label htmlFor="filter-jabatan" className="sr-only">
                  Filter berdasarkan jabatan
                </label>
                <select
                  id="filter-jabatan"
                  value={filterJabatan}
                  onChange={(e) => setFilterJabatan(e.target.value)}
                  className="bg-slate-50 dark:bg-[#09130D] border border-slate-300 dark:border-[#528066] text-slate-900 dark:text-[#F1F5F3] text-xs font-semibold min-h-[44px] px-3 rounded-lg"
                >
                  <option value="">Semua Jabatan</option>
                  {db.jabatan.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filter-status" className="sr-only">
                  Filter berdasarkan status aktif
                </label>
                <select
                  id="filter-status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-slate-50 dark:bg-[#09130D] border border-slate-300 dark:border-[#528066] text-slate-900 dark:text-[#F1F5F3] text-xs font-semibold min-h-[44px] px-3 rounded-lg"
                >
                  <option value="">Semua Status</option>
                  <option value="Aktif">Aktif</option>
                  <option value="Tidak Aktif">Tidak Aktif</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] overflow-hidden">
            {filteredPetugas.length === 0 ? (
              <EmptyState
                title="Tidak Ada Petugas yang Cocok"
                description="Coba ubah kata kunci pencarian atau setel ulang filter jabatan dan status."
                actionLabel={
                  searchQuery || filterJabatan || filterStatus ? 'Setel Ulang Filter' : undefined
                }
                onAction={() => {
                  setSearchQuery('');
                  setFilterJabatan('');
                  setFilterStatus('');
                }}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-[#162B1F] text-slate-700 dark:text-[#B7C9BE] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-[#234230]">
                    <tr>
                      <th className="py-3.5 px-4">ID</th>
                      <th className="py-3.5 px-4">Nama Lengkap & Kontak</th>
                      <th className="py-3.5 px-4">Jenis Kelamin</th>
                      <th className="py-3.5 px-4">Jabatan</th>
                      <th className="py-3.5 px-4">Tgl Bergabung</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#234230]">
                    {filteredPetugas.map((p) => {
                      const jab = lookups.jabatanById.get(p.jabatanId)?.nama ?? '-';
                      const isActive = p.status === 'Aktif';
                      const avatarTone =
                        DIVISION_BADGE_TONES[(p.jabatanId - 1) % DIVISION_BADGE_TONES.length];
                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-slate-50 dark:hover:bg-[#162B1F]/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-[#B7C9BE] font-bold tabular-nums">
                            {p.id}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-8 h-8 rounded-full font-bold text-[11px] flex items-center justify-center shrink-0 ${avatarTone}`}
                              >
                                {getInitials(p.nama)}
                              </span>
                              <div>
                                <div className="font-bold text-slate-900 dark:text-[#F1F5F3]">
                                  {p.nama}
                                </div>
                                <div className="text-xs text-slate-600 dark:text-[#B7C9BE] mt-0.5 tabular-nums">
                                  {p.hp} | {p.alamat}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 dark:text-[#B7C9BE]">
                            {p.jk}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-[#F1F5F3]">
                            {jab}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 dark:text-[#B7C9BE] font-mono tabular-nums">
                            {p.tgl}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                isActive
                                  ? 'bg-emerald-100 dark:bg-[#0A3622] text-emerald-900 dark:text-[#A7F3D0]'
                                  : 'bg-slate-200 dark:bg-[#162B1F] text-slate-800 dark:text-[#B7C9BE]'
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => void handleToggle(p.id)}
                              aria-label={`Ubah status keaktifan ${p.nama}`}
                              title={
                                isActive
                                  ? 'Nonaktifkan petugas'
                                  : 'Aktifkan kembali petugas'
                              }
                              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 dark:border-[#528066] text-slate-700 dark:text-[#F1F5F3] hover:text-forest-800 dark:hover:text-[#A7F3D0] hover:bg-forest-50 dark:hover:bg-[#162B1F] transition-colors"
                            >
                              <PowerIcon className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </DataViewState>
    </div>
  );
}
