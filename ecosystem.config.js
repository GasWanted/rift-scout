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
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
