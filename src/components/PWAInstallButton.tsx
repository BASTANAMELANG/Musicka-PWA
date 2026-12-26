import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#18181D] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#E11D48]/50 hover:text-white transition-colors whitespace-nowrap shrink-0'
            : 'w-full flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#18181D] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-[#E11D48]/60 hover:bg-[#1f1f26] hover:text-white transition-colors whitespace-nowrap'
        }
        aria-label="Install MusickaPH app"
      >
        <Download className="h-3.5 w-3.5 text-[#E11D48]" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121216] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Install MusickaPH
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Add to your home screen for full-screen playback.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white transition-colors"
                aria-label="Close install guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-zinc-300">
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E11D48]/20 text-[11px] font-semibold text-[#FF2E4C]">
                  1
                </span>
                <span className="flex items-center gap-1.5">
                  Tap the <Share className="inline h-3.5 w-3.5 text-zinc-200" />{' '}
                  <strong className="font-medium text-white">Share</strong> button
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E11D48]/20 text-[11px] font-semibold text-[#FF2E4C]">
                  2
                </span>
                <span>
                  Select <strong className="font-medium text-white">Add to Home Screen</strong>
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#E11D48] py-2.5 text-sm font-medium text-white hover:bg-[#FF2E4C] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-2 rounded-full border border-white/10 bg-[#18181D]/95 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-zinc-100 shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#E11D48]" />
      <span>Offline mode — Playing cached catalog</span>
    </div>
  );
};
