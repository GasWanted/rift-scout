'use client';

import Image from 'next/image';
import { ScoutingReport as ScoutingReportType, DDRAGON_VERSION } from '@/lib/types';
import ChampionPool from './ChampionPool';
import StrengthWeakness from './StrengthWeakness';
import StatRadar from './StatRadar';
import ChampionProInsights from './ChampionProInsights';
import CounterSuggestions from './CounterSuggestions';

interface ScoutingReportProps {
  report: ScoutingReportType;
  onClose: () => void;
}

function getChampionIconUrl(championName: string): string {
  const normalized = championName.replace(/[^a-zA-Z]/g, '');
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/champion/${normalized}.png`;
}

function getProfileIconUrl(iconId: number): string {
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/profileicon/${iconId}.png`;
}

function getRankColor(tier?: string): string {
  if (!tier) return 'text-gray-400';
  const colors: Record<string, string> = {
    IRON: 'text-gray-400',
    BRONZE: 'text-amber-700',
    SILVER: 'text-gray-300',
    GOLD: 'text-yellow-500',
    PLATINUM: 'text-cyan-400',
    EMERALD: 'text-emerald-400',
    DIAMOND: 'text-blue-400',
    MASTER: 'text-purple-400',
    GRANDMASTER: 'text-red-500',
    CHALLENGER: 'text-yellow-300',
  };
  return colors[tier] || 'text-gray-400';
}

