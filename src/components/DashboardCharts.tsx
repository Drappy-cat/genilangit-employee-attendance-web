'use client';

import React, { memo, useEffect, useRef } from 'react';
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
    const hadirCount = absensi.filter((a) => a.status === 'Hadir').length;
    const izinCount = absensi.filter((a) => a.status === 'Izin').length;
    const sakitCount = absensi.filter((a) => a.status === 'Sakit').length;
    const recordedIds = new Set(absensi.map((a) => a.jadwalId));
    const belumCount = jadwal.filter((j) => !recordedIds.has(j.id)).length;

    if (instanceRef.current) {
      instanceRef.current.destroy();
    }

    instanceRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Hadir', 'Izin', 'Sakit', 'Belum Absen'],
        datasets: [
          {
            label: 'Jumlah Jadwal',
            data: [hadirCount, izinCount, sakitCount, belumCount],
            backgroundColor: isDark
              ? ['#22c55e', '#60a5fa', '#fb7185', '#fbbf24']
              : ['#15803d', '#1d4ed8', '#be123c', '#b45309'],
            borderColor: isDark
              ? ['#16a34a', '#3b82f6', '#f43f5e', '#f59e0b']
              : ['#14532d', '#1e40af', '#9f1239', '#92400e'],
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

    return () => {
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }
    };
  }, [absensi, jadwal, theme]);

  return (
    <div className="relative h-64 w-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Grafik batang jumlah jadwal berdasarkan status Hadir, Izin, Sakit, dan Belum Absen"
      />
    </div>
  );
});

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

export const DivisionChart = memo(function DivisionChart({
  jabatan,
  petugas,
}: {
  jabatan: Jabatan[];
  petugas: Petugas[];
}) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isDark = theme === 'dark';
    const labels = jabatan.map((j) => j.nama);
    const counts = jabatan.map(
      (j) => petugas.filter((p) => p.jabatanId === j.id && p.status === 'Aktif').length
    );
    const palette = isDark ? DARK_DIVISION_COLORS : LIGHT_DIVISION_COLORS;

    if (instanceRef.current) {
      instanceRef.current.destroy();
    }

    instanceRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: counts,
            backgroundColor: labels.map((_, idx) => palette[idx % palette.length]),
            borderColor: isDark ? '#102017' : '#ffffff',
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
            position: 'right',
            labels: {
              boxWidth: 12,
              color: isDark ? '#F1F5F3' : '#0f172a',
              font: { size: 11, weight: 600 },
              padding: 12,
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

    return () => {
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }
    };
  }, [jabatan, petugas, theme]);

  return (
    <div className="relative h-64 w-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Diagram donat distribusi petugas aktif per divisi jabatan"
      />
    </div>
  );
});
