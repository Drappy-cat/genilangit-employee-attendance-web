'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import {
  GENILANGIT_SCENIC_PHOTOS,
  type GenilangitScenicPhoto,
} from '@/lib/genilangit-photos';
import { stepGalleryIndex } from '@/lib/hris-logic';
import {
  ChevronRightIcon,
  MapPinIcon,
  PauseIcon,
  PlayIcon,
  SidebarCollapseIcon,
} from '@/components/Icons';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener('change', onStoreChange);
  return () => mq.removeEventListener('change', onStoreChange);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

export interface ScenicRotationState {
  activeIndex: number;
  currentPhoto: GenilangitScenicPhoto;
  totalPhotos: number;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  goNext: () => void;
  goPrev: () => void;
  selectIndex: (idx: number) => void;
  togglePaused: () => void;
}

export function useScenicRotation(intervalMs = 9000): ScenicRotationState {
  const photos = GENILANGIT_SCENIC_PHOTOS;
  const totalPhotos = photos.length;
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const isPaused = userPaused !== null ? userPaused : prefersReducedMotion;

  useEffect(() => {
    if (isPaused || totalPhotos <= 1) return;

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }
      setActiveIndex((prev) => stepGalleryIndex(prev, totalPhotos, 1));
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [intervalMs, isPaused, totalPhotos]);

  function goNext() {
    setActiveIndex((prev) => stepGalleryIndex(prev, totalPhotos, 1));
  }

  function goPrev() {
    setActiveIndex((prev) => stepGalleryIndex(prev, totalPhotos, -1));
  }

  function selectIndex(idx: number) {
    if (idx < 0 || idx >= totalPhotos) return;
    setActiveIndex(idx);
  }

  function togglePaused() {
    setUserPaused((prev) => {
      const currentEffective = prev !== null ? prev : prefersReducedMotion;
      return !currentEffective;
    });
  }

  return {
    activeIndex,
    currentPhoto: photos[activeIndex] ?? photos[0],
    totalPhotos,
    isPaused,
    prefersReducedMotion,
    goNext,
    goPrev,
    selectIndex,
    togglePaused,
  };
}

interface ScenicBackdropLayersProps {
  activeIndex: number;
  scrimClassName?: string;
  sizes?: string;
}

export function ScenicBackdropLayers({
  activeIndex,
  scrimClassName = 'bg-gradient-to-b from-slate-950/70 via-slate-950/50 to-slate-950/80 dark:from-[#040a06]/80 dark:via-[#040a06]/65 dark:to-[#040a06]/85',
  sizes = '100vw',
}: ScenicBackdropLayersProps) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none select-none bg-[#0B2314]">
      {GENILANGIT_SCENIC_PHOTOS.map((photo, index) => {
        const isActive = index === activeIndex;
        return (
          <Image
            key={photo.id}
            src={photo.src}
            alt=""
            fill
            sizes={sizes}
            loading={index === 0 || isActive ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            className={`object-cover object-center transition-opacity duration-1000 motion-reduce:transition-none ${
              isActive ? 'opacity-100' : 'opacity-0'
            }`}
          />
        );
      })}
      <div className={`absolute inset-0 ${scrimClassName}`} />
    </div>
  );
}

interface ScenicControlsProps {
  rotation: ScenicRotationState;
  variant?: 'full' | 'compact';
}

export function ScenicCaptionBar({ rotation, variant = 'full' }: ScenicControlsProps) {
  const { currentPhoto, activeIndex, totalPhotos, isPaused, goNext, goPrev, selectIndex, togglePaused } =
    rotation;

  if (variant === 'compact') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/15 text-xs">
        <div className="flex items-center gap-1.5 min-w-0 text-emerald-100">
          <MapPinIcon className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span className="truncate font-medium">
            {currentPhoto.title} ({currentPhoto.capturedLabel})
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-mono text-emerald-200 tabular-nums px-1.5">
            {activeIndex + 1}/{totalPhotos}
          </span>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Foto latar sebelumnya"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-black/35 hover:bg-black/55 border border-white/20 text-white inline-flex items-center justify-center transition-colors"
          >
            <SidebarCollapseIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={togglePaused}
            aria-pressed={isPaused}
            aria-label={isPaused ? 'Putar pergantian foto otomatis' : 'Jeda pergantian foto otomatis'}
            className="min-h-[44px] px-3 rounded-lg bg-black/35 hover:bg-black/55 border border-white/20 text-white inline-flex items-center gap-1.5 text-[11px] font-bold transition-colors"
          >
            {isPaused ? (
              <>
                <PlayIcon className="w-3.5 h-3.5 text-emerald-300" />
                <span>Putar</span>
              </>
            ) : (
              <>
                <PauseIcon className="w-3.5 h-3.5 text-amber-200" />
                <span>Jeda</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Foto latar berikutnya"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-black/35 hover:bg-black/55 border border-white/20 text-white inline-flex items-center justify-center transition-colors"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B2314]/90 backdrop-blur-md text-white rounded-xl border border-white/15 px-3.5 py-2.5 shadow-lg space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          <MapPinIcon className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white leading-snug sm:truncate">
              {currentPhoto.title}
            </p>
            <p className="text-[11px] text-emerald-100/90 leading-snug sm:truncate">
              {currentPhoto.location} ({currentPhoto.capturedLabel}) | Dok. {currentPhoto.credit}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Foto lokasi sebelumnya"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white inline-flex items-center justify-center transition-colors"
          >
            <SidebarCollapseIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={togglePaused}
            aria-pressed={isPaused}
            aria-label={isPaused ? 'Putar pergantian latar' : 'Jeda pergantian latar'}
            className="min-h-[44px] px-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white inline-flex items-center gap-1.5 text-xs font-bold transition-colors"
          >
            {isPaused ? (
              <>
                <PlayIcon className="w-3.5 h-3.5 text-emerald-300" />
                <span>Putar</span>
              </>
            ) : (
              <>
                <PauseIcon className="w-3.5 h-3.5 text-amber-200" />
                <span>Jeda</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Foto lokasi berikutnya"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white inline-flex items-center justify-center transition-colors"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" role="group" aria-label="Pilih foto latar Genilangit">
          {GENILANGIT_SCENIC_PHOTOS.map((photo, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => selectIndex(idx)}
                aria-label={`Pilih foto ${idx + 1}: ${photo.title}`}
                aria-current={active ? 'true' : undefined}
                className="min-h-[44px] min-w-[28px] px-1 inline-flex items-center justify-center rounded-md hover:bg-white/10 transition-colors"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all motion-reduce:transition-none ${
                    active ? 'w-5 bg-emerald-300' : 'w-2 bg-white/40 hover:bg-white/70'
                  }`}
                />
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-mono text-emerald-200 tabular-nums">
          Foto {activeIndex + 1}/{totalPhotos}
        </span>
      </div>
    </div>
  );
}
