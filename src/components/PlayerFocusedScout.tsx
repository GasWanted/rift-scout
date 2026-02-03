'use client';

import { PlayerFocusedAnalysis } from '@/lib/player-focused-analysis';

interface Props {
  analysis: PlayerFocusedAnalysis;
  userChampion: string;
  userChampionImage: string;
}

export default function PlayerFocusedScout({ analysis, userChampion, userChampionImage }: Props) {
  return (
    <div className="space-y-6">
      {/* HERO: Your Mission */}
      <div className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 rounded-2xl p-6 border border-blue-500/30">
        <div className="flex items-center gap-4 mb-4">
          <img 
            src={userChampionImage} 
            alt={userChampion}
            className="w-16 h-16 rounded-xl border-2 border-blue-500"
          />
          <div>
            <h1 className="text-2xl font-bold">{userChampion}</h1>
            <p className="text-blue-400 text-lg">{analysis.myChampion.job}</p>
          </div>
        </div>
        
        {/* One Thing To Win */}
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-3">
          <div className="text-green-400 text-sm font-medium mb-1">🎯 ONE THING TO WIN</div>
          <div className="text-lg font-semibold">{analysis.gutChecks.oneThingToWin}</div>
        </div>
        
        {/* One Thing That Loses */}
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <div className="text-red-400 text-sm font-medium mb-1">💀 DON'T DO THIS</div>
          <div className="text-lg font-semibold">{analysis.gutChecks.oneThingToLose}</div>
        </div>
      </div>

      {/* Quick Stats Bar */}
      <div className="grid grid-cols-3 gap-3">
        <div className={`rounded-xl p-4 text-center ${
          analysis.gutChecks.favored ? 'bg-green-500/20 border border-green-500/30' : 'bg-orange-500/20 border border-orange-500/30'
        }`}>
          <div className="text-3xl font-bold">{analysis.gutChecks.winProbability}%</div>
          <div className="text-sm text-slate-400">Win Chance</div>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 text-center">
          <div className="text-xl font-bold text-blue-400">{analysis.myChampion.powerSpike[0] || 'Level 6'}</div>
          <div className="text-sm text-slate-400">Your Spike</div>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 text-center">
          <div className="text-xl font-bold text-red-400">{analysis.enemyTeam.biggestThreat.split(' - ')[0]}</div>
          <div className="text-sm text-slate-400">Key Threat</div>
        </div>
      </div>

      {/* Two Column: Kill vs Avoid */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* WHO TO KILL */}
        <div className="bg-slate-900 rounded-xl p-5 border-2 border-green-500/50">
          <h2 className="text-lg font-bold text-green-400 mb-3">🎯 FOCUS THIS</h2>
          <div className="space-y-3">
            <div className="bg-green-500/10 rounded-lg p-3">
              <div className="font-bold text-green-300">{analysis.enemyTeam.focusInFight}</div>
            </div>
            <div className="text-sm text-slate-400">
              <span className="text-slate-300">Why:</span> Squishy, high damage, remove them = you win fight
            </div>
          </div>
        </div>

        {/* WHO TO AVOID */}
        <div className="bg-slate-900 rounded-xl p-5 border-2 border-red-500/50">
          <h2 className="text-lg font-bold text-red-400 mb-3">⛔ AVOID THIS</h2>
          <div className="space-y-3">
            <div className="bg-red-500/10 rounded-lg p-3">
              <div className="font-bold text-red-300">{analysis.enemyTeam.avoid}</div>
            </div>
            <div className="text-sm text-slate-400">
              <span className="text-slate-300">Why:</span> Waste of cooldowns, they want you to fight them
            </div>
          </div>
        </div>
      </div>

      {/* CC TO WATCH */}
      {analysis.enemyTeam.ccToWatch.length > 0 && (
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
          <h3 className="text-orange-400 font-bold mb-2">⚠️ CC THAT KILLS YOU</h3>
          <div className="flex flex-wrap gap-2">
            {analysis.enemyTeam.ccToWatch.map((cc, i) => (
              <span key={i} className="px-3 py-1 bg-orange-500/20 rounded-full text-sm">{cc}</span>
            ))}
          </div>
        </div>
      )}

      {/* MY TEAM - Who To Play With */}
      <div className="bg-slate-900 rounded-xl p-5 border border-blue-500/30">
        <h2 className="text-lg font-bold text-blue-400 mb-3">👥 YOUR TEAM</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-slate-400 mb-1">Play with</div>
            <div className="font-semibold">{analysis.myTeam.bestAlly}</div>
          </div>
          <div>
            <div className="text-sm text-slate-400 mb-1">Synergy</div>
            <div className="font-semibold">{analysis.myTeam.synergy}</div>
          </div>
          <div>
            <div className="text-sm text-slate-400 mb-1">Who engages</div>
            <div className="font-semibold">{analysis.myTeam.engager}</div>
          </div>
          <div>
            <div className="text-sm text-slate-400 mb-1">Protect</div>
            <div className="font-semibold">{analysis.myTeam.protect}</div>
          </div>
        </div>
      </div>

      {/* GAME PLAN */}
      <div className="bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-xl p-5 border border-purple-500/30">
        <h2 className="text-lg font-bold text-purple-400 mb-4">📋 GAME PLAN</h2>
        
        <div className="space-y-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <div className="text-sm text-purple-400 font-medium mb-1">WIN CONDITION</div>
            <div className="font-semibold">{analysis.gamePlan.winCondition}</div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-3">
            <div className="bg-green-500/10 rounded-lg p-3">
              <div className="text-xs text-green-400 mb-1">✓ FIGHT WHEN</div>
              <div className="text-sm">{analysis.gamePlan.fightWhen}</div>
            </div>
            <div className="bg-red-500/10 rounded-lg p-3">
              <div className="text-xs text-red-400 mb-1">✗ DON'T FIGHT WHEN</div>
              <div className="text-sm">{analysis.gamePlan.dontFightWhen}</div>
            </div>
          </div>
          
          <div className="grid md:grid-cols-3 gap-3 text-sm">
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="text-slate-400 text-xs mb-1">Objective Priority</div>
              <div>{analysis.gamePlan.objectivePriority}</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="text-slate-400 text-xs mb-1">Split or Group?</div>
              <div>{analysis.gamePlan.splitOrGroup}</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="text-slate-400 text-xs mb-1">How to Close</div>
              <div>{analysis.gamePlan.howToClose}</div>
            </div>
          </div>
        </div>
      </div>

      {/* LANE OPPONENT (if applicable) */}
      {analysis.laneOpponent.doIWin !== 'No data - play safe' && (
        <div className="bg-slate-900 rounded-xl p-5 border border-slate-700">
          <h2 className="text-lg font-bold mb-3">⚔️ YOUR LANE</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-slate-400 mb-1">Do you win 1v1?</div>
              <div className={`font-bold ${
                analysis.laneOpponent.doIWin.includes('Yes') ? 'text-green-400' :
                analysis.laneOpponent.doIWin.includes('No') ? 'text-red-400' : 'text-yellow-400'
              }`}>{analysis.laneOpponent.doIWin}</div>
            </div>
            <div>
              <div className="text-sm text-slate-400 mb-1">Their spike</div>
              <div className="font-semibold">{analysis.laneOpponent.theirSpike}</div>
            </div>
            <div>
              <div className="text-sm text-slate-400 mb-1">Dodge this</div>
              <div className="font-semibold text-orange-400">{analysis.laneOpponent.dodgeThis}</div>
            </div>
            <div>
              <div className="text-sm text-slate-400 mb-1">Playstyle</div>
              <div className="font-semibold">{analysis.laneOpponent.playStyle}</div>
            </div>
          </div>
        </div>
      )}

      {/* PRO BUILD */}
      {analysis.myChampion.proBuild.length > 0 && (
        <div className="bg-slate-900 rounded-xl p-5 border border-slate-700">
          <h2 className="text-lg font-bold mb-3">🏆 PRO BUILD</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {analysis.myChampion.proBuild.slice(0, 5).map((item, i) => (
              <span key={i} className="px-3 py-2 bg-slate-800 rounded-lg text-sm font-medium">
                {i === 0 && '1.'} {i === 1 && '2.'} {i === 2 && '3.'} {item}
              </span>
            ))}
          </div>
          <div className="text-sm text-slate-400">
            <span className="text-blue-400">Pro pattern:</span> {analysis.myChampion.proPattern}
          </div>
        </div>
      )}

      {/* DANGEROUS PLAYERS */}
      {analysis.enemyTeam.dangerousPlayers.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <h3 className="text-red-400 font-bold mb-2">🚨 PLAYER WARNINGS</h3>
          <div className="space-y-1">
            {analysis.enemyTeam.dangerousPlayers.map((warning, i) => (
              <div key={i} className="text-sm">{warning}</div>
            ))}
          </div>
        </div>
      )}

      {/* ENEMY WIN CONDITION */}
      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
        <div className="text-sm text-slate-400 mb-1">🔴 ENEMY WIN CONDITION (deny this)</div>
        <div className="font-semibold">{analysis.enemyTeam.theirWinCondition}</div>
      </div>

      {/* SCALING */}
      <div className={`rounded-xl p-4 ${
        analysis.enemyTeam.doTheyOutscale.includes('Yes') 
          ? 'bg-red-500/10 border border-red-500/30' 
          : analysis.enemyTeam.doTheyOutscale.includes('No')
            ? 'bg-green-500/10 border border-green-500/30'
            : 'bg-slate-800 border border-slate-700'
      }`}>
        <div className="text-sm text-slate-400 mb-1">⏱️ SCALING</div>
        <div className="font-semibold">{analysis.enemyTeam.doTheyOutscale}</div>
      </div>
    </div>
  );
}
