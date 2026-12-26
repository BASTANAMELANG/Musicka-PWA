import React from 'react';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { MobileNav } from './components/MobileNav';
import { PlayerBar } from './components/PlayerBar';
import { NowPlayingOverlay } from './components/NowPlayingOverlay';
import { QueueDrawer } from './components/QueueDrawer';
import { PlaylistModals } from './components/PlaylistModals';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UpdateToast } from './components/UpdateToast';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { SearchPage } from './pages/SearchPage';
import { LibraryPage } from './pages/LibraryPage';
import { PlaylistPage } from './pages/PlaylistPage';
import { ArtistPage } from './pages/ArtistPage';

const AppShell: React.FC = () => {
  const { activeView } = usePlayer();

  const renderView = () => {
    switch (activeView) {
      case 'explore':
        return <ExplorePage />;
      case 'search':
        return <SearchPage />;
      case 'library':
        return <LibraryPage />;
      case 'playlist':
        return <PlaylistPage />;
      case 'artist':
        return <ArtistPage />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-[#09090B] text-zinc-100 overflow-hidden">
      <OfflineIndicator />

      {/* Main Workspace: Sidebar + Scrollable Content */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />

        <div className="flex flex-col flex-1 min-w-0 min-h-0 bg-[#09090B]">
          <TopHeader />

          <main className="flex-1 overflow-y-auto scrollbar-subtle px-4 sm:px-6 md:px-8 pt-6 pb-36 md:pb-8">
            <div className="mx-auto w-full max-w-6xl">{renderView()}</div>
          </main>
        </div>
      </div>

      {/* Persistent Sticky Bottom Player Bar */}
      <PlayerBar />

      {/* Mobile Bottom Nav */}
      <MobileNav />

      {/* Expandable Full-View Now Playing / Lyrics Overlay */}
      <NowPlayingOverlay />

      {/* Slide-over Queue Drawer */}
      <QueueDrawer />

      {/* Playlist Creation / Add-to-Playlist Modals & Toast */}
      <PlaylistModals />

      {/* Service Worker Update Toast */}
      <UpdateToast />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <PlayerProvider>
        <AppShell />
      </PlayerProvider>
    </ErrorBoundary>
  );
}
