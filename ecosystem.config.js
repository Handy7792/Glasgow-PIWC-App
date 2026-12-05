// PM2 process list for the production server.
//   pm2 start ecosystem.config.js     (first time)
//   pm2 reload ecosystem.config.js    (after each deploy)
//
// NODE_ENV=production is set here, not in .env, so the same .env works locally
// (where it defaults to development) and on the server. dotenv never
// overwrites a variable that is already set, so this value always wins.
const path = require('path');

const production = { NODE_ENV: 'production' };

module.exports = {
  apps: [
    {
      name: 'church-backend',
      cwd: path.join(__dirname, 'apps/backend'),
      script: 'dist/server.js',
      env: production,
      max_memory_restart: '512M',
    },
    {
      name: 'church-admin',
      cwd: path.join(__dirname, 'apps/church-admin'),
      script: 'npm',
      args: 'run start', // next start -p 3000
      env: production,
    },
    {
      name: 'super-admin',
      cwd: path.join(__dirname, 'apps/super-admin'),
      script: 'npm',
      args: 'run start', // next start -p 3001
      env: production,
    },
  ],
};
