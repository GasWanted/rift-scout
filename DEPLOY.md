# Rift Scout - Production Deployment

## Docker Compose (Recommended)

```bash
# 1. Clone and configure
git clone <repo> rift-scout
cd rift-scout
cp .env.example .env

# 2. Edit .env with your API keys
nano .env

# 3. Build and start all services
docker-compose up -d --build

# 4. Check status
docker-compose ps
docker-compose logs -f app
```

### Services

| Service | Description | Schedule |
|---------|-------------|----------|
| `app` | Next.js web app (+ player sync worker) | Always running |
| `indexer` | Pro tournament data refresh | Every hour |

### Commands

```bash
# View logs
docker-compose logs -f

# Restart a service
docker-compose restart app

# Stop everything
docker-compose down

# Rebuild after code changes
docker-compose up -d --build

# Run indexer manually
docker-compose exec indexer npx tsx scripts/index-tournaments.ts --limit 100

# Backup databases
docker cp rift-scout-app:/app/data ./backup-$(date +%Y%m%d)
```

### Data Persistence

SQLite databases are stored in the `rift-scout-data` Docker volume. To migrate existing data:

```bash
# Copy local data into the volume
docker cp ./data/tournament-meta.db rift-scout-app:/app/data/
docker cp ./data/players.db rift-scout-app:/app/data/
```

---

## Manual Setup (Without Docker)

### Quick Start

```bash
# 1. Clone and install
git clone <repo> rift-scout
cd rift-scout
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your API keys:
#   GRID_API_KEY=your_grid_api_key
#   RIOT_API_KEY=your_riot_api_key (optional, for live game data)

# 3. Build for production
npm run build

# 4. Run initial data index (first time only, ~5 min)
npx tsx scripts/index-tournaments.ts --limit 500

# 5. Start production server
npm start
# Or with PM2:
pm2 start npm --name "rift-scout" -- start
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GRID_API_KEY` | Yes | GRID Esports API key for pro match data |
| `RIOT_API_KEY` | No | Riot Games API key for live game/summoner data |
| `NEXT_PUBLIC_DEFAULT_REGION` | No | Default region (na1, euw1, etc.) |

## Data Indexing

The tournament data lives in SQLite at `data/tournament-meta.db`.

### Manual Index
```bash
# Index 100 most recent series (default)
npx tsx scripts/index-tournaments.ts

# Index more data
npx tsx scripts/index-tournaments.ts --limit 500

# Check database stats
npx tsx scripts/index-tournaments.ts --stats

# Query specific champion
npx tsx scripts/index-tournaments.ts --champion Ahri
```

### Automated Refresh (Cron)

Add to crontab (`crontab -e`):
```bash
# Refresh tournament data every hour
0 * * * * cd /path/to/rift-scout && npx tsx scripts/index-tournaments.ts --limit 50 >> /var/log/rift-scout-index.log 2>&1
```

Or with a systemd timer, or PM2 cron:
```bash
pm2 start scripts/index-tournaments.ts --name "rift-scout-indexer" --cron "0 * * * *" --no-autorestart -- --limit 50
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/pro/champion` | List top champions in pro play |
| `GET /api/pro/champion?champion=Ahri` | Get detailed stats for a champion |
| `GET /api/pro/players` | List pro players |
| `GET /api/pro/teams` | List pro teams |
| `GET /api/pro/builds?champion=Ahri` | Get pro builds for a champion |

## Production with Docker

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build -t rift-scout .
docker run -d -p 3000:3000 \
  -e GRID_API_KEY=your_key \
  -v rift-scout-data:/app/data \
  --name rift-scout rift-scout
```

## Production with PM2

```bash
# Install PM2
npm install -g pm2

# Start app
pm2 start npm --name "rift-scout" -- start

# Save process list
pm2 save

# Setup startup script
pm2 startup
```

### PM2 Ecosystem File

Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [
    {
      name: 'rift-scout',
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
    {
      name: 'rift-scout-indexer',
      script: 'npx',
      args: 'tsx scripts/index-tournaments.ts --limit 50',
      cron_restart: '0 * * * *',
      autorestart: false,
    },
  ],
};
```

```bash
pm2 start ecosystem.config.js
```

## Reverse Proxy (Nginx)

```nginx
server {
    listen 80;
    server_name rift-scout.example.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Database Backup

The SQLite database is at `data/tournament-meta.db`. Back it up periodically:

```bash
# Simple backup
cp data/tournament-meta.db data/tournament-meta.db.bak

# With timestamp
cp data/tournament-meta.db "backups/tournament-meta-$(date +%Y%m%d).db"
```

## Troubleshooting

**"GRID_API_KEY not configured"**
- Make sure `.env.local` exists and has the key
- The indexer script loads dotenv automatically

**"No data found for champion"**
- Run the indexer first: `npx tsx scripts/index-tournaments.ts --limit 500`
- Check if champion name is spelled correctly (case-insensitive)

**Database locked errors**
- SQLite uses WAL mode, should handle concurrent reads
- If issues persist, stop the app, run indexer, then restart

## Monitoring

Check indexer logs:
```bash
# If using cron with log file
tail -f /var/log/rift-scout-index.log

# If using PM2
pm2 logs rift-scout-indexer
```

Check database stats:
```bash
npx tsx scripts/index-tournaments.ts --stats
```
