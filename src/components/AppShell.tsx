'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useHris } from '@/context/HrisContext';
import { useTheme } from '@/context/ThemeContext';
import { getInitials, getUnverifiedSchedules } from '@/lib/hris-logic';
import { AuthRouteGuard } from '@/components/AuthRouteGuard';
import {
  BookIcon,
  BriefcaseIcon,
  CalendarIcon,
  ClipboardUserIcon,
  CloseIcon,
  DashboardIcon,
  DatabaseIcon,
  GenilangitPineMark,
  IdCardIcon,
  ListCheckIcon,
  LogoutIcon,
  MenuIcon,
  MoonIcon,
  RefreshIcon,
  ReportDocIcon,
  SidebarCollapseIcon,
  SunIcon,
} from '@/components/Icons';
import { LiveClock } from '@/components/LiveClock';
import { LoginGate } from '@/components/LoginGate';
import { OverlayHosts } from '@/components/OverlayHosts';
import { ToastContainer } from '@/components/ToastContainer';

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | null;
  badgeTone?: string;
}

const OUTPUT_NAV: NavItem[] = [
  { href: '/laporan', label: 'Pusat Laporan', shortLabel: 'Laporan', icon: ReportDocIcon },
  { href: '/panduan', label: 'Cara Pakai & Panduan', shortLabel: 'Panduan', icon: BookIcon },
];

