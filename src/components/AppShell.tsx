'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useHris } from '@/context/HrisContext';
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
  RefreshIcon,
  ReportDocIcon,
} from '@/components/Icons';
import { ToastContainer } from '@/components/ToastContainer';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AllModals } from '@/components/AllModals';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { db, todayIso, mode, openModal, resetSimulationData } = useHris();
  const [clockText, setClockText] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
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
      badgeTone: 'bg-slate-100 text-slate-800',
    },
    { href: '/jabatan-shift', label: 'Jabatan & Shift', icon: BriefcaseIcon, badge: null, badgeTone: '' },
    {
      href: '/jadwal',
      label: 'Jadwal Kerja',
      icon: CalendarIcon,
      badge: 'Hari Ini',
      badgeTone: 'bg-emerald-100 text-emerald-900',
    },
    {
      href: '/absensi',
      label: 'Absensi & Kehadiran',
      icon: ClipboardUserIcon,
      badge: `${unverifiedCount} Verif`,
      badgeTone: 'bg-amber-100 text-amber-900',
    },
    {
      href: '/penugasan',
      label: 'Distribusi Penugasan',
      icon: ListCheckIcon,
      badge: String(pendingTasksCount),
      badgeTone: 'bg-rose-100 text-rose-900',
    },
  ];

  const outputNav = [
    { href: '/laporan', label: 'Pusat Laporan', icon: ReportDocIcon },
    { href: '/panduan', label: 'Panduan & Sinkron Access', icon: BookIcon },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-forest-950 text-white flex items-center justify-center shrink-0">
            <GenilangitPineMark className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-sm leading-tight truncate">
              GENILANGIT HRIS
            </p>
            <p className="text-xs text-slate-600 font-medium truncate">
              Administrasi SDM Wisata
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            mobileMenuBtnRef.current?.focus();
          }}
          aria-label="Tutup menu navigasi"
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
        >
          <CloseIcon className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 p-3 space-y-1 overflow-y-auto">
        <div className="px-3 py-2 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
          Menu Utama
        </div>

        {primaryNav.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-forest-50 text-forest-900 font-bold border-l-4 border-forest-800'
                  : 'text-slate-700 font-semibold hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-forest-800' : 'text-slate-600'
                }`}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge !== null && (
                <span
                  className={`text-[11px] py-0.5 px-2 rounded-full font-bold shrink-0 ${item.badgeTone}`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        <div className="pt-4 px-3 py-2 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
          Output & Cetak
        </div>

        {outputNav.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-forest-50 text-forest-900 font-bold border-l-4 border-forest-800'
                  : 'text-slate-700 font-semibold hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-forest-800' : 'text-slate-600'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 bg-slate-50 space-y-2">
        <button
          type="button"
          onClick={() => openModal('access-sync')}
          className="w-full flex items-center justify-center gap-2 px-3 min-h-[44px] rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 text-xs font-bold transition-colors"
        >
          <DatabaseIcon className="w-4 h-4 text-forest-800" />
          <span>Sinkronisasi MS Access</span>
        </button>

        <div className="flex items-center justify-between px-1 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-forest-800 text-white flex items-center justify-center font-bold text-xs shrink-0">
              AD
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">Admin SDM</div>
              <div className="text-[11px] text-slate-600 truncate">Pengelola Wisata</div>
            </div>
          </div>
          <button
            type="button"
            onClick={resetSimulationData}
            aria-label="Reset data ke simulasi default"
            title="Reset data ke simulasi default"
            className="text-slate-600 hover:text-rose-700 hover:bg-white rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
          >
            <RefreshIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <a href="#main-content" className="skip-link no-print">
        Lewati ke konten utama
      </a>

      <header className="bg-forest-950 text-white text-xs py-2 px-4 flex flex-wrap justify-between items-center gap-2 no-print">
        <div className="flex items-center gap-2.5">
          <button
            ref={mobileMenuBtnRef}
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label="Buka menu navigasi"
            className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[40px] rounded bg-forest-900 border border-forest-700 text-white font-bold"
          >
            <MenuIcon className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <span className="font-semibold tracking-wide">
            GENILANGIT HRIS v1.0 | Wisata Alam Genilangit, Poncol, Magetan
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {clockText && <span className="text-emerald-200 font-medium">{clockText}</span>}
          <button
            type="button"
            onClick={() => openModal('access-sync')}
            className="bg-forest-900 hover:bg-forest-800 text-emerald-100 px-2.5 py-1 rounded text-[11px] font-bold border border-forest-700 transition-colors"
          >
            {mode === 'supabase' ? 'Basis Data: Supabase Cloud' : 'Basis Data: Lokal (Browser)'}
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-w-0">
        <aside className="hidden lg:block w-64 border-r border-slate-200 shrink-0 no-print">
          <div className="sticky top-0 h-[calc(100vh-40px)]">{sidebarContent}</div>
        </aside>

        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 lg:hidden bg-slate-950/55 flex no-print"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                setMobileMenuOpen(false);
                mobileMenuBtnRef.current?.focus();
              }
            }}
          >
            <aside id="mobile-nav-drawer" className="w-72 max-w-[85vw] h-full shadow-2xl">
              {sidebarContent}
            </aside>
          </div>
        )}

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      <AllModals />
      <ConfirmDialog />
      <ToastContainer />
    </>
  );
}
