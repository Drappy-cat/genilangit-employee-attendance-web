'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useHris } from '@/context/HrisContext';
import { useTheme } from '@/context/ThemeContext';
import { getUnverifiedSchedules } from '@/lib/hris-logic';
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
  MenuIcon,
  MoonIcon,
  RefreshIcon,
  ReportDocIcon,
  SidebarCollapseIcon,
  SunIcon,
} from '@/components/Icons';
import { ToastContainer } from '@/components/ToastContainer';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AllModals } from '@/components/AllModals';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { db, todayIso, mode, openModal, resetSimulationData } = useHris();
  const { theme, toggleTheme } = useTheme();
  const [clockText, setClockText] = useState<string>('');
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
    const updateClock = () => {
      const now = new Date();
      const formatted = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      setClockText(`${formatted} WIB`);
    };
    const initialTimer = window.setTimeout(updateClock, 0);
    const timer = window.setInterval(updateClock, 15000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
    };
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

  const activePetugasCount = db.petugas.filter((p) => p.status === 'Aktif').length;
  const unverifiedCount = getUnverifiedSchedules(db.jadwal, db.absensi, todayIso).length;
  const pendingTasksCount = db.penugasan.filter((p) => p.status !== 'Selesai').length;

  const primaryNav = [
    { href: '/', label: 'Dashboard', icon: DashboardIcon, badge: null as string | null, badgeTone: '' },
    {
      href: '/petugas',
      label: 'Data Petugas',
      icon: IdCardIcon,
      badge: String(activePetugasCount),
      badgeTone: 'bg-slate-100 text-slate-800 dark:bg-[#162B1F] dark:text-[#F1F5F3]',
    },
    { href: '/jabatan-shift', label: 'Jabatan & Shift', icon: BriefcaseIcon, badge: null, badgeTone: '' },
    {
      href: '/jadwal',
      label: 'Jadwal Kerja',
      icon: CalendarIcon,
      badge: 'Hari Ini',
      badgeTone: 'bg-emerald-100 text-emerald-900 dark:bg-[#0A3622] dark:text-[#A7F3D0]',
    },
    {
      href: '/absensi',
      label: 'Absensi & Kehadiran',
      icon: ClipboardUserIcon,
      badge: `${unverifiedCount} Verif`,
      badgeTone: 'bg-amber-100 text-amber-900 dark:bg-[#2E1E08] dark:text-[#FDE68A]',
    },
    {
      href: '/penugasan',
      label: 'Distribusi Penugasan',
      icon: ListCheckIcon,
      badge: String(pendingTasksCount),
      badgeTone: 'bg-rose-100 text-rose-900 dark:bg-[#3B0D18] dark:text-[#FECDD3]',
    },
  ];

  const outputNav = [
    { href: '/laporan', label: 'Pusat Laporan', icon: ReportDocIcon },
    { href: '/panduan', label: 'Panduan & Access', icon: BookIcon },
  ];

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
                Administrasi SDM Wisata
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
              Menu Utama
            </div>
          )}

          {primaryNav.map((item) => {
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
                    {item.badge !== null && (
                      <span
                        className={`text-[11px] py-0.5 px-2 rounded-md font-bold shrink-0 tabular-nums ${
                          isActive
                            ? 'bg-forest-800 dark:bg-forest-900 text-emerald-100'
                            : item.badgeTone
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </Link>
            );
          })}

          {!collapsed ? (
            <div className="pt-4 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-[#B7C9BE] uppercase tracking-wider">
              Output & Integrasi
            </div>
          ) : (
            <div className="my-2 border-t border-[#e2e7e2] dark:border-[#234230]" />
          )}

          {outputNav.map((item) => {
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
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-[#e2e7e2] dark:border-[#234230] bg-[#fafbfa] dark:bg-[#0D1A12] space-y-2">
          <button
            type="button"
            onClick={() => openModal('access-sync')}
            aria-label="Sinkronisasi MS Access"
            title={collapsed ? 'Sinkronisasi MS Access' : undefined}
            className={`w-full flex items-center justify-center min-h-[44px] rounded-lg bg-white dark:bg-[#102017] border border-slate-300 dark:border-[#528066] text-slate-800 dark:text-[#F1F5F3] hover:bg-slate-100 dark:hover:bg-[#162B1F] text-xs font-bold transition-colors ${
              collapsed ? 'px-2' : 'gap-2 px-3'
            }`}
          >
            <DatabaseIcon className="w-4 h-4 text-forest-800 dark:text-[#86EFAC] shrink-0" />
            {!collapsed && <span>Sinkronisasi MS Access</span>}
          </button>

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              aria-expanded={!sidebarCollapsed}
              aria-label={sidebarCollapsed ? 'Perluas sidebar navigasi' : 'Perkecil sidebar navigasi'}
              className={`w-full flex items-center min-h-[40px] rounded-lg text-slate-700 dark:text-[#B7C9BE] hover:bg-slate-200/70 dark:hover:bg-[#162B1F] text-xs font-semibold transition-colors ${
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
            className={`flex items-center pt-1 ${
              collapsed ? 'justify-center' : 'justify-between px-1'
            }`}
          >
            {!collapsed && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-forest-900 dark:bg-forest-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  AD
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                    Admin SDM
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-[#B7C9BE] truncate">
                    Pengelola Wisata
                  </div>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={resetSimulationData}
              aria-label="Reset data ke simulasi default"
              title="Reset data ke simulasi default"
              className="text-slate-600 dark:text-[#B7C9BE] hover:text-rose-700 dark:hover:text-[#FECDD3] hover:bg-white dark:hover:bg-[#162B1F] rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
            >
              <RefreshIcon className="w-4 h-4" />
            </button>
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
          <header className="sticky top-0 z-20 bg-white dark:bg-[#102017] border-b border-[#e2e7e2] dark:border-[#234230] px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                ref={mobileMenuBtnRef}
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label="Buka menu navigasi"
                className="lg:hidden inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg bg-forest-950 dark:bg-forest-700 text-white text-xs font-bold shrink-0"
              >
                <MenuIcon className="w-4 h-4" />
                <span>Menu</span>
              </button>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-[#F1F5F3] truncate">
                  Wisata Alam Genilangit
                </p>
                <p className="text-[11px] text-slate-600 dark:text-[#B7C9BE] truncate hidden sm:block">
                  Kecamatan Poncol, Kabupaten Magetan, Jawa Timur
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {clockText && (
                <span className="hidden md:inline text-xs font-medium text-slate-700 dark:text-[#B7C9BE] tabular-nums mr-1">
                  {clockText}
                </span>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={theme === 'dark'}
                aria-label={
                  theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'
                }
                title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] min-w-[44px] rounded-lg border border-slate-300 dark:border-[#528066] bg-white dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3] hover:bg-slate-100 dark:hover:bg-[#1E3A2A] text-xs font-bold transition-colors"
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

              <button
                type="button"
                onClick={() => openModal('access-sync')}
                className={`px-2.5 sm:px-3 min-h-[38px] rounded-lg text-xs font-bold border transition-colors ${
                  mode === 'supabase'
                    ? 'bg-emerald-50 text-forest-900 border-emerald-300 hover:bg-emerald-100 dark:bg-[#0A3622] dark:text-[#A7F3D0] dark:border-[#528066]'
                    : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100 dark:bg-[#162B1F] dark:text-[#F1F5F3] dark:border-[#528066] dark:hover:bg-[#1E3A2A]'
                }`}
              >
                {mode === 'supabase' ? 'Supabase Cloud' : 'Lokal (Browser)'}
              </button>
            </div>
          </header>

          <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">{children}</div>
          </main>
        </div>
      </div>

      <AllModals />
      <ConfirmDialog />
      <ToastContainer />
    </>
  );
}
