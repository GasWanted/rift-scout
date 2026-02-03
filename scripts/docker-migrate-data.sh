#!/bin/bash
# Migrate existing SQLite databases into Docker volume

set -e

echo "🚀 Rift Scout - Docker Data Migration"
echo "======================================"

# Check if data exists locally
if [ ! -d "./data" ]; then
    echo "❌ No local data directory found. Nothing to migrate."
    exit 0
fi

# Start app container briefly to create volume
echo "📦 Creating Docker volume..."
docker-compose up -d app
sleep 5

# Copy databases
echo "📂 Copying databases..."

if [ -f "./data/tournament-meta.db" ]; then
    echo "  - tournament-meta.db"
    docker cp ./data/tournament-meta.db rift-scout-app:/app/data/
fi

if [ -f "./data/players.db" ]; then
    echo "  - players.db"
    docker cp ./data/players.db rift-scout-app:/app/data/
fi

if [ -f "./data/pro-builds.db" ]; then
    echo "  - pro-builds.db"
    docker cp ./data/pro-builds.db rift-scout-app:/app/data/
fi

# Fix permissions
echo "🔐 Fixing permissions..."
docker-compose exec -T app sh -c 'chown -R nextjs:nodejs /app/data' || true

echo ""
echo "✅ Migration complete!"
echo ""
echo "Run 'docker-compose up -d' to start all services."
