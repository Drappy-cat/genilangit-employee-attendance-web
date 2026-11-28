'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { LogoutIcon, ShieldLockIcon } from '@/components/Icons';

export function AuthRouteGuard({ employeeName }: { employeeName: string }) {
  const { logout } = useAuth();

  return (
    <section
      aria-label="Pembatasan akses halaman"
      className="bg-white dark:bg-[#102017] rounded-xl border border-[#e2e7e2] dark:border-[#234230] p-6 sm:p-8 max-w-xl mx-auto text-center space-y-4 my-4"
    >
      <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A] flex items-center justify-center mx-auto">
        <ShieldLockIcon className="w-6 h-6" />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-[#F1F5F3]">
          Halaman Khusus Admin SDM
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B7C9BE] leading-relaxed">
          Anda sedang masuk sebagai karyawan (<strong className="text-slate-900 dark:text-[#F1F5F3]">{employeeName}</strong>). Akses penuh data kepegawaian, laporan kop, dan sinkronisasi Access hanya tersedia pada sesi Admin SDM.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
        <Link
          href="/absensi"
          className="px-4 min-h-[44px] rounded-lg bg-forest-700 hover:bg-forest-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center transition-colors"
        >
          Kembali ke Absensi Saya
        </Link>
        <button
          type="button"
          onClick={logout}
          className="px-4 min-h-[44px] rounded-lg bg-white dark:bg-[#162B1F] hover:bg-slate-100 dark:hover:bg-[#1E3A2A] text-slate-800 dark:text-[#F1F5F3] border border-slate-300 dark:border-[#528066] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <LogoutIcon className="w-4 h-4" />
          <span>Keluar & Masuk Admin SDM</span>
        </button>
      </div>
    </section>
  );
}
