'use client';

import { useEffect, useState } from 'react';

export function LiveClock() {
  const [clockText, setClockText] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const formatted = new Date().toLocaleDateString('id-ID', {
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

  if (!clockText) return null;

  return (
    <span className="hidden md:inline text-xs font-medium text-slate-700 dark:text-[#B7C9BE] tabular-nums mr-1">
      {clockText}
    </span>
  );
}
