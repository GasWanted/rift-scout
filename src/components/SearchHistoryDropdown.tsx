'use client';

import { useSearchHistory, SearchHistoryItem } from '@/hooks/useSearchHistory';
import { Region, REGION_NAMES } from '@/lib/types';

interface SearchHistoryDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (gameName: string, tagLine: string, region: Region) => void;
}

export default function SearchHistoryDropdown({ isOpen, onClose, onSelect }: SearchHistoryDropdownProps) {
  const { history, removeSearch, clearHistory, isLoaded } = useSearchHistory();

  if (!isOpen || !isLoaded || history.length === 0) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30"
        onClick={onClose}
      />

      {/* Dropdown */}
      <div className="absolute top-full left-0 right-0 mt-2 bg-rift-card border border-rift-border rounded-lg shadow-xl z-40 animate-slide-in-down max-h-80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-rift-border">
          <span className="text-sm text-gray-400">Recent Searches</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              clearHistory();
              onClose();
            }}
            className="text-xs text-gray-500 hover:text-rift-red transition-colors"
          >
            Clear all
          </button>
        </div>

        {/* Items */}
        <div className="overflow-y-auto max-h-64">
          {history.map((item, idx) => (
            <HistoryItem
              key={`${item.gameName}-${item.tagLine}-${item.region}-${idx}`}
              item={item}
              onSelect={() => {
                onSelect(item.gameName, item.tagLine, item.region);
                onClose();
              }}
              onRemove={() => removeSearch(item.gameName, item.tagLine, item.region)}
            />
          ))}
        </div>
      </div>
    </>
  );
}

interface HistoryItemProps {
  item: SearchHistoryItem;
  onSelect: () => void;
  onRemove: () => void;
}

function HistoryItem({ item, onSelect, onRemove }: HistoryItemProps) {
  const timeAgo = getTimeAgo(item.timestamp);

  return (
    <div className="group flex items-center px-4 py-2 hover:bg-rift-darker transition-colors">
      <button
        onClick={onSelect}
        className="flex-1 flex items-center gap-2 text-left"
      >
        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-white">{item.gameName}</span>
        <span className="text-gray-500 text-sm">#{item.tagLine}</span>
        <span className="text-xs text-gray-600 ml-auto mr-2">{REGION_NAMES[item.region]}</span>
        <span className="text-xs text-gray-600">{timeAgo}</span>
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="p-1 text-gray-600 hover:text-rift-red opacity-0 group-hover:opacity-100 transition-all"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

function getTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return 'now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}
