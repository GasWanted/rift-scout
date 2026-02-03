'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function QuickScoutForm() {
  const router = useRouter();
  const [riotId, setRiotId] = useState('');
  const [region, setRegion] = useState('euw1');

  // Strip invisible Unicode characters (RTL/LTR markers, etc.)
  const sanitize = (str: string) => str.replace(/[\u200B-\u200D\u2060-\u206F\uFEFF]/g, '').trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!riotId.trim()) return;

    // Parse Riot ID (Name#Tag format), strip invisible chars
    const cleanInput = sanitize(riotId);
    const parts = cleanInput.split('#');
    const gameName = sanitize(parts[0] || '');
    const tagLine = sanitize(parts[1] || '') || 'EUW';

    if (gameName) {
      router.push(`/scout?gameName=${encodeURIComponent(gameName)}&tagLine=${encodeURIComponent(tagLine)}&region=${region}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 max-w-lg mx-auto">
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Your Riot ID (e.g. Name#EUW)"
          value={riotId}
          onChange={(e) => setRiotId(e.target.value)}
          className="flex-1 px-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
        />
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="px-3 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-all"
        >
          <option value="euw1">EUW</option>
          <option value="na1">NA</option>
          <option value="kr">KR</option>
          <option value="eun1">EUNE</option>
        </select>
        <button
          type="submit"
          className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 rounded-xl font-bold shadow-lg shadow-purple-500/25 transition-all hover:scale-105"
        >
          🔍
        </button>
      </div>
      <p className="text-slate-500 text-sm mt-2">Check your current game stats</p>
    </form>
  );
}
