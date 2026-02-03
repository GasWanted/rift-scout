# Rift Scout - LoL Opponent Scouting Report Generator

**Cloud9 x JetBrains Hackathon - Category 2: Automated Scouting Report Generator**

Rift Scout is a Next.js web application that generates real-time scouting reports for your League of Legends opponents. When you're in a game, enter your Riot ID to get detailed analysis of each enemy player including their strengths, weaknesses, champion pools, and tendencies.

![Rift Scout Demo](./demo.gif)

## Features

- **Real-time Game Detection**: Automatically detects when you're in a game
- **Opponent Analysis**: Get detailed scouting reports for each enemy player
- **Champion Pool Analysis**: See their most played champions with win rates
- **Strengths & Weaknesses**: AI-generated insights based on match history
- **Playstyle Tendencies**: Understand how they typically play
- **Pro Player Detection**: Powered by GRID API - get extra insights when facing pro players
- **Stats Visualization**: Radar charts and detailed statistics

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **Language**: TypeScript
- **APIs**: Riot Games API + GRID API (GraphQL)
- **Charts**: Recharts

## Getting Started

### Prerequisites

- Docker and Docker Compose
- A GRID API Key for pro player data
- (Optional) Riot Games API Key ([Get one here](https://developer.riotgames.com/))

### Installation

1. Clone the repository:
```bash
git clone https://github.com/GasWanted/rift-scout.git
cd rift-scout
```

2. Create your environment file:
```bash
cp .env.example .env
```

3. Add your API keys to `.env`:
```
GRID_API_KEY=your-grid-api-key-here
RIOT_API_KEY=RGAPI-your-key-here
```

4. Start the app:
```bash
docker compose up -d
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

The app runs two services:
- **app**: The main Next.js application
- **indexer**: Background worker that refreshes pro play tournament data hourly

## Usage

1. Enter your Riot ID (e.g., `YourName#NA1`) in the search bar
2. Select your region
3. Click "Scout" to check if you're in a game
4. If in game, you'll see all opponent scouting reports
5. Click on any opponent to see their detailed report

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/summoner` | Get summoner info by Riot ID |
| `GET /api/spectator` | Check if player is in game |
| `GET /api/matches` | Get match history |
| `GET /api/scouting-report` | Generate full scouting report |

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Next.js Frontend                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ Search Bar  │  │ Game Status │  │  Scouting Reports   │  │
│  │ (Username)  │  │  Indicator  │  │  (Per Opponent)     │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Next.js API Routes                        │
│  ┌─────────────────┐  ┌─────────────────────────────────┐   │
│  │ /api/spectator  │  │ /api/scouting-report            │   │
│  │ (Current Game)  │  │ (Opponent Analysis)             │   │
│  └─────────────────┘  └─────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
┌─────────────────────┐       ┌─────────────────────┐
│     Riot API        │       │     GRID API        │
│ - Spectator/v5      │       │ - Pro Player Data   │
│ - Match/v5          │       │ - Team Strategies   │
│ - Summoner/v4       │       │ - Tournament Stats  │
│ - League/v4         │       │ (GraphQL)           │
└─────────────────────┘       └─────────────────────┘
```

## Project Structure

```
rift-scout/
├── src/
│   ├── app/
│   │   ├── api/           # API routes
│   │   ├── layout.tsx     # Root layout
│   │   ├── page.tsx       # Main page
│   │   └── globals.css    # Global styles
│   ├── components/        # React components
│   ├── lib/              # API clients & utilities
│   └── hooks/            # Custom React hooks
├── public/               # Static assets
└── ...config files
```

## Scouting Report Data

Each scouting report includes:

- **Player Info**: Riot ID, rank, win rate
- **Champion Pool**: Top 10 most played champions with stats
- **Overall Stats**: KDA, CS/min, vision score, damage output
- **Strengths**: What they excel at (e.g., "High KDA on assassins")
- **Weaknesses**: Areas to exploit (e.g., "Low vision score")
- **Tendencies**: Playstyle patterns (e.g., "Likely to all-in at level 2")
- **Pro Player Data**: Team, tournament history (if applicable)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - see [LICENSE](LICENSE) for details.

## Disclaimer

Rift Scout is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

## Acknowledgments

- [Riot Games API](https://developer.riotgames.com/)
- [GRID Esports API](https://grid.gg/)
- [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)
- Cloud9 x JetBrains Hackathon
