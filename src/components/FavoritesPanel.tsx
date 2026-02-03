'use client';

import { useFavorites, FavoritePlayer } from '@/hooks/useFavorites';
import { Region, REGION_NAMES } from '@/lib/types';

interface FavoritesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (gameName: string, tagLine: string, region: Region) => void;
}

export default function FavoritesPanel({ isOpen, onClose, onSelect }: FavoritesPanelProps) {
  const { favorites, removeFavorite, isLoaded } = useFavorites();

  if (!isOpen) return null;

  const sortedFavorites = [...favorites].sort((a, b) => b.addedAt - a.addedAt);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full sm:w-80 bg-rift-dark border-l border-rift-border z-50 animate-slide-in-right shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-rift-border">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-rift-gold" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <h2 className="text-lg font-semibold text-white">Favorites</h2>
            <span className="text-xs text-gray-400">({favorites.length})</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto h-[calc(100%-60px)] p-4">
          {!isLoaded ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-rift-accent border-t-transparent rounded-full animate-spin" />
            </div>
          ) : sortedFavorites.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-12 h-12 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
              <p className="text-gray-400 mb-2">No favorites yet</p>
              <p className="text-sm text-gray-500">
                Click the star icon on any player to add them to your favorites
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {sortedFavorites.map((favorite) => (
                <FavoriteItem
                  key={`${favorite.gameName}-${favorite.tagLine}-${favorite.region}`}
                  favorite={favorite}
                  onSelect={() => {
                    onSelect(favorite.gameName, favorite.tagLine, favorite.region);
                    onClose();
                  }}
                  onRemove={() => removeFavorite(favorite.gameName, favorite.tagLine, favorite.region)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

interface FavoriteItemProps {
  favorite: FavoritePlayer;
  onSelect: () => void;
  onRemove: () => void;
}

function FavoriteItem({ favorite, onSelect, onRemove }: FavoriteItemProps) {
  const timeAgo = getTimeAgo(favorite.addedAt);

  return (
    <div className="group flex items-center gap-3 p-3 bg-rift-card border border-rift-border rounded-lg hover:border-rift-accent/50 transition-colors">
      <button
        onClick={onSelect}
        className="flex-1 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-white font-medium">{favorite.gameName}</span>
          <span className="text-gray-500 text-sm">#{favorite.tagLine}</span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-gray-400">{REGION_NAMES[favorite.region]}</span>
          <span className="text-xs text-gray-500">• Added {timeAgo}</span>
        </div>
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="p-2 text-gray-500 hover:text-rift-red opacity-0 group-hover:opacity-100 transition-all"
        title="Remove from favorites"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}

function getTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(timestamp).toLocaleDateString();
}
