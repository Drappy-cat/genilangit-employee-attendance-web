'use client';

import React, { memo, useEffect, useRef, useState } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { useTheme } from '@/context/ThemeContext';
import type { Absensi, Jabatan, Jadwal, Petugas } from '@/types/hris';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend
);

const LIGHT_DIVISION_COLORS = [
  '#0F381E',
  '#15803D',
  '#0369A1',
  '#4338CA',
  '#B45309',
  '#BE123C',
  '#0F766E',
  '#6D28D9',
];

const DARK_DIVISION_COLORS = [
  '#16a34a',
  '#4ade80',
  '#38bdf8',
  '#818cf8',
  '#fbbf24',
  '#fb7185',
  '#2dd4bf',
  '#a78bfa',
];

function useIsCompactViewport(): boolean {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setCompact(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  return compact;
}

export const AttendanceChart = memo(function AttendanceChart({
  absensi,
  jadwal,
}: {
  absensi: Absensi[];
  jadwal: Jadwal[];
}) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isDark = theme === 'dark';
    let hadirCount = 0;
    let izinCount = 0;
    let sakitCount = 0;
    const recordedIds = new Set<number>();

    for (const a of absensi) {
      recordedIds.add(a.jadwalId);
      if (a.status === 'Hadir') hadirCount++;
      else if (a.status === 'Izin') izinCount++;
      else sakitCount++;
    }
    const belumCount = jadwal.filter((j) => !recordedIds.has(j.id)).length;

    const bgColors = isDark
      ? ['#22c55e', '#60a5fa', '#fb7185', '#fbbf24']
      : ['#15803d', '#1d4ed8', '#be123c', '#b45309'];
    const borderColors = isDark
      ? ['#16a34a', '#3b82f6', '#f43f5e', '#f59e0b']
      : ['#14532d', '#1e40af', '#9f1239', '#92400e'];

    const existing = instanceRef.current;
    if (existing) {
      const ds = existing.data.datasets[0];
      ds.data = [hadirCount, izinCount, sakitCount, belumCount];
      ds.backgroundColor = bgColors;
      ds.borderColor = borderColors;
      existing.options = {
        ...existing.options,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: isDark ? '#09130d' : '#0f172a',
            borderColor: isDark ? '#528066' : 'transparent',
            borderWidth: isDark ? 1 : 0,
            padding: 10,
            cornerRadius: 6,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: isDark ? '#B7C9BE' : '#334155',
              font: { size: 11 },
            },
            grid: { color: isDark ? '#234230' : '#e2e7e2' },
          },
          x: {
            grid: { display: false },
            ticks: {
              color: isDark ? '#F1F5F3' : '#0f172a',
              font: { weight: 'bold', size: 11 },
            },
          },
        },
      };
      existing.update('none');
      return;
    }

    instanceRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Hadir', 'Izin', 'Sakit', 'Belum Absen'],
        datasets: [
          {
            label: 'Jumlah Jadwal',
            data: [hadirCount, izinCount, sakitCount, belumCount],
            backgroundColor: bgColors,
            borderColor: borderColors,
            borderWidth: 1,
            borderRadius: 6,
            maxBarThickness: 48,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: isDark ? '#09130d' : '#0f172a',
            borderColor: isDark ? '#528066' : 'transparent',
            borderWidth: isDark ? 1 : 0,
            padding: 10,
            cornerRadius: 6,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: isDark ? '#B7C9BE' : '#334155',
              font: { size: 11 },
            },
            grid: { color: isDark ? '#234230' : '#e2e7e2' },
          },
          x: {
            grid: { display: false },
            ticks: {
              color: isDark ? '#F1F5F3' : '#0f172a',
              font: { weight: 'bold', size: 11 },
            },
          },
        },
      },
    });
  }, [absensi, jadwal, theme]);

  useEffect(() => {
    return () => {
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative h-60 sm:h-64 w-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Grafik batang jumlah jadwal berdasarkan status Hadir, Izin, Sakit, dan Belum Absen"
      />
    </div>
  );
});

export const DivisionChart = memo(function DivisionChart({
  jabatan,
  petugas,
}: {
  jabatan: Jabatan[];
  petugas: Petugas[];
}) {
  const { theme } = useTheme();
  const isCompact = useIsCompactViewport();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isDark = theme === 'dark';
    const countsByJabatan = new Map<number, number>();
    for (const p of petugas) {
      if (p.status === 'Aktif') {
        countsByJabatan.set(p.jabatanId, (countsByJabatan.get(p.jabatanId) ?? 0) + 1);
      }
    }

    const labels = jabatan.map((j) => j.nama);
    const counts = jabatan.map((j) => countsByJabatan.get(j.id) ?? 0);
    const palette = isDark ? DARK_DIVISION_COLORS : LIGHT_DIVISION_COLORS;
    const backgroundColors = labels.map((_, idx) => palette[idx % palette.length]);
    const borderColor = isDark ? '#102017' : '#ffffff';

    const existing = instanceRef.current;
    if (existing) {
      existing.data.labels = labels;
      existing.data.datasets[0].data = counts;
      existing.data.datasets[0].backgroundColor = backgroundColors;
      existing.data.datasets[0].borderColor = borderColor;
      existing.options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: isCompact ? 'bottom' : 'right',
            labels: {
              boxWidth: 11,
              color: isDark ? '#F1F5F3' : '#0f172a',
              font: { size: 11, weight: 600 },
              padding: isCompact ? 10 : 12,
            },
          },
          tooltip: {
            backgroundColor: isDark ? '#09130d' : '#0f172a',
            borderColor: isDark ? '#528066' : 'transparent',
            borderWidth: isDark ? 1 : 0,
            padding: 10,
            cornerRadius: 6,
          },
        },
      };
      existing.update('none');
      return;
    }

    instanceRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: counts,
            backgroundColor: backgroundColors,
            borderColor,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: isCompact ? 'bottom' : 'right',
            labels: {
              boxWidth: 11,
              color: isDark ? '#F1F5F3' : '#0f172a',
              font: { size: 11, weight: 600 },
              padding: isCompact ? 10 : 12,
            },
          },
          tooltip: {
            backgroundColor: isDark ? '#09130d' : '#0f172a',
            borderColor: isDark ? '#528066' : 'transparent',
            borderWidth: isDark ? 1 : 0,
            padding: 10,
            cornerRadius: 6,
          },
        },
      },
    });
  }, [isCompact, jabatan, petugas, theme]);

  useEffect(() => {
    return () => {
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative h-72 sm:h-64 w-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Diagram donat distribusi petugas aktif per divisi jabatan"
      />
    </div>
  );
});
