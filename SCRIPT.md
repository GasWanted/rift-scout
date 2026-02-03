# Rift Scout - Product Demo Script

## Opening Hook (15 seconds)

You're loading into a ranked game. You've got 60 seconds before minions spawn. Wouldn't it be nice to know exactly who you're up against, what they're good at, what they're bad at, and how to beat them?

That's Rift Scout.

---

## What Is Rift Scout? (30 seconds)

Rift Scout is a real-time scouting tool for League of Legends. Enter your Riot ID while you're in a game, and we'll give you a complete breakdown of every opponent on the enemy team.

We pull data from two sources:
- **Riot's API** for live game detection and player match history
- **GRID's professional esports API** for pro-level champion statistics and builds

The result? You get the same kind of intel that pro teams use in their prep sessions, delivered instantly while you're in champ select or loading screen.

---

## Core Feature: Live Game Scouting (60 seconds)

Here's how it works.

**Step 1**: Enter your Riot ID on the Scout page.

**Step 2**: We check if you're currently in a game using Riot's Spectator API.

**Step 3**: If you're in game, we fetch data on all 10 players and run our analysis pipeline.

What you get back is a **player-focused scouting report** that answers the questions that actually matter:

### Combat Intel
- **Who should I focus in teamfights?** We identify the primary damage threat.
- **Who should I ignore?** We flag the tanks and CC bots that'll waste your time.
- **What CC can kill me?** We list the abilities you need to watch for.

### Lane Matchup
- **Do I win this 1v1?** Based on pro matchup data.
- **When do they spike?** Level 6? First item? We tell you.
- **What abilities should I dodge?** And what should I bait out?
- **How do they play?** Aggressive? Passive? Roam-heavy?

### Game Plan
- **What's my win condition?** A clear, actionable strategy.
- **When should we fight?** And when should we avoid fights?
- **Split or group?** Based on your comp vs theirs.
- **Do they outscale us?** So you know if you need to force the pace.

---

## How We Generate Reports (45 seconds)

Under the hood, we're running three analysis systems:

### 1. Pro Meta Analysis
We index professional tournament matches from GRID's API. This gives us:
- Champion win rates at the highest level
- Optimal item builds with actual win percentages
- Matchup-specific data (e.g., "Yone has a 43% win rate into Malphite in pro play")

### 2. Player Tendency Analysis
We pull each opponent's recent match history and look for patterns:
- Are they aggressive early? Check their first blood rate.
- Are they a one-trick? We flag champion specialists.
- Are they on a hot streak or tilted? Recent form matters.

### 3. Team Composition Analysis
We classify both teams by archetype:
- Early game comps vs scaling comps
- Teamfight comps vs split-push comps
- Siege comps vs pick comps

Then we identify which team has the draft advantage and what each team's win condition is.

---

## Pro Player Features (30 seconds)

Rift Scout has a dedicated Pro Players hub.

We track professional players across LCS, LEC, LCK, and other leagues. You can:
- **Check who's live**: See which pros are currently in solo queue
- **Browse player stats**: Win rates, champion pools, team affiliations
- **View tournament performance**: Pulled directly from GRID's esports data

If you happen to match against a pro player, we'll flag it in your scouting report with their tournament stats.

---

## Champions & Tier Lists (20 seconds)

We also provide:
- **Champion browser**: Every champion with their pro play statistics
- **Role-based tier lists**: S through D tier rankings based on current pro meta
- **Top players**: See which pros have the best performance on each champion

All of this data updates automatically. We run a background indexer that pulls new tournament data every hour.

---

## Technical Architecture (30 seconds)

For the technically curious:

- **Frontend**: Next.js 14 with the App Router, styled with Tailwind CSS
- **Data storage**: SQLite databases for tournament meta and player caching
- **APIs**: Riot Games API for live data, GRID GraphQL API for pro stats
- **Background processing**: A tournament indexer service that runs hourly
- **Deployment**: Docker Compose with two services - the app and the indexer

We cache aggressively to stay within API rate limits while keeping data fresh.

---

## Closing (15 seconds)

Rift Scout gives you an edge before the game even starts. Know your enemies, know their weaknesses, and play with a plan.

Stop going in blind. Start scouting.

---

## Key Talking Points Summary

| Feature | How We Achieve It |
|---------|-------------------|
| Live game detection | Riot Spectator API |
| Opponent analysis | Match history + tendency detection |
| Pro-level builds | GRID tournament data indexing |
| Matchup advice | Pro win rate statistics |
| Team comp analysis | Archetype classification algorithm |
| Win probability | Statistical model using pro meta data |
| Pro player tracking | GRID player search + live checking |
| Tier lists | Aggregated tournament statistics by role |