const EMPLOYEE_ALLOWED_PATHS = new Set(['/absensi', '/jadwal', '/penugasan', '/panduan']);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, isReady, logout } = useAuth();
  const { db, lookups, todayIso, mode, openModal, resetSimulationData } = useHris();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const savedCollapsed = window.localStorage.getItem('GENILANGIT_SIDEBAR_COLLAPSED');
    if (savedCollapsed === '1') {
      const t = window.setTimeout(() => setSidebarCollapsed(true), 0);
      return () => window.clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  function toggleSidebarCollapse() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem('GENILANGIT_SIDEBAR_COLLAPSED', next ? '1' : '0');
      return next;
    });
  }

  const unverifiedCount = useMemo(
    () => getUnverifiedSchedules(db.jadwal, db.absensi, todayIso).length,
    [db.absensi, db.jadwal, todayIso]
  );

  const pendingTasksCount = useMemo(
    () => db.penugasan.filter((p) => p.status !== 'Selesai').length,
    [db.penugasan]
  );

  const currentEmployee =
    session?.role === 'karyawan' ? lookups.petugasById.get(session.petugasId) : undefined;

  const myPendingTasksCount = useMemo(() => {
    if (session?.role !== 'karyawan') return 0;
    return db.penugasan.filter(
      (p) => p.petugasId === session.petugasId && p.status !== 'Selesai'
    ).length;
  }, [db.penugasan, session]);

  useEffect(() => {
    if (isReady && session?.role === 'karyawan' && pathname === '/') {
      router.replace('/absensi');
    }
  }, [isReady, pathname, router, session]);

  if (!isReady) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-dvh flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      >
        <div className="bg-white dark:bg-[#102017] border border-[#e2e7e2] dark:border-[#234230] rounded-xl px-6 py-5 text-center space-y-2 max-w-sm w-full">
          <div className="w-10 h-10 rounded-lg bg-forest-950 dark:bg-forest-700 text-white flex items-center justify-center mx-auto">
            <GenilangitPineMark className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F3]">
            Menyiapkan Sesi GENILANGIT HRIS...
          </p>
          <p className="text-xs text-slate-600 dark:text-[#B7C9BE]">
            Memuat data personel dan jadwal operasional.
          </p>
        </div>
      </div>
    );
  }

  if (!session) {
    if (pathname === '/panduan') {
      return (
        <>
          <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
            <header className="sticky top-0 z-20 bg-white dark:bg-[#102017] border-b border-[#e2e7e2] dark:border-[#234230] px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 no-print">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-forest-950 dark:bg-forest-700 text-white flex items-center justify-center shrink-0">
                  <GenilangitPineMark className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                    Panduan GENILANGIT HRIS
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] truncate hidden sm:block">
                    Tata cara penggunaan untuk Karyawan dan Admin SDM
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-pressed={theme === 'dark'}
                  aria-label={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] hover:bg-slate-100 dark:hover:bg-[#1E3A2A] text-xs font-bold transition-colors"
                >
                  {theme === 'dark' ? (
                    <>
                      <SunIcon className="w-4 h-4 text-amber-300" />
                      <span className="hidden sm:inline">Mode Terang</span>
                    </>
                  ) : (
                    <>
                      <MoonIcon className="w-4 h-4 text-forest-800" />
                      <span className="hidden sm:inline">Mode Gelap</span>
                    </>
                  )}
                </button>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center px-3.5 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold transition-colors"
                >
                  Kembali ke Login
                </Link>
              </div>
            </header>

            <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8">
              <div className="max-w-7xl mx-auto">{children}</div>
            </main>
          </div>
          <ToastContainer />
        </>
      );
    }
    return (
      <>
        <LoginGate />
        <ToastContainer />
      </>
    );
  }

  const isAdmin = session.role === 'admin';
  const isRedirectingEmployeeHome = !isAdmin && pathname === '/';
  const isBlockedEmployeeRoute =
    !isAdmin && pathname !== '/' && !EMPLOYEE_ALLOWED_PATHS.has(pathname);

  const primaryNav: NavItem[] = isAdmin
    ? [
        { href: '/', label: 'Dashboard', shortLabel: 'Ringkas', icon: DashboardIcon, badge: null },
        {
          href: '/petugas',
          label: 'Data Petugas',
          shortLabel: 'Petugas',
          icon: IdCardIcon,
          badge: String(lookups.activePetugas.length),
          badgeTone: 'bg-slate-100 text-slate-800 dark:bg-[#162B1F] dark:text-[#F1F5F3]',
        },
        {
          href: '/jabatan-shift',
          label: 'Jabatan & Shift',
          shortLabel: 'Jabatan',
          icon: BriefcaseIcon,
          badge: null,
        },
        {
          href: '/jadwal',
          label: 'Jadwal Kerja',
          shortLabel: 'Jadwal',
          icon: CalendarIcon,
          badge: 'Hari Ini',
          badgeTone: 'bg-emerald-100 text-emerald-900 dark:bg-[#0A3622] dark:text-[#A7F3D0]',
        },
        {
          href: '/absensi',
          label: 'Absensi & Kehadiran',
          shortLabel: 'Absensi',
          icon: ClipboardUserIcon,
          badge: unverifiedCount > 0 ? `${unverifiedCount} Dicek` : null,
          badgeTone: 'bg-amber-100 text-amber-900 dark:bg-[#2E1E08] dark:text-[#FDE68A]',
        },
        {
          href: '/penugasan',
          label: 'Distribusi Penugasan',
          shortLabel: 'Tugas',
          icon: ListCheckIcon,
          badge: String(pendingTasksCount),
          badgeTone: 'bg-rose-100 text-rose-900 dark:bg-[#3B0D18] dark:text-[#FECDD3]',
        },
      ]
    : [
        {
          href: '/absensi',
          label: 'Absensi Saya',
          shortLabel: 'Absensi',
          icon: ClipboardUserIcon,
          badge: 'Hari Ini',
          badgeTone: 'bg-emerald-100 text-emerald-900 dark:bg-[#0A3622] dark:text-[#A7F3D0]',
        },
        {
          href: '/jadwal',
          label: 'Jadwal Saya',
          shortLabel: 'Jadwal',
          icon: CalendarIcon,
          badge: null,
        },
        {
          href: '/penugasan',
          label: 'Tugas Saya',
          shortLabel: 'Tugas',
          icon: ListCheckIcon,
          badge: String(myPendingTasksCount),
          badgeTone: 'bg-rose-100 text-rose-900 dark:bg-[#3B0D18] dark:text-[#FECDD3]',
        },
        {
          href: '/panduan',
          label: 'Cara Pakai',
          shortLabel: 'Panduan',
          icon: BookIcon,
          badge: null,
        },
      ];

  const bottomNavItems = isAdmin
    ? [primaryNav[0], primaryNav[1], primaryNav[3], primaryNav[4], primaryNav[5]]
    : primaryNav;

  const userDisplayName = isAdmin ? 'Admin SDM' : currentEmployee?.nama ?? 'Karyawan';
  const userSubLabel = isAdmin
    ? 'Pengelola Wisata'
    : lookups.jabatanById.get(currentEmployee?.jabatanId ?? 0)?.nama ?? 'Petugas Wisata';
  const userInitials = isAdmin ? 'AD' : getInitials(userDisplayName);

  const renderNavItems = (items: NavItem[], collapsed: boolean) =>
    items.map((item) => {
      const isActive = pathname === item.href;
      const Icon = item.icon;
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileMenuOpen(false)}
          aria-current={isActive ? 'page' : undefined}
          aria-label={item.label}
          title={collapsed ? item.label : undefined}
          className={`w-full flex items-center min-h-[44px] rounded-lg text-sm transition-colors ${
            collapsed ? 'justify-center px-2' : 'gap-3 px-3 py-2'
          } ${
            isActive
              ? 'bg-forest-950 dark:bg-forest-700 text-white font-bold'
              : 'text-slate-700 dark:text-[#F1F5F3] font-semibold hover:bg-[#f4f6f4] dark:hover:bg-[#162B1F] hover:text-slate-950'
          }`}
        >
          <Icon
            className={`w-4 h-4 shrink-0 ${
              isActive ? 'text-emerald-200 dark:text-white' : 'text-slate-600 dark:text-[#B7C9BE]'
            }`}
          />
          {!collapsed && (
            <>
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge !== undefined && item.badge !== null && (
                <span
                  className={`text-[11px] py-0.5 px-2 rounded-md font-bold shrink-0 tabular-nums ${
                    isActive
                      ? 'bg-forest-800 dark:bg-forest-900 text-emerald-100'
                      : (item.badgeTone ?? '')
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </>
          )}
        </Link>
      );
    });

  const renderSidebar = (isMobileDrawer: boolean) => {
    const collapsed = !isMobileDrawer && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#102017]">
        <div
          className={`px-4 py-4 border-b border-[#e2e7e2] dark:border-[#234230] flex items-center ${
            collapsed ? 'justify-center' : 'justify-between gap-3'
          }`}
        >
          <div className={`flex items-center gap-3 min-w-0 ${collapsed ? 'sr-only' : ''}`}>
            <div className="w-9 h-9 rounded-lg bg-forest-950 dark:bg-forest-700 text-white flex items-center justify-center shrink-0">
              <GenilangitPineMark className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-slate-900 dark:text-[#F1F5F3] text-sm leading-tight truncate">
                GENILANGIT HRIS
              </p>
              <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] font-medium truncate">
                {isAdmin ? 'Administrasi SDM Wisata' : 'Portal Absensi Karyawan'}
              </p>
            </div>
          </div>

          {collapsed && (
            <div className="w-9 h-9 rounded-lg bg-forest-950 dark:bg-forest-700 text-white flex items-center justify-center shrink-0">
              <GenilangitPineMark className="w-5 h-5" />
            </div>
          )}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                mobileMenuBtnRef.current?.focus();
              }}
              aria-label="Tutup menu navigasi"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 dark:text-[#F1F5F3] hover:bg-slate-100 dark:hover:bg-[#162B1F]"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          ) : null}
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {!collapsed && (
            <div className="px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-[#B7C9BE] uppercase tracking-wider">
              {isAdmin ? 'Menu Utama' : 'Menu Karyawan'}
            </div>
          )}

          {renderNavItems(primaryNav, collapsed)}

          {isAdmin && (
            <>
              {!collapsed ? (
                <div className="pt-4 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-[#B7C9BE] uppercase tracking-wider">
                  Laporan & Panduan
                </div>
              ) : (
                <div className="my-2 border-t border-[#e2e7e2] dark:border-[#234230]" />
              )}

              {renderNavItems(OUTPUT_NAV, collapsed)}
            </>
          )}
        </nav>

        <div className="p-2.5 border-t border-[#e2e7e2] dark:border-[#234230] bg-[#fafbfa] dark:bg-[#0D1A12] space-y-2 pb-[calc(0.625rem+env(safe-area-inset-bottom))] lg:pb-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openModal('access-sync');
              }}
              aria-label="Sinkronisasi MS Access"
              title={collapsed ? 'Sinkronisasi MS Access' : undefined}
              className={`w-full flex items-center justify-center min-h-[44px] rounded-lg bg-white dark:bg-[#102017] border border-slate-300 dark:border-[#528066] text-slate-800 dark:text-[#F1F5F3] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-xs font-bold transition-colors ${
                collapsed ? 'px-2' : 'gap-2 px-3'
              }`}
            >
              <DatabaseIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC] shrink-0" />
              {!collapsed && <span>Sinkronisasi MS Access</span>}
            </button>
          )}

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              aria-expanded={!sidebarCollapsed}
              aria-label={sidebarCollapsed ? 'Perluas sidebar navigasi' : 'Perkecil sidebar navigasi'}
              className={`w-full flex items-center min-h-[44px] rounded-lg text-slate-700 dark:text-[#B7C9BE] hover:bg-slate-200/70 dark:hover:bg-[#162B1F] text-xs font-semibold transition-colors ${
                collapsed ? 'justify-center px-2' : 'justify-between px-3'
              }`}
            >
              {!collapsed && <span>Tampilan Ringkas</span>}
              <SidebarCollapseIcon
                className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`}
              />
            </button>
          )}

          <div
            className={`flex items-center pt-1 gap-1.5 ${
              collapsed ? 'justify-center flex-col' : 'justify-between px-1'
            }`}
          >
            {!collapsed && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-forest-900 dark:bg-forest-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {userInitials}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                    {userDisplayName}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-[#B7C9BE] truncate">
                    {userSubLabel}
                  </div>
                </div>
              </div>
            )}
            <div className="flex items-center gap-1 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    resetSimulationData();
                  }}
                  aria-label="Reset data ke simulasi default"
                  title="Reset data ke simulasi default"
                  className="text-slate-600 dark:text-[#B7C9BE] hover:text-rose-700 dark:hover:text-[#FECDD3] hover:bg-white dark:hover:bg-[#162B1F] rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                >
                  <RefreshIcon className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                aria-label="Keluar dari sesi login"
                title="Keluar dari sesi login"
                className="text-slate-600 dark:text-[#B7C9BE] hover:text-rose-700 dark:hover:text-[#FECDD3] hover:bg-white dark:hover:bg-[#162B1F] rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
              >
                <LogoutIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <a href="#main-content" className="skip-link no-print">
        Lewati ke konten utama
      </a>

      <div className="flex flex-1 min-w-0">
        <aside
          className={`hidden lg:block border-r border-[#e2e7e2] dark:border-[#234230] bg-white dark:bg-[#102017] shrink-0 transition-[width] duration-200 no-print ${
            sidebarCollapsed ? 'w-[76px]' : 'w-64'
          }`}
        >
          <div className="sticky top-0 h-screen">{renderSidebar(false)}</div>
        </aside>

        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 lg:hidden bg-slate-950/65 flex no-print"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                setMobileMenuOpen(false);
                mobileMenuBtnRef.current?.focus();
              }
            }}
          >
            <aside id="mobile-nav-drawer" className="w-72 max-w-[85vw] h-full shadow-2xl">
              {renderSidebar(true)}
            </aside>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-20 bg-white dark:bg-[#102017] border-b border-[#e2e7e2] dark:border-[#234230] px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-3 no-print">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                ref={mobileMenuBtnRef}
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label="Buka menu navigasi"
                className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-lg bg-forest-950 dark:bg-forest-700 text-white text-xs font-bold shrink-0"
              >
                <MenuIcon className="w-4 h-4" />
                <span>Menu</span>
              </button>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                  <span className="sm:hidden">Genilangit</span>
                  <span className="hidden sm:inline">Wisata Alam Genilangit</span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] truncate hidden sm:block">
                  {isAdmin
                    ? 'Mode Admin SDM | Kec. Poncol, Kab. Magetan'
                    : `Sesi Karyawan: ${userDisplayName}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <LiveClock />

              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={theme === 'dark'}
                aria-label={
                  theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'
                }
                title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] hover:bg-slate-100 dark:hover:bg-[#1E3A2A] text-xs font-bold transition-colors"
              >
                {theme === 'dark' ? (
                  <>
                    <SunIcon className="w-4 h-4 text-amber-300" />
                    <span className="hidden md:inline">Mode Terang</span>
                  </>
                ) : (
                  <>
                    <MoonIcon className="w-4 h-4 text-forest-800" />
                    <span className="hidden md:inline">Mode Gelap</span>
                  </>
                )}
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openModal('access-sync')}
                  aria-label={
                    mode === 'supabase'
                      ? 'Sinkronisasi Supabase Cloud dan Access'
                      : 'Sinkronisasi Penyimpanan Lokal dan Access'
                  }
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] min-w-[44px] rounded-lg text-xs font-bold border transition-colors ${
                    mode === 'supabase'
                      ? 'bg-emerald-50 text-forest-900 border-emerald-300 hover:bg-emerald-100 dark:bg-[#0A3622] dark:text-[#A7F3D0] dark:border-[#528066]'
                      : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100 dark:bg-[#162B1F] dark:text-[#F1F5F3] dark:border-[#528066] dark:hover:bg-[#1E3A2A]'
                  }`}
                >
                  <DatabaseIcon className="w-3.5 h-3.5 sm:hidden shrink-0" />
                  <span className="sm:hidden">{mode === 'supabase' ? 'Cloud' : 'Lokal'}</span>
                  <span className="hidden sm:inline">
                    {mode === 'supabase' ? 'Server Cloud' : 'Penyimpanan Lokal'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={logout}
                aria-label="Keluar atau ganti akun"
                title="Keluar atau ganti akun"
                className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] hover:bg-rose-50 dark:hover:bg-[#3B0D18] hover:text-rose-800 dark:hover:text-[#FECDD3] text-xs font-bold transition-colors"
              >
                <LogoutIcon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8 pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-8"
          >
            <div className="max-w-7xl mx-auto">
              {isRedirectingEmployeeHome ? (
                <div
                  role="status"
                  className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] p-6 text-center text-xs font-semibold text-slate-600 dark:text-[#B7C9BE]"
                >
                  Membuka Portal Absensi Karyawan...
                </div>
              ) : isBlockedEmployeeRoute ? (
                <AuthRouteGuard employeeName={userDisplayName} />
              ) : (
                children
              )}
            </div>
          </main>
        </div>
      </div>

      <nav
        aria-label="Navigasi cepat mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#102017]/95 backdrop-blur-sm border-t border-[#e2e7e2] dark:border-[#234230] pb-[env(safe-area-inset-bottom)] no-print"
      >
        <div className={`grid ${isAdmin ? 'grid-cols-5' : 'grid-cols-4'}`}>
          {bottomNavItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            const showDotCount = isAdmin && item.href === '/absensi' && unverifiedCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[54px] px-1 py-1.5 text-[11px] font-bold transition-colors ${
                  isActive
                    ? 'text-forest-800 dark:text-[#86EFAC]'
                    : 'text-slate-600 dark:text-[#B7C9BE] hover:text-slate-900 dark:hover:text-[#F1F5F3]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-forest-700 dark:bg-[#4ADE80]"
                  />
                )}
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {showDotCount && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-700 text-white text-[10px] leading-4 font-extrabold text-center tabular-nums">
                      {unverifiedCount}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <OverlayHosts />
      <ToastContainer />
    </>
  );
}
