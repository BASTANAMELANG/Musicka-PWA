import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

export const PlaylistModals: React.FC = () => {
  const {
    playlists,
    addToPlaylistTrack,
    setAddToPlaylistTrack,
    addTrackToPlaylist,
    isCreatePlaylistOpen,
    setCreatePlaylistOpen,
    createPlaylist,
    openPlaylist,
    toastMessage,
  } = usePlayer();

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const pl = createPlaylist(newTitle, newDesc);
    if (addToPlaylistTrack) {
      addTrackToPlaylist(pl.id, addToPlaylistTrack.id);
    } else {
      openPlaylist(pl.id);
    }
    setNewTitle('');
    setNewDesc('');
    setCreatePlaylistOpen(false);
  };

  return (
    <>
      {/* Create Playlist Modal */}
      {isCreatePlaylistOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setCreatePlaylistOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121216] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white">
                New Playlist
              </h3>
              <button
                type="button"
                onClick={() => setCreatePlaylistOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="pl-title"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Playlist Name
                </label>
                <input
                  id="pl-title"
                  type="text"
                  autoFocus
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Sunday Coffee OPM"
                  className="w-full rounded-lg border border-white/10 bg-[#18181D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pl-desc"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Description (optional)
                </label>
                <textarea
                  id="pl-desc"
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Add a quiet mood or note..."
                  className="w-full resize-none rounded-lg border border-white/10 bg-[#18181D] px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#E11D48] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCreatePlaylistOpen(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#E11D48] px-4 py-2 text-sm font-medium text-white hover:bg-[#FF2E4C] transition-colors"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add to Playlist Modal */}
      {addToPlaylistTrack && !isCreatePlaylistOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setAddToPlaylistTrack(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121216] p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-white">
                  Add to Playlist
                </h3>
                <p className="truncate text-xs text-zinc-400 mt-0.5">
                  {addToPlaylistTrack.title} · {addToPlaylistTrack.artist}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddToPlaylistTrack(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1 max-h-60 overflow-y-auto scrollbar-subtle">
              {playlists
                .filter((p) => p.isCustom || p.id === 'pl-liked')
                .map((pl) => {
                  const hasTrack = pl.trackIds.includes(addToPlaylistTrack.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        addTrackToPlaylist(pl.id, addToPlaylistTrack.id);
                        setAddToPlaylistTrack(null);
                      }}
                      className="w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-zinc-200 hover:bg-white/[0.06] transition-colors"
                    >
                      <span className="truncate">{pl.title}</span>
                      {hasTrack ? (
                        <Check className="h-4 w-4 text-[#E11D48] shrink-0" />
                      ) : (
                        <Plus className="h-4 w-4 text-zinc-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
            </div>

            <button
              type="button"
              onClick={() => setCreatePlaylistOpen(true)}
              className="mt-4 w-full flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#18181D] py-2.5 text-sm font-medium text-white hover:border-[#E11D48]/60 transition-colors"
            >
              <Plus className="h-4 w-4 text-[#E11D48]" />
              <span>Create new playlist</span>
            </button>
          </div>
        </div>
      )}

      {/* Subtle transient Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-36 md:bottom-24 left-1/2 -translate-x-1/2 z-[80] rounded-lg border border-white/10 bg-[#18181D]/95 backdrop-blur-md px-4 py-2 text-xs font-medium text-white shadow-xl pointer-events-none"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
};
