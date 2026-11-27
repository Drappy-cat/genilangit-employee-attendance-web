import React from 'react';
import { CheckIcon } from '@/components/Icons';
import type { AbsensiStatus, PenugasanStatus, PetugasStatus, PrioritasLevel } from '@/types/hris';

const DIVISION_BADGE_TONES = [
  'bg-emerald-100 text-emerald-900 dark:bg-[#0A3622] dark:text-[#A7F3D0]',
  'bg-sky-100 text-sky-900 dark:bg-[#122647] dark:text-[#BFDBFE]',
  'bg-slate-200 text-slate-900 dark:bg-[#162B1F] dark:text-[#F1F5F3]',
  'bg-forest-100 text-forest-900 dark:bg-[#0A3622] dark:text-[#A7F3D0]',
  'bg-indigo-100 text-indigo-900 dark:bg-[#1E1B4B] dark:text-indigo-200',
  'bg-amber-100 text-amber-900 dark:bg-[#2E1E08] dark:text-[#FDE68A]',
] as const;

export function getAvatarToneClass(jabatanId: number): string {
  const idx = Math.max(0, jabatanId - 1) % DIVISION_BADGE_TONES.length;
  return DIVISION_BADGE_TONES[idx];
}

export function AttendanceStatusBadge({
  status,
  jamMasuk,
}: {
  status: AbsensiStatus;
  jamMasuk?: string;
}) {
  const tone =
    status === 'Hadir'
      ? 'bg-emerald-100 dark:bg-[#0A3622] text-emerald-900 dark:text-[#A7F3D0]'
      : status === 'Izin'
        ? 'bg-blue-100 dark:bg-[#122647] text-blue-900 dark:text-[#BFDBFE]'
        : 'bg-rose-100 dark:bg-[#3B0D18] text-rose-900 dark:text-[#FECDD3]';

  return (
    <span className={`inline-block px-2.5 py-1 rounded font-bold text-[11px] tabular-nums ${tone}`}>
      {status === 'Hadir' && jamMasuk ? `Hadir (${jamMasuk})` : status}
    </span>
  );
}

export function PunctualityText({ value }: { value: 'Tepat Waktu' | 'Terlambat' | '-' }) {
  if (value === 'Terlambat') {
    return <span className="text-rose-800 dark:text-[#FECDD3] font-bold">Terlambat</span>;
  }
  if (value === 'Tepat Waktu') {
    return <span className="text-emerald-800 dark:text-[#A7F3D0] font-bold">Tepat Waktu</span>;
  }
  return <span className="text-slate-600 dark:text-[#B7C9BE]">-</span>;
}

export function PriorityBadge({
  prioritas,
  verbose = false,
}: {
  prioritas?: PrioritasLevel;
  verbose?: boolean;
}) {
  const level = prioritas ?? 'Sedang';
  const tone =
    level === 'Tinggi'
      ? 'bg-rose-100 dark:bg-[#3B0D18] text-rose-900 dark:text-[#FECDD3]'
      : level === 'Sedang'
        ? 'bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A]'
        : 'bg-slate-200 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3]';

  return (
    <span className={`px-2.5 py-1 rounded text-[11px] font-bold ${tone}`}>
      {verbose && level === 'Tinggi' ? 'Prioritas Tinggi' : level}
    </span>
  );
}

export function StaffStatusBadge({ status }: { status: PetugasStatus }) {
  const isActive = status === 'Aktif';
  return (
    <span
      className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
        isActive
          ? 'bg-emerald-100 dark:bg-[#0A3622] text-emerald-900 dark:text-[#A7F3D0]'
          : 'bg-slate-200 dark:bg-[#162B1F] text-slate-800 dark:text-[#B7C9BE]'
      }`}
    >
      {status}
    </span>
  );
}

export function AssignmentStatusBadge({ status }: { status: PenugasanStatus }) {
  if (status === 'Selesai') {
    return (
      <span className="text-emerald-900 dark:text-[#A7F3D0] font-bold text-xs inline-flex items-center gap-1 bg-emerald-100 dark:bg-[#0A3622] px-2.5 py-1.5 rounded-md">
        <CheckIcon className="w-3.5 h-3.5" />
        <span>Tuntas</span>
      </span>
    );
  }
  return (
    <span
      className={`text-[11px] font-bold px-2.5 py-1 rounded ${
        status === 'Sedang Dikerjakan'
          ? 'bg-amber-100 dark:bg-[#2E1E08] text-amber-900 dark:text-[#FDE68A]'
          : 'bg-slate-100 dark:bg-[#162B1F] text-slate-800 dark:text-[#F1F5F3]'
      }`}
    >
      {status}
    </span>
  );
}
