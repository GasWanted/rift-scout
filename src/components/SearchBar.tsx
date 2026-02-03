'use client';

import { useState } from 'react';
import { Region, REGION_NAMES } from '@/lib/types';

interface SearchBarProps {
  onSearch: (gameName: string, tagLine: string, region: Region) => void;
  isLoading: boolean;
}

export default function SearchBar({ onSearch, isLoading }: SearchBarProps) {
  const [input, setInput] = useState('');
  const [region, setRegion] = useState<Region>('na1');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Parse Riot ID format: GameName#TAG
    const parts = input.split('#');
    if (parts.length !== 2) {
      alert('Please enter a valid Riot ID (e.g., PlayerName#NA1)');
      return;
    }

    const [gameName, tagLine] = parts;
    if (!gameName.trim() || !tagLine.trim()) {
      alert('Please enter both game name and tag');
      return;
    }

    onSearch(gameName.trim(), tagLine.trim(), region);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Riot ID Input */}
        <div className="flex-1 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter Riot ID (e.g., Player#NA1)"
            className="w-full px-4 py-3 bg-rift-card border border-rift-border rounded-lg
                     text-white placeholder-gray-500 focus:outline-none focus:border-rift-accent
                     focus:ring-1 focus:ring-rift-accent transition-all"
            disabled={isLoading}
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
            #TAG
          </div>
        </div>

        {/* Region Selector */}
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value as Region)}
          className="px-4 py-3 bg-rift-card border border-rift-border rounded-lg
                   text-white focus:outline-none focus:border-rift-accent
                   cursor-pointer transition-all"
          disabled={isLoading}
        >
          {Object.entries(REGION_NAMES).map(([key, name]) => (
            <option key={key} value={key} className="bg-rift-dark">
              {name}
            </option>
          ))}
        </select>

        {/* Search Button */}
        <button
          type="submit"
          disabled={isLoading || !input.includes('#')}
          className="px-6 py-3 bg-rift-accent text-rift-dark font-semibold rounded-lg
                   hover:bg-rift-accent/90 disabled:opacity-50 disabled:cursor-not-allowed
                   transition-all flex items-center justify-center gap-2 min-w-[120px]"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              <span>Scouting...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>Scout</span>
            </>
          )}
        </button>
      </div>

      {/* Help Text */}
      <p className="text-gray-500 text-sm mt-2 text-center">
        Enter your Riot ID to scout opponents when you&apos;re in a game
      </p>
    </form>
  );
}
