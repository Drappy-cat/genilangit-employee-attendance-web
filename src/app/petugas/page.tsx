'use client';

import React, { useMemo, useState } from 'react';
import { useHris } from '@/context/HrisContext';
import { getInitials } from '@/lib/hris-logic';
import { DataViewState, EmptyState } from '@/components/DataViewState';
import { StaffStatusBadge, getAvatarToneClass } from '@/components/StatusBadges';
import { DownloadIcon, PlusIcon, PowerIcon, SearchIcon } from '@/components/Icons';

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
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 border-b border-[#e2e7e2] dark:border-[#234230]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F1F5F3] tracking-tight">
            Manajemen Data Petugas
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] mt-0.5 tabular-nums">
            {lookups.activePetugas.length} petugas aktif dari total {db.petugas.length} personel terdaftar di Wisata Alam Genilangit.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportCsv('petugas')}
            className="bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] px-3.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <DownloadIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC] shrink-0" />
            <span>Unduh Excel (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('petugas')}
            className="bg-forest-700 hover:bg-forest-800 text-white px-3.5 sm:px-4 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <PlusIcon className="w-4 h-4 shrink-0" />
            <span>Tambah Petugas</span>
          </button>
        </div>
      </div>

      <DataViewState>
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#102017] p-3.5 sm:p-4 rounded-xl border border-[#e2e7e2] dark:border-[#234230] flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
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
                placeholder="Cari nama, HP, atau alamat..."
                className="w-full pl-10 pr-4 min-h-[44px] bg-slate-50 dark:bg-[#09130D] border border-slate-300 dark:border-[#528066] rounded-lg text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3] focus:bg-white dark:focus:bg-[#09130D]"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full md:w-auto">
              <div>
                <label htmlFor="filter-jabatan" className="sr-only">
                  Filter berdasarkan jabatan
                </label>
                <select
                  id="filter-jabatan"
                  value={filterJabatan}
                  onChange={(e) => setFilterJabatan(e.target.value)}
                  className="w-full sm:w-auto bg-slate-50 dark:bg-[#09130D] border border-slate-300 dark:border-[#528066] text-slate-900 dark:text-[#F1F5F3] text-base sm:text-xs font-semibold min-h-[44px] px-3 rounded-lg"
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
                  className="w-full sm:w-auto bg-slate-50 dark:bg-[#09130D] border border-slate-300 dark:border-[#528066] text-slate-900 dark:text-[#F1F5F3] text-base sm:text-xs font-semibold min-h-[44px] px-3 rounded-lg"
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
              <>
                <div className="md:hidden divide-y divide-slate-100 dark:divide-[#234230]">
                  {filteredPetugas.map((p) => {
                    const jab = lookups.jabatanById.get(p.jabatanId)?.nama ?? '-';
                    const isActive = p.status === 'Aktif';
                    return (
                      <div key={p.id} className="p-4 space-y-3 text-xs">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${getAvatarToneClass(
                                p.jabatanId
                              )}`}
                            >
                              {getInitials(p.nama)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm truncate">
                                {p.nama}
                              </p>
                              <p className="text-slate-600 dark:text-[#B7C9BE] font-semibold">
                                #{p.id} | {jab}
                              </p>
                            </div>
                          </div>
                          <StaffStatusBadge status={p.status} />
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-slate-700 dark:text-[#B7C9BE] bg-[#fafbfa] dark:bg-[#162B1F] p-2.5 rounded-lg border border-slate-100 dark:border-[#234230]">
                          <div>
                            <span className="text-[11px] block text-slate-600 dark:text-[#B7C9BE]">
                              Kontak & Domisili
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-[#F1F5F3] tabular-nums break-words">
                              {p.hp} | {p.alamat}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] block text-slate-600 dark:text-[#B7C9BE]">
                              Bergabung ({p.jk})
                            </span>
                            <span className="font-mono font-semibold text-slate-900 dark:text-[#F1F5F3] tabular-nums">
                              {p.tgl}
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleToggle(p.id)}
                            aria-label={`Ubah status keaktifan ${p.nama}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-[#528066] text-slate-800 dark:text-[#F1F5F3] hover:bg-slate-100 dark:hover:bg-[#162B1F] font-bold transition-colors"
                          >
                            <PowerIcon className="w-4 h-4" />
                            <span>{isActive ? 'Nonaktifkan' : 'Aktifkan Kembali'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden md:block overflow-x-auto">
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
                                  className={`w-8 h-8 rounded-full font-bold text-[11px] flex items-center justify-center shrink-0 ${getAvatarToneClass(
                                    p.jabatanId
                                  )}`}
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
                              <StaffStatusBadge status={p.status} />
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
                                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 dark:border-[#528066] text-slate-700 dark:text-[#F1F5F3] hover:text-forest-800 dark:hover:text-[#A7F3D0] hover:bg-forest-50 dark:hover:bg-[#162B1F] transition-colors"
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
              </>
            )}
          </div>
        </div>
      </DataViewState>
    </div>
  );
}
