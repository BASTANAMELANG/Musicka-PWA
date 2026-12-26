import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

export const UpdateToast: React.FC = () => {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let cancelled = false;
    let refreshing = false;

    const handleControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener(
      'controllerchange',
      handleControllerChange
    );

    const watchRegistration = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting && navigator.serviceWorker.controller && !cancelled) {
        setWaitingWorker(reg.waiting);
        setVisible(true);
      }

      reg.addEventListener('updatefound', () => {
        const nextWorker = reg.installing;
        if (!nextWorker) return;
        nextWorker.addEventListener('statechange', () => {
          if (
            nextWorker.state === 'installed' &&
            navigator.serviceWorker.controller &&
            !cancelled
          ) {
            setWaitingWorker(nextWorker);
            setVisible(true);
          }
        });
      });
    };

    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (reg && !cancelled) {
          watchRegistration(reg);
          reg.update().catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        handleControllerChange
      );
    };
  }, []);

  if (!visible) return null;

  const handleRefresh = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 right-5 z-[95] flex items-center gap-3 rounded-xl border border-[#E11D48]/40 bg-[#18181D]/95 backdrop-blur-md px-4 py-3 text-xs text-zinc-100 shadow-2xl"
    >
      <div className="min-w-0">
        <p className="font-semibold text-white">Update available</p>
        <p className="text-zinc-400">A newer version of MusickaPH is ready.</p>
      </div>
      <button
        type="button"
        onClick={handleRefresh}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#FF2E4C] transition-colors whitespace-nowrap shrink-0"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>Refresh</span>
      </button>
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="rounded-md p-1 text-zinc-400 hover:text-white hover:bg-white/[0.06]"
        aria-label="Dismiss update notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
