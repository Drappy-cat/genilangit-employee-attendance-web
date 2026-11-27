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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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
            backgroundColor: ['#15803d', '#1d4ed8', '#be123c', '#b45309'],
            borderColor: ['#14532d', '#1e40af', '#9f1239', '#92400e'],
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
            backgroundColor: '#0f172a',
            padding: 10,
            cornerRadius: 6,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#334155', font: { size: 11 } },
            grid: { color: '#e2e7e2' },
          },
          x: {
            grid: { display: false },
            ticks: { color: '#0f172a', font: { weight: 'bold', size: 11 } },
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
  }, [absensi, jadwal]);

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

const DIVISION_COLORS = [
  '#0F381E',
  '#15803D',
  '#0369A1',
  '#4338CA',
  '#B45309',
  '#BE123C',
  '#0F766E',
  '#6D28D9',
];

export const DivisionChart = memo(function DivisionChart({
  jabatan,
  petugas,
}: {
  jabatan: Jabatan[];
  petugas: Petugas[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const labels = jabatan.map((j) => j.nama);
    const counts = jabatan.map(
      (j) => petugas.filter((p) => p.jabatanId === j.id && p.status === 'Aktif').length
    );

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
            backgroundColor: labels.map((_, idx) => DIVISION_COLORS[idx % DIVISION_COLORS.length]),
            borderColor: '#ffffff',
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
              color: '#0f172a',
              font: { size: 11, weight: 600 },
              padding: 12,
            },
          },
          tooltip: {
            backgroundColor: '#0f172a',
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
  }, [jabatan, petugas]);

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
