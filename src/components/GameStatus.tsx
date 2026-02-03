'use client';

interface GameStatusProps {
  inGame: boolean;
  gameMode?: string;
  gameTime?: number;
  isLoading?: boolean;
}

export default function GameStatus({ inGame, gameMode, gameTime, isLoading }: GameStatusProps) {
  const formatGameTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-rift-card border border-rift-border rounded-lg">
        <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse" />
        <span className="text-gray-400">Checking game status...</span>
      </div>
    );
  }

  if (inGame) {
    return (
      <div className="flex items-center gap-3 px-4 py-2 bg-rift-card border border-rift-green/30 rounded-lg">
        <div className="relative">
          <div className="w-3 h-3 bg-rift-green rounded-full" />
          <div className="absolute inset-0 w-3 h-3 bg-rift-green rounded-full animate-ping opacity-75" />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3">
          <span className="text-rift-green font-medium">In Game</span>
          {gameMode && (
            <span className="text-gray-400 text-sm">
              {gameMode}
              {gameTime !== undefined && ` • ${formatGameTime(gameTime)}`}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-rift-card border border-rift-border rounded-lg">
      <div className="w-3 h-3 bg-gray-500 rounded-full" />
      <span className="text-gray-400">Not in Game</span>
    </div>
  );
}
