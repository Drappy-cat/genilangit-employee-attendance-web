'use client';

import dynamic from 'next/dynamic';
import { useHrisOverlay } from '@/context/HrisContext';

const LazyAllModals = dynamic(
  () => import('@/components/AllModals').then((m) => m.AllModals),
  { ssr: false }
);

const LazyConfirmDialog = dynamic(
  () => import('@/components/ConfirmDialog').then((m) => m.ConfirmDialog),
  { ssr: false }
);

export function OverlayHosts() {
  const { activeModal, confirmDialog } = useHrisOverlay();

  return (
    <>
      {activeModal !== null && <LazyAllModals />}
      {confirmDialog !== null && <LazyConfirmDialog />}
    </>
  );
}
