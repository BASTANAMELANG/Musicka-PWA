import React from 'react';
import { Download, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // Desktop-first: only show when beforeinstallprompt is available and not already standalone
  if (isInstalled || !isInstallable) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => {
        void install();
      }}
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
