import Link from 'next/link';
import Image from 'next/image';
import { getTopChampions, getDbStats } from '@/lib/tournament-db';
import { getTopProPlayers } from '@/lib/pro-profiles';
import { getChampionSplash } from '@/lib/ddragon';
import QuickScoutForm from '@/components/QuickScoutForm';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const stats = getDbStats();
  const topChampions = getTopChampions(5);
  const topPlayers = getTopProPlayers(3);

  return (
    <div className="min-h-screen overflow-hidden">
      {/* ===== UNIFIED BACKGROUND FOR ENTIRE PAGE ===== */}
      <div className="fixed inset-0 -z-10">
        {/* Base gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950" />
        
        {/* Subtle grid mesh */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.03)_1px,transparent_1px)] bg-[size:60px_60px]" />
        
        {/* Top glow - purple/indigo */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(120,119,198,0.2),transparent)]" />
        
        {/* Middle accent - cyan */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_30%_at_70%_50%,rgba(6,182,212,0.08),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_30%_at_30%_60%,rgba(139,92,246,0.08),transparent)]" />
        
        {/* Bottom glow - blue */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_110%,rgba(59,130,246,0.15),transparent)]" />
        
        {/* Soft corner accents */}
        <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-purple-600/5 rounded-full blur-[150px]" />
        <div className="absolute top-1/3 right-0 w-[500px] h-[500px] bg-cyan-600/5 rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[150px]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[150px]" />
      </div>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center">
        {/* Hero-specific accent */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />

        {/* Content */}
        <div className="relative text-center max-w-5xl mx-auto px-4 z-10">
          <div className="relative mb-8 animate-fade-in-up">
            <h1 className="text-7xl md:text-8xl lg:text-9xl tracking-tight">
              <span className="relative inline-block">
                <span className="absolute inset-0 blur-3xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 opacity-40" />
                <span className="relative">
                  <span className="font-black bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                    RIFT
                  </span>
                  <span className="font-light text-white tracking-wider ml-2 md:ml-4">
                    scout
                  </span>
                </span>
              </span>
            </h1>
          </div>
          
          <p className="text-xl md:text-2xl text-slate-400 mb-4 max-w-2xl mx-auto leading-relaxed font-light animate-fade-in-up animation-delay-200">
            <span className="italic text-slate-300">"Know yourself, know your enemy,</span>
            <span className="block mt-1 italic text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
              and you need not fear the result of a hundred battles."
            </span>
          </p>
          
          <p className="text-sm text-slate-500 mb-12 animate-fade-in-up animation-delay-400">
            Powered by <span className="text-white font-medium">{stats.totalGames.toLocaleString()}</span> pro games analyzed
          </p>
          
          <div className="max-w-xl mx-auto relative animate-fade-in-up animation-delay-600">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 rounded-2xl blur-lg opacity-30 animate-pulse" />
            <div className="relative">
              <QuickScoutForm />
            </div>
          </div>
          
          <div className="flex items-center justify-center gap-8 mt-12 text-sm animate-fade-in-up animation-delay-800">
            <Link href="/tierlist" className="group flex items-center gap-2 text-slate-400 hover:text-white transition-all duration-300">
              <span className="text-lg group-hover:scale-125 transition-transform">📊</span>
              <span className="group-hover:translate-x-1 transition-transform">Tier Lists</span>
            </Link>
            <Link href="/champions" className="group flex items-center gap-2 text-slate-400 hover:text-white transition-all duration-300">
              <span className="text-lg group-hover:scale-125 transition-transform">⚔️</span>
              <span className="group-hover:translate-x-1 transition-transform">Champions</span>
            </Link>
            <Link href="/players" className="group flex items-center gap-2 text-slate-400 hover:text-white transition-all duration-300">
              <span className="text-lg group-hover:scale-125 transition-transform">⭐</span>
              <span className="group-hover:translate-x-1 transition-transform">Pro Players</span>
            </Link>
          </div>
        </div>
        
        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-white/20 rounded-full flex justify-center pt-2">
            <div className="w-1.5 h-3 bg-white/40 rounded-full animate-scroll-down" />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative py-32 overflow-hidden">
        <div className="relative max-w-6xl mx-auto px-4">
          <div className="text-center mb-20">
            <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-[0.3em] mb-4 animate-fade-in-up">
              Powered by Data
            </h2>
            <p className="text-5xl md:text-6xl font-bold text-white animate-fade-in-up animation-delay-200">
              Pro-Level Analytics
            </p>
          </div>
          
          {/* Stats in a row with animated counters look */}
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 lg:gap-24">
            {[
              { value: stats.totalGames.toLocaleString(), label: 'Pro Games', icon: '🎮' },
              { value: stats.uniqueChampions.toString(), label: 'Champions', icon: '⚔️' },
              { value: stats.uniquePlayers.toString(), label: 'Pro Players', icon: '⭐' },
              { value: stats.totalSeries.toLocaleString(), label: 'Series', icon: '🏆' },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className="group text-center animate-fade-in-up"
                style={{ animationDelay: `${300 + i * 150}ms` }}
              >
                {/* Icon with bounce */}
                <div className="text-5xl mb-4 transform group-hover:scale-125 group-hover:-translate-y-2 transition-all duration-500 group-hover:animate-bounce-once">
                  {stat.icon}
                </div>
                
                {/* Value with glow */}
                <div className="relative">
                  <span className="absolute inset-0 text-6xl md:text-7xl font-black text-blue-400/20 blur-xl group-hover:text-blue-400/40 transition-all">
                    {stat.value}
                  </span>
                  <span className="relative text-6xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-400 group-hover:to-blue-300 transition-all duration-500">
                    {stat.value}
                  </span>
                </div>
                
                {/* Label with underline animation */}
                <div className="relative mt-3">
                  <span className="text-slate-500 text-sm uppercase tracking-[0.2em] group-hover:text-slate-300 transition-colors">
                    {stat.label}
                  </span>
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-blue-400 to-purple-400 group-hover:w-full transition-all duration-500" />
                </div>
              </div>
            ))}
          </div>
          
          {/* Decorative line */}
          <div className="mt-20 flex items-center justify-center gap-4">
            <div className="h-px w-20 bg-gradient-to-r from-transparent to-slate-700" />
            <div className="w-2 h-2 bg-slate-700 rotate-45 animate-pulse" />
            <div className="h-px w-20 bg-gradient-to-l from-transparent to-slate-700" />
          </div>
        </div>
      </section>

      {/* Champions Section */}
      <section className="relative py-32 overflow-hidden">
        <div className="relative max-w-6xl mx-auto px-4">
          <div className="flex items-end justify-between mb-16">
            <div className="animate-fade-in-left">
              <h2 className="text-sm font-semibold text-cyan-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-3">
                <span className="w-8 h-px bg-cyan-400/50" />
                Pro Meta
              </h2>
              <p className="text-5xl md:text-6xl font-bold text-white">
                Top Champions
              </p>
            </div>
            <Link 
              href="/champions" 
              className="group flex items-center gap-2 text-cyan-400 hover:text-cyan-300 font-medium transition-colors animate-fade-in-right"
            >
              View all 
              <span className="group-hover:translate-x-2 transition-transform duration-300">→</span>
            </Link>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-5">
            {topChampions.map((champ, i) => (
              <Link
                key={champ.champion}
                href={`/champions/${champ.champion.toLowerCase()}`}
                className="group relative aspect-[3/4] rounded-2xl overflow-hidden animate-fade-in-up"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                {/* Image with zoom */}
                <Image
                  src={getChampionSplash(champ.champion)}
                  alt={champ.champion}
                  fill
                  className="object-cover object-top transition-all duration-700 group-hover:scale-110 group-hover:brightness-110"
                  unoptimized
                />
                
                {/* Gradient overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                <div className="absolute inset-0 bg-cyan-500/0 group-hover:bg-cyan-500/10 transition-colors duration-500" />
                
                {/* Animated border glow */}
                <div className="absolute inset-0 rounded-2xl border-2 border-transparent group-hover:border-cyan-400/50 transition-all duration-500" />
                <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 shadow-[inset_0_0_30px_rgba(6,182,212,0.3)]" />
                
                {/* Shine sweep */}
                <div className="absolute inset-0 overflow-hidden rounded-2xl">
                  <div className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12" />
                </div>
                
                {/* Rank badge with pulse */}
                <div className="absolute top-3 left-3">
                  <div className="relative">
                    <div className="absolute inset-0 bg-cyan-400/50 rounded-lg blur group-hover:animate-pulse" />
                    <div className="relative w-10 h-10 bg-black/70 backdrop-blur-sm rounded-lg flex items-center justify-center text-xl font-black text-white group-hover:bg-cyan-500/80 transition-all duration-300">
                      {i + 1}
                    </div>
                  </div>
                </div>
                
                {/* Games badge */}
                <div className="absolute top-3 right-3 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
                  <span className="text-xs text-cyan-300 font-semibold">{champ.games} games</span>
                </div>
                
                {/* Info with slide up */}
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                    <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors duration-300 mb-2">
                      {champ.champion}
                    </h3>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-500 delay-100">
                      <div className="flex items-center gap-1">
                        <span className="text-cyan-400 text-lg">⚔</span>
                        <span className="text-white font-bold">{champ.games}</span>
                        <span className="text-slate-400 text-sm">pro games</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Bottom glow line */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Players Section */}
      <section className="relative py-32 overflow-hidden">
        <div className="relative max-w-4xl mx-auto px-4">
          {/* Section header with decorative elements */}
          <div className="text-center mb-16 animate-fade-in-up">
            <div className="inline-flex items-center gap-4 mb-6">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-purple-400/50" />
              <span className="text-purple-400 text-2xl">🏆</span>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-purple-400/50" />
            </div>
            <h2 className="text-sm font-semibold text-purple-400 uppercase tracking-[0.3em] mb-4">
              Leaderboard
            </h2>
            <p className="text-5xl md:text-6xl font-bold text-white">
              <span className="bg-gradient-to-r from-white via-purple-200 to-white bg-clip-text text-transparent">
                Top Performers
              </span>
            </p>
            <p className="text-slate-400 mt-4 max-w-md mx-auto">
              The best pro players dominating the competitive scene
            </p>
          </div>
          
          <div className="space-y-4">
            {topPlayers.map((player, i) => (
              <Link
                key={player.name}
                href={`/players/${encodeURIComponent(player.name)}`}
                className="group relative block animate-leaderboard-slide-in"
                style={{ animationDelay: `${200 + i * 200}ms` }}
              >
                {/* Animated glow border */}
                <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600 via-blue-600 to-purple-600 rounded-2xl blur opacity-0 group-hover:opacity-30 transition-opacity duration-500 animate-gradient-shift" />
                
                {/* Pulsing rank glow for top 3 */}
                {i < 3 && (
                  <div className={`absolute -left-2 top-1/2 -translate-y-1/2 w-20 h-20 rounded-full blur-2xl animate-pulse-glow ${
                    i === 0 ? 'bg-yellow-400/20' : i === 1 ? 'bg-slate-300/20' : 'bg-amber-500/20'
                  }`} />
                )}
                
                <div className="relative flex items-center gap-6 p-5 bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-2xl overflow-hidden group-hover:border-purple-500/30 group-hover:bg-slate-800/50 transition-all duration-300">
                  {/* Animated background shine */}
                  <div className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/5 to-transparent" />
                  
                  {/* Rank with entrance animation */}
                  <div className={`relative w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-bold transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 animate-rank-pop ${
                    i === 0 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black shadow-lg shadow-yellow-500/30 animate-shimmer-gold' :
                    i === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-slate-800 shadow-lg shadow-slate-400/30 animate-shimmer-silver' :
                    'bg-gradient-to-br from-amber-600 to-amber-700 text-white shadow-lg shadow-amber-600/30 animate-shimmer-bronze'
                  }`} style={{ animationDelay: `${400 + i * 200}ms` }}>
                    {i + 1}
                    {/* Crown for #1 */}
                    {i === 0 && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-lg animate-bounce-slow">👑</span>
                    )}
                  </div>
                  
                  <div className="relative flex-1 min-w-0">
                    <h3 className="text-xl font-bold text-white group-hover:text-purple-300 transition-colors truncate">
                      {player.name}
                    </h3>
                    <p className="text-slate-500 group-hover:text-slate-400 transition-colors">{player.team}</p>
                  </div>
                  
                  <div className="relative text-right">
                    <div className={`text-3xl font-black transition-all group-hover:scale-110 animate-count-up ${
                      player.winRate >= 60 ? 'text-green-400' : 'text-blue-400'
                    }`}>
                      {player.winRate}%
                    </div>
                    <div className="text-sm text-slate-500 flex items-center justify-end gap-1">
                      <span className="inline-block w-1.5 h-1.5 bg-green-400/60 rounded-full animate-pulse" />
                      {player.games} games
                    </div>
                  </div>
                  
                  <div className="relative text-2xl text-slate-600 group-hover:text-purple-400 group-hover:translate-x-2 transition-all duration-300">
                    →
                  </div>
                </div>
              </Link>
            ))}
          </div>
          
          <div className="text-center mt-8 animate-fade-in-up animation-delay-800">
            <Link 
              href="/players"
              className="group inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
            >
              View all players <span className="text-purple-400 group-hover:translate-x-1 transition-transform">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative py-40 overflow-hidden">
        <div className="relative max-w-3xl mx-auto text-center px-4">
          {/* Decorative icon */}
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-white/10 mb-8 animate-fade-in-up">
            <span className="text-4xl">⚡</span>
          </div>
          
          <h2 className="text-5xl md:text-7xl font-bold text-white mb-6 animate-fade-in-up animation-delay-200">
            Ready to{' '}
            <span className="relative inline-block">
              <span className="absolute inset-0 blur-3xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 opacity-60" />
              <span className="relative text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 animate-gradient-x">
                dominate
              </span>
            </span>
            ?
          </h2>
          <p className="text-xl md:text-2xl text-slate-400 mb-12 max-w-xl mx-auto animate-fade-in-up animation-delay-400">
            Enter any summoner name and get instant pro-level insights
          </p>
          
          <div className="animate-fade-in-up animation-delay-600">
            <Link
              href="/scout"
              className="group relative inline-flex items-center gap-3 px-14 py-7 overflow-hidden rounded-2xl font-bold text-xl"
            >
              {/* Button glow */}
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 rounded-2xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity" />
              
              {/* Button background */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 rounded-2xl" />
              
              {/* Shine effect on hover */}
              <div className="absolute inset-0 rounded-2xl overflow-hidden">
                <div className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-12" />
              </div>
              
              <span className="relative flex items-center gap-3 text-white">
                <span className="text-2xl group-hover:scale-125 transition-transform">🔍</span>
                Start Scouting
                <span className="group-hover:translate-x-2 transition-transform duration-300">→</span>
              </span>
            </Link>
          </div>
          
          {/* Trust indicators */}
          <div className="flex items-center justify-center gap-6 mt-12 text-sm text-slate-500 animate-fade-in-up animation-delay-800">
            <span className="flex items-center gap-2">
              <span className="text-green-400">✓</span> Free to use
            </span>
            <span className="flex items-center gap-2">
              <span className="text-green-400">✓</span> No signup required
            </span>
            <span className="flex items-center gap-2">
              <span className="text-green-400">✓</span> Instant results
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
