'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ADMIN_DEFAULT_PASSCODE,
  ADMIN_DEFAULT_USERNAME,
  useAuth,
} from '@/context/AuthContext';
import { useHris } from '@/context/HrisContext';
import { useTheme } from '@/context/ThemeContext';
import { extractPhonePin4, getInitials } from '@/lib/hris-logic';
import { getAvatarToneClass } from '@/components/StatusBadges';
import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  GenilangitPineMark,
  MoonIcon,
  RefreshIcon,
  SearchIcon,
  ShieldLockIcon,
  SunIcon,
  WarningIcon,
} from '@/components/Icons';
import {
  ScenicBackdropLayers,
  ScenicCaptionBar,
  useScenicRotation,
} from '@/components/ScenicBackdrop';
import { GenilangitPlacementMap } from '@/components/GenilangitPlacementMap';

const EMPLOYEE_ALLOWED_PATHS = new Set(['/absensi', '/jadwal', '/penugasan', '/panduan']);

export function LoginGate() {
  const router = useRouter();
  const pathname = usePathname();
  const { lookups, showToast, error: dbError, refreshData } = useHris();
  const { loginAsEmployee, loginAsAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const scenic = useScenicRotation(9000);

  const [activeTab, setActiveTab] = useState<'karyawan' | 'admin'>('karyawan');
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState<number>(lookups.activePetugas[0]?.id ?? 0);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [revealAdminDemo, setRevealAdminDemo] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const adminUsernameRef = useRef<HTMLInputElement | null>(null);

  const filteredStaff = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return lookups.activePetugas;
    return lookups.activePetugas.filter((p) => {
      const jab = lookups.jabatanById.get(p.jabatanId)?.nama.toLowerCase() ?? '';
      return p.nama.toLowerCase().includes(q) || jab.includes(q);
    });
  }, [lookups.activePetugas, lookups.jabatanById, searchText]);

  const effectiveSelectedId = useMemo(() => {
    if (filteredStaff.some((p) => p.id === selectedId)) return selectedId;
    return filteredStaff[0]?.id ?? 0;
  }, [filteredStaff, selectedId]);

  const selectedPetugas = lookups.petugasById.get(effectiveSelectedId);
  const requiredPin4 = extractPhonePin4(selectedPetugas?.hp);

  function handleTabChange(nextTab: 'karyawan' | 'admin') {
    setActiveTab(nextTab);
    setErrorMsg(null);
  }

  function jumpToAdminLogin() {
    setActiveTab('admin');
    setErrorMsg(null);
    window.setTimeout(() => {
      adminUsernameRef.current?.focus();
    }, 50);
  }

  function handleEmployeeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveSelectedId) {
      setErrorMsg('Pilih nama petugas aktif terlebih dahulu.');
      return;
    }
    const res = loginAsEmployee(effectiveSelectedId, pinInput);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    showToast(`Selamat bertugas, ${selectedPetugas?.nama ?? 'Petugas'}.`, 'success');
    if (!EMPLOYEE_ALLOWED_PATHS.has(pathname)) {
      router.replace('/absensi');
    }
  }

  function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = loginAsAdmin(adminUsername, adminPassword);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    showToast('Masuk ke Dashboard & Riwayat Admin SDM.', 'success');
    if (pathname !== '/') {
      router.replace('/');
    }
  }

  return (
    <div className="relative isolate min-h-dvh flex flex-col justify-between bg-[#0B2314] text-[var(--text-primary)] px-3.5 py-4 sm:px-6 sm:py-5">
      <div className="fixed inset-0 -z-10">
        <ScenicBackdropLayers activeIndex={scenic.activeIndex} />
      </div>

      <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 min-h-[44px] rounded-lg bg-[#0B2314]/88 backdrop-blur-md border border-white/15 text-emerald-100 text-xs font-semibold shadow-sm min-w-0">
          <GenilangitPineMark className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="sm:hidden truncate">Genilangit</span>
          <span className="hidden sm:inline truncate">Poncol, Kab. Magetan</span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={jumpToAdminLogin}
            className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-600 text-white border border-emerald-400/40 text-xs font-bold shadow-sm transition-colors"
          >
            <ShieldLockIcon className="w-4 h-4 text-emerald-200 shrink-0" />
            <span>Masuk Admin</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
            className="inline-flex items-center justify-center gap-2 px-2.5 sm:px-3 min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 dark:border-[#528066] bg-white/95 dark:bg-[#102017]/95 backdrop-blur-md text-slate-900 dark:text-[#F1F5F3] hover:bg-white dark:hover:bg-[#162B1F] text-xs font-bold shadow-sm transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <SunIcon className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="hidden sm:inline">Mode Terang</span>
              </>
            ) : (
              <>
                <MoonIcon className="w-4 h-4 text-forest-800 shrink-0" />
                <span className="hidden sm:inline">Mode Gelap</span>
              </>
            )}
          </button>
        </div>
      </div>

      <main
        id="main-content"
        className="max-w-6xl w-full mx-auto my-4 sm:my-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        <div className="lg:col-span-5 space-y-3">
          <section className="bg-white/95 dark:bg-[#102017]/95 backdrop-blur-md rounded-2xl border border-white/70 dark:border-[#2F6143] shadow-2xl overflow-hidden">
            <div className="bg-forest-950 dark:bg-[#123320] border-b border-transparent dark:border-[#2F6143] px-4 py-4 sm:px-6 sm:py-5 text-white flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-forest-800 dark:bg-forest-700 text-emerald-100 flex items-center justify-center shrink-0">
                <GenilangitPineMark className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-extrabold tracking-tight leading-tight">
                  Portal Masuk GENILANGIT HRIS
                </h1>
                <p className="text-xs text-emerald-100 mt-0.5">
                  Wisata Alam Genilangit, Kec. Poncol, Kab. Magetan
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
              <div
                role="tablist"
                aria-label="Pilih peran masuk aplikasi"
                className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#09130D] border border-slate-200 dark:border-[#234230]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'karyawan'}
                  onClick={() => handleTabChange('karyawan')}
                  className={`min-h-[44px] px-2 rounded-lg text-xs font-bold transition-colors ${
                    activeTab === 'karyawan'
                      ? 'bg-white dark:bg-[#162B1F] text-forest-900 dark:text-[#A7F3D0] shadow-xs border border-slate-200 dark:border-[#528066]'
                      : 'text-slate-700 dark:text-[#B7C9BE] hover:text-slate-950 dark:hover:text-[#F1F5F3]'
                  }`}
                >
                  Karyawan (Absensi)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'admin'}
                  onClick={() => handleTabChange('admin')}
                  className={`min-h-[44px] px-2 rounded-lg text-xs font-bold transition-colors ${
                    activeTab === 'admin'
                      ? 'bg-white dark:bg-[#162B1F] text-forest-900 dark:text-[#A7F3D0] shadow-xs border border-slate-200 dark:border-[#528066]'
                      : 'text-slate-700 dark:text-[#B7C9BE] hover:text-slate-950 dark:hover:text-[#F1F5F3]'
                  }`}
                >
                  <span className="sm:hidden">Admin SDM</span>
                  <span className="hidden sm:inline">Admin (Dashboard)</span>
                </button>
              </div>

            {dbError && (
              <div
                role="alert"
                className="bg-rose-50 dark:bg-[#3B0D18] border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-[#FECDD3] px-3.5 py-3 rounded-lg text-xs space-y-2.5"
              >
                <div className="flex items-start gap-2 font-semibold">
                  <WarningIcon className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{dbError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void refreshData()}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold transition-colors"
                >
                  <RefreshIcon className="w-4 h-4" />
                  <span>Muat Ulang Data</span>
                </button>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="bg-rose-50 dark:bg-[#3B0D18] border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-[#FECDD3] px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-start gap-2"
              >
                <WarningIcon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {activeTab === 'karyawan' ? (
              <form onSubmit={handleEmployeeSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-search-staff"
                    className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                  >
                    1. Cari & Pilih Nama Petugas Aktif
                  </label>
                  <div className="relative">
                    <SearchIcon className="w-4 h-4 text-slate-600 dark:text-[#B7C9BE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-search-staff"
                      type="text"
                      value={searchText}
                      onChange={(e) => {
                        setSearchText(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder="Ketik nama atau jabatan..."
                      className="w-full pl-10 pr-3 min-h-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-slate-50 dark:bg-[#09130D] text-base sm:text-xs text-slate-900 dark:text-[#F1F5F3]"
                    />
                  </div>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Daftar petugas aktif"
                  className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-[#234230] divide-y divide-slate-100 dark:divide-[#234230] bg-[#fafbfa] dark:bg-[#09130D]"
                >
                  {filteredStaff.length === 0 ? (
                    <p className="p-4 text-xs text-center text-slate-600 dark:text-[#B7C9BE]">
                      Tidak ada petugas aktif yang cocok dengan pencarian Anda.
                    </p>
                  ) : (
                    filteredStaff.map((p) => {
                      const selected = p.id === effectiveSelectedId;
                      const jab = lookups.jabatanById.get(p.jabatanId)?.nama ?? '-';
                      return (
                        <button
                          key={p.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setSelectedId(p.id);
                            setErrorMsg(null);
                          }}
                          className={`w-full px-3.5 py-2.5 min-h-[48px] flex items-center justify-between gap-3 text-left transition-colors ${
                            selected
                              ? 'bg-emerald-50 dark:bg-[#0A3622] text-slate-950 dark:text-[#F1F5F3]'
                              : 'hover:bg-white dark:hover:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-full font-bold text-[11px] flex items-center justify-center shrink-0 ${getAvatarToneClass(
                                p.jabatanId
                              )}`}
                            >
                              {getInitials(p.nama)}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{p.nama}</p>
                              <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] truncate">
                                {jab}
                              </p>
                            </div>
                          </div>
                          {selected && (
                            <span className="w-6 h-6 rounded-full bg-forest-700 text-white flex items-center justify-center shrink-0">
                              <CheckIcon className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-employee-pin"
                    className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                  >
                    2. PIN Masuk (4 Angka Terakhir No. HP)
                  </label>
                  {requiredPin4 ? (
                    <div className="relative">
                      <input
                        id="login-employee-pin"
                        type={showPin ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={pinInput}
                        onChange={(e) => {
                          setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                          setErrorMsg(null);
                        }}
                        placeholder="4 angka terakhir No. HP"
                        className="w-full pl-3 pr-12 min-h-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#09130D] text-base sm:text-xs font-mono tracking-widest text-slate-900 dark:text-[#F1F5F3]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin((prev) => !prev)}
                        aria-label={showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                        className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-md text-slate-600 dark:text-[#B7C9BE] hover:text-slate-950 dark:hover:text-[#F1F5F3] inline-flex items-center justify-center transition-colors"
                      >
                        {showPin ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                      </button>
                    </div>
                  ) : (
                    <p className="p-3 rounded-lg bg-slate-50 dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] text-xs text-slate-700 dark:text-[#B7C9BE]">
                      Nomor HP petugas ini belum terisi 4 digit pada master data. Masuk dapat dilakukan langsung dengan memilih nama.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!effectiveSelectedId}
                  className="w-full min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  Masuk ke Sesi Absensi Karyawan
                </button>

                <div className="p-3 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] text-[11px] text-slate-600 dark:text-[#B7C9BE] leading-relaxed space-y-1">
                  <div>
                    <strong className="text-slate-900 dark:text-[#F1F5F3]">
                      Contoh Uji Coba:
                    </strong>{' '}
                    Pilih <span className="font-semibold">Budi Santoso</span> (PIN:{' '}
                    <code className="font-mono font-bold text-slate-900 dark:text-[#A7F3D0]">7890</code>
                    ) atau <span className="font-semibold">Siti Rahayu</span> (PIN:{' '}
                    <code className="font-mono font-bold text-slate-900 dark:text-[#A7F3D0]">6789</code>
                    ).
                  </div>
                  <p>
                    Karyawan hanya dapat mencatat kehadiran pribadi dan melihat jadwal/riwayat (tidak dapat mengubah data sistem).
                  </p>
                </div>
              </form>
            ) : (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-admin-username"
                    className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                  >
                    Username Admin *
                  </label>
                  <input
                    ref={adminUsernameRef}
                    id="login-admin-username"
                    type="text"
                    autoComplete="username"
                    required
                    value={adminUsername}
                    onChange={(e) => {
                      setAdminUsername(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="Ketik username admin"
                    className="w-full px-3 min-h-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#09130D] text-base sm:text-xs font-mono text-slate-900 dark:text-[#F1F5F3]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-admin-password"
                    className="block text-xs font-bold text-slate-800 dark:text-[#F1F5F3] mb-1.5"
                  >
                    Password Admin *
                  </label>
                  <div className="relative">
                    <input
                      id="login-admin-password"
                      type={showAdminPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={adminPassword}
                      onChange={(e) => {
                        setAdminPassword(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder="Masukkan password admin"
                      className="w-full pl-3 pr-12 min-h-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#09130D] text-base sm:text-xs font-mono text-slate-900 dark:text-[#F1F5F3]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword((prev) => !prev)}
                      aria-label={
                        showAdminPassword ? 'Sembunyikan password admin' : 'Lihat password admin'
                      }
                      className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-md text-slate-600 dark:text-[#B7C9BE] hover:text-slate-950 dark:hover:text-[#F1F5F3] inline-flex items-center justify-center transition-colors"
                    >
                      {showAdminPassword ? (
                        <EyeOffIcon className="w-4 h-4" />
                      ) : (
                        <EyeIcon className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  Masuk ke Dashboard &amp; Riwayat Admin
                </button>

                <div className="p-3 rounded-lg bg-[#fafbfa] dark:bg-[#162B1F] border border-slate-200 dark:border-[#234230] text-[11px] text-slate-700 dark:text-[#B7C9BE] leading-relaxed space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-slate-900 dark:text-[#F1F5F3]">
                      Akun Simulasi Admin
                    </strong>
                    <button
                      type="button"
                      onClick={() => setRevealAdminDemo((prev) => !prev)}
                      aria-expanded={revealAdminDemo}
                      className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-md bg-white dark:bg-[#102017] hover:bg-slate-100 dark:hover:bg-[#1E3A2A] border border-slate-300 dark:border-[#528066] text-forest-800 dark:text-[#A7F3D0] font-bold transition-colors"
                    >
                      {revealAdminDemo ? (
                        <>
                          <EyeOffIcon className="w-3.5 h-3.5" />
                          <span>Sembunyikan</span>
                        </>
                      ) : (
                        <>
                          <EyeIcon className="w-3.5 h-3.5" />
                          <span>Klik untuk Lihat</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setRevealAdminDemo((prev) => !prev)}
                    className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-md bg-white dark:bg-[#09130D] border border-slate-200 dark:border-[#234230] flex flex-wrap items-center justify-between gap-2 hover:border-forest-600 transition-colors"
                  >
                    <span>
                      Username:{' '}
                      <code className="font-mono font-bold text-slate-900 dark:text-[#A7F3D0]">
                        {revealAdminDemo ? ADMIN_DEFAULT_USERNAME : '•••••'}
                      </code>
                    </span>
                    <span>
                      Password:{' '}
                      <code className="font-mono font-bold text-slate-900 dark:text-[#A7F3D0]">
                        {revealAdminDemo ? ADMIN_DEFAULT_PASSCODE : '••••••••'}
                      </code>
                    </span>
                  </button>

                  {revealAdminDemo && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5">
                      <span>Hanya akun Admin yang berhak mengubah data pegawai, jadwal, &amp; absensi.</span>
                      <button
                        type="button"
                        onClick={() => {
                          setAdminUsername(ADMIN_DEFAULT_USERNAME);
                          setAdminPassword(ADMIN_DEFAULT_PASSCODE);
                          setErrorMsg(null);
                        }}
                        className="w-full sm:w-auto px-3.5 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white font-bold transition-colors shrink-0"
                      >
                        Isi Otomatis
                      </button>
                    </div>
                  )}
                </div>
              </form>
            )}
          </div>
        </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            <Link
              href="/panduan"
              className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-white/95 hover:bg-white text-forest-950 font-bold text-xs shadow-lg border border-white/40 transition-colors"
            >
              Buka Panduan &amp; Cara Pakai
            </Link>
            <a
              href="#peta-penempatan-awal"
              className="lg:hidden inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#0B2314]/88 hover:bg-[#0B2314] text-emerald-100 font-bold text-xs shadow-lg border border-white/25 transition-colors"
            >
              Lihat Peta Pos (7 Lokasi)
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <GenilangitPlacementMap id="peta-penempatan-awal" mode="preview" />
          <ScenicCaptionBar rotation={scenic} variant="full" />
        </div>
      </main>

      <div className="max-w-6xl w-full mx-auto">
        <p className="text-center text-[11px] text-white/95 bg-[#0B2314]/82 backdrop-blur-md border border-white/10 rounded-lg px-3 py-2 leading-relaxed">
          Pilih tab Karyawan untuk absen dan melihat jadwal/riwayat tanpa hak ubah data, atau klik Masuk Admin untuk akses penuh Dashboard &amp; penempatan pos.
        </p>
      </div>
    </div>
  );
}
