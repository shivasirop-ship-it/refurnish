import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';

export function PWAUpdatePrompt() {
  const [updateReady, setUpdateReady] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !import.meta.env.PROD
    ) {
      return;
    }

    let cancelled = false;
    let hadController = Boolean(navigator.serviceWorker.controller);

    const handleControllerChange = () => {
      if (cancelled) return;
      if (hadController) {
        setUpdateReady(true);
        setDismissed(false);
      } else {
        hadController = true;
      }
    };

    navigator.serviceWorker.addEventListener(
      'controllerchange',
      handleControllerChange
    );

    const checkRegistration = async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg || cancelled) return;

        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
          setUpdateReady(true);
          setDismissed(false);
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (
              installing.state === 'installed' &&
              navigator.serviceWorker.controller &&
              !cancelled
            ) {
              setWaitingWorker(reg.waiting || installing);
              setUpdateReady(true);
              setDismissed(false);
            }
          });
        });

        await reg.update().catch(() => {});
      } catch {
        // Ignore service worker lookup errors
      }
    };

    void checkRegistration();

    const intervalId = window.setInterval(() => {
      void navigator.serviceWorker
        .getRegistration()
        .then((reg) => reg?.update().catch(() => {}))
        .catch(() => {});
    }, 5 * 60 * 1000);

    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        void navigator.serviceWorker
          .getRegistration()
          .then((reg) => reg?.update().catch(() => {}))
          .catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisible);
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        handleControllerChange
      );
    };
  }, []);

  if (!updateReady || dismissed) return null;

  const handleReload = () => {
    if (waitingWorker) {
      try {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      } catch {
        // Ignore postMessage failure
      }
    }
    window.location.reload();
  };

  return (
    <div className="fixed bottom-20 left-1/2 z-50 w-[min(92vw,400px)] -translate-x-1/2 rounded-2xl border border-[#d4af37]/60 bg-[#12100b]/95 p-3.5 text-[#f5f2eb] shadow-[0_20px_55px_rgba(0,0,0,0.75)] backdrop-blur-md lg:bottom-5 lg:left-5 lg:translate-x-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 text-[#f8e6a0]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#f8e6a0]">
              New DQR Update Ready
            </p>
            <p className="truncate text-[11px] text-neutral-300">
              Tap reload to apply the latest features &amp; fixes.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleReload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#c79a26] to-[#d4af37] px-3 py-1.5 text-xs font-bold text-[#08080a] hover:brightness-110 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reload</span>
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss update prompt"
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