export default function ScoutingReportComponent({ report, onClose }: ScoutingReportProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[90vh] bg-rift-dark border border-rift-border rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-rift-card to-rift-darker p-6 border-b border-rift-border">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="flex items-center gap-4">
            {/* Profile/Champion Icon */}
            <div className="relative">
              {report.currentChampion ? (
                <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-rift-accent">
                  <Image
                    src={getChampionIconUrl(report.currentChampion.championName)}
                    alt={report.currentChampion.championName}
                    width={80}
                    height={80}
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-rift-border">
                  <Image
                    src={getProfileIconUrl(report.summoner.profileIconId)}
                    alt="Profile"
                    width={80}
                    height={80}
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}
              {report.isProPlayer && (
                <div className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-rift-gold text-rift-dark text-xs font-bold rounded-full">
                  PRO
                </div>
              )}
            </div>

            {/* Player Info */}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-white">
                  {report.summoner.gameName}
                </h2>
                <span className="text-gray-400">#{report.summoner.tagLine}</span>
              </div>

              {report.currentChampion && (
                <p className="text-rift-accent mt-1">
                  Playing {report.currentChampion.championName}
                </p>
              )}

              <div className="flex items-center gap-4 mt-2">
                {report.rank ? (
                  <>
                    <span className={`font-medium ${getRankColor(report.rank.tier)}`}>
                      {report.rank.tier} {report.rank.division}
                    </span>
                    <span className="text-gray-400">
                      {report.rank.lp} LP
                    </span>
                    <span className="text-gray-400">
                      {report.rank.wins}W {report.rank.losses}L ({report.rank.winRate.toFixed(0)}%)
                    </span>
                  </>
                ) : (
                  <span className="text-gray-400">Unranked</span>
                )}
              </div>

              {/* Pro Player Info */}
              {report.isProPlayer && report.gridData && (
                <div className="flex items-center gap-2 mt-2 text-rift-gold">
                  <span className="font-medium">{report.gridData.teamName}</span>
                  <span className="text-gray-400">•</span>
                  <span>{report.gridData.careerStats.totalGames} pro games</span>
                </div>
              )}
            </div>
          </div>

          {/* Pro Insights for Current Champion */}
          {report.currentChampion && (
            <div className="mt-4">
              <ChampionProInsights
                championName={report.currentChampion.championName}
                defaultExpanded={true}
              />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-160px)] p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Stats Radar */}
              <div className="bg-rift-card border border-rift-border rounded-lg p-4">
                <h3 className="text-lg font-semibold text-white mb-4">Stats Overview</h3>
                <StatRadar stats={report.stats} />
                <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-rift-border">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-rift-accent">
                      {report.stats.avgKDA.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-400">KDA</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">
                      {report.stats.avgCSPerMin.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-400">CS/min</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">
                      {report.stats.avgVisionScore.toFixed(0)}
                    </div>
                    <div className="text-xs text-gray-400">Vision</div>
                  </div>
                </div>
              </div>

              {/* Champion Pool */}
              <div className="bg-rift-card border border-rift-border rounded-lg p-4">
                <h3 className="text-lg font-semibold text-white mb-4">
                  Champion Pool
                  <span className="text-gray-400 text-sm font-normal ml-2">
                    ({report.championPool.length} champions)
                  </span>
                </h3>
                <ChampionPool champions={report.championPool} maxDisplay={7} />
              </div>

              {/* Counter Suggestions */}
              {report.currentChampion && (
                <CounterSuggestions
                  opponentChampion={report.currentChampion.championName}
                  opponentRole={report.detailedAnalysis?.playstyle}
                />
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Strengths & Weaknesses */}
              <div className="bg-rift-card border border-rift-border rounded-lg p-4">
                <h3 className="text-lg font-semibold text-white mb-4">Analysis</h3>
                <StrengthWeakness
                  strengths={report.strengths}
                  weaknesses={report.weaknesses}
                  tendencies={report.tendencies}
                />
              </div>

              {/* Pro Player Stats */}
              {report.isProPlayer && report.gridData && (
                <div className="bg-rift-card border border-rift-gold/30 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-rift-gold mb-4 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    Pro Player Profile
                  </h3>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Team</span>
                      <span className="text-white font-medium">{report.gridData.teamName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Pro Win Rate</span>
                      <span className="text-white">{report.gridData.careerStats.winRate.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Pro KDA</span>
                      <span className="text-white">{report.gridData.careerStats.avgKDA.toFixed(2)}</span>
                    </div>
                    {report.gridData.careerStats.signatureChampions.length > 0 && (
                      <div>
                        <span className="text-gray-400">Signature Champions</span>
                        <div className="flex gap-2 mt-2">
                          {report.gridData.careerStats.signatureChampions.map((champ) => (
                            <span key={champ} className="px-2 py-1 bg-rift-darker rounded text-sm text-white">
                              {champ}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Recent Pro Matches */}
                  {report.gridData.recentMatches.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-rift-gold/20">
                      <h4 className="text-sm text-gray-400 mb-2">Recent Pro Matches</h4>
                      <div className="space-y-2">
                        {report.gridData.recentMatches.slice(0, 5).map((match, idx) => (
                          <div key={idx} className="flex items-center gap-3 text-sm">
                            <span className={match.result === 'win' ? 'text-rift-green' : 'text-rift-red'}>
                              {match.result === 'win' ? 'W' : 'L'}
                            </span>
                            <span className="text-white">{match.champion}</span>
                            <span className="text-gray-400">
                              {match.kills}/{match.deaths}/{match.assists}
                            </span>
                            <span className="text-gray-500 text-xs truncate">
                              {match.tournament}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Recent Form */}
              {report.recentForm && (
                <div className="bg-rift-card border border-rift-border rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                    Recent Form
                    <span className={`ml-2 px-2 py-0.5 text-xs rounded ${
                      report.recentForm.trend === 'improving' ? 'bg-rift-green/20 text-rift-green' :
                      report.recentForm.trend === 'declining' ? 'bg-rift-red/20 text-rift-red' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {report.recentForm.trend.charAt(0).toUpperCase() + report.recentForm.trend.slice(1)}
                    </span>
                  </h3>

                  {/* Last 5 Games */}
                  <div className="flex gap-2 mb-4">
                    {report.recentForm.last5Games.map((game, idx) => (
                      <div
                        key={idx}
                        className={`flex-1 p-2 rounded-lg text-center ${
                          game.win ? 'bg-rift-green/10 border border-rift-green/30' : 'bg-rift-red/10 border border-rift-red/30'
                        }`}
                      >
                        <div className={`text-xs font-bold ${game.win ? 'text-rift-green' : 'text-rift-red'}`}>
                          {game.win ? 'W' : 'L'}
                        </div>
                        <div className="text-xs text-gray-400 truncate">{game.champion}</div>
                        <div className="text-xs text-gray-500">{game.kda.toFixed(1)}</div>
                      </div>
                    ))}
                  </div>

                  {/* Streaks */}
                  <div className="flex gap-4 text-sm">
                    {report.recentForm.winStreak > 0 && (
                      <div className="text-rift-green">
                        {report.recentForm.winStreak} Win Streak
                      </div>
                    )}
                    {report.recentForm.lossStreak > 0 && (
                      <div className="text-rift-red">
                        {report.recentForm.lossStreak} Loss Streak
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Detailed Analysis */}
              {report.detailedAnalysis && (
                <div className="bg-rift-card border border-rift-border rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-white mb-4">Playstyle Profile</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex justify-between items-center p-2 bg-rift-darker rounded">
                      <span className="text-gray-400 text-sm">Playstyle</span>
                      <span className={`text-sm font-medium ${
                        report.detailedAnalysis.playstyle === 'aggressive' ? 'text-rift-red' :
                        report.detailedAnalysis.playstyle === 'passive' ? 'text-rift-blue' :
                        'text-gray-300'
                      }`}>
                        {report.detailedAnalysis.playstyle.charAt(0).toUpperCase() + report.detailedAnalysis.playstyle.slice(1)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-rift-darker rounded">
                      <span className="text-gray-400 text-sm">Lane Phase</span>
                      <span className={`text-sm font-medium ${
                        report.detailedAnalysis.lanePhase === 'strong' ? 'text-rift-green' :
                        report.detailedAnalysis.lanePhase === 'weak' ? 'text-rift-red' :
                        'text-gray-300'
                      }`}>
                        {report.detailedAnalysis.lanePhase.charAt(0).toUpperCase() + report.detailedAnalysis.lanePhase.slice(1)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-rift-darker rounded">
                      <span className="text-gray-400 text-sm">Teamfighting</span>
                      <span className={`text-sm font-medium ${
                        report.detailedAnalysis.teamfighting === 'strong' ? 'text-rift-green' :
                        report.detailedAnalysis.teamfighting === 'weak' ? 'text-rift-red' :
                        'text-gray-300'
                      }`}>
                        {report.detailedAnalysis.teamfighting.charAt(0).toUpperCase() + report.detailedAnalysis.teamfighting.slice(1)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-rift-darker rounded">
                      <span className="text-gray-400 text-sm">Objectives</span>
                      <span className={`text-sm font-medium ${
                        report.detailedAnalysis.objective_focus === 'high' ? 'text-rift-green' :
                        report.detailedAnalysis.objective_focus === 'low' ? 'text-rift-red' :
                        'text-gray-300'
                      }`}>
                        {report.detailedAnalysis.objective_focus.charAt(0).toUpperCase() + report.detailedAnalysis.objective_focus.slice(1)}
                      </span>
                    </div>
                    <div className="col-span-2 flex justify-between items-center p-2 bg-rift-darker rounded">
                      <span className="text-gray-400 text-sm">Consistency</span>
                      <span className={`text-sm font-medium ${
                        report.detailedAnalysis.consistency === 'consistent' ? 'text-rift-green' :
                        report.detailedAnalysis.consistency === 'inconsistent' ? 'text-yellow-500' :
                        'text-gray-300'
                      }`}>
                        {report.detailedAnalysis.consistency.charAt(0).toUpperCase() + report.detailedAnalysis.consistency.slice(1)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Strategy Tips */}
              <div className="bg-gradient-to-br from-rift-accent/10 to-rift-blue/10 border border-rift-accent/30 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-rift-accent mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Strategy Tips
                </h3>
                <ul className="space-y-2 text-sm text-gray-300">
                  {report.tips && report.tips.length > 0 ? (
                    report.tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-rift-accent">•</span>
                        <span>{tip}</span>
                      </li>
                    ))
                  ) : (
                    <>
                      {report.stats.avgDeaths > 5 && (
                        <li className="flex items-start gap-2">
                          <span className="text-rift-accent">•</span>
                          <span>This player tends to die often - consider ganking their lane or catching them out of position</span>
                        </li>
                      )}
                      {report.stats.firstBloodRate > 20 && (
                        <li className="flex items-start gap-2">
                          <span className="text-rift-accent">•</span>
                          <span>High first blood rate - be cautious of early aggression and level 2/3 all-ins</span>
                        </li>
                      )}
                      {report.stats.avgVisionScore < 20 && (
                        <li className="flex items-start gap-2">
                          <span className="text-rift-accent">•</span>
                          <span>Low vision score - roams and ganks are more likely to succeed</span>
                        </li>
                      )}
                      {report.championPool[0]?.winRate > 60 && (
                        <li className="flex items-start gap-2">
                          <span className="text-rift-accent">•</span>
                          <span>Consider banning {report.championPool[0].championName} - their strongest pick</span>
                        </li>
                      )}
                    </>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
