// language: JavaScript — PM2 ecosystem config for LEGIT X BOTS (Oracle Cloud Free Tier ARM)
// All 4 bots run 24/7 with auto-restart on crash or server reboot.
module.exports = {
  apps: [
    {
      name: 'secure-aim-x',
      script: 'node_modules/.bin/tsx',
      args: 'apps/secure-aim-x/src/index.ts',
      cwd: '/home/ubuntu/legit-x-bot',
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        FFMPEG_PATH: '/usr/bin/ffmpeg',
      },
    },
    {
      name: 'aim-music',
      script: 'node_modules/.bin/tsx',
      args: 'apps/aim-music/src/index.ts',
      cwd: '/home/ubuntu/legit-x-bot',
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        FFMPEG_PATH: '/usr/bin/ffmpeg',
      },
    },
    {
      name: 'aim-stay',
      script: 'node_modules/.bin/tsx',
      args: 'apps/aim-stay/src/index.ts',
      cwd: '/home/ubuntu/legit-x-bot',
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        FFMPEG_PATH: '/usr/bin/ffmpeg',
      },
    },
    {
      name: 'aim-talks',
      script: 'node_modules/.bin/tsx',
      args: 'apps/aim-talks/src/index.ts',
      cwd: '/home/ubuntu/legit-x-bot',
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        FFMPEG_PATH: '/usr/bin/ffmpeg',
      },
    },
  ],
};
