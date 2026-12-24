module.exports = {
  apps: [
    { name: 'secure-aim-x', script: 'apps/secure-aim-x/src/index.ts', interpreter: 'npx', interpreter_args: 'tsx', instances: 1, autorestart: true, max_memory_restart: '500M', env: { NODE_ENV: 'production' } },
    { name: 'aim-music', script: 'apps/aim-music/src/index.ts', interpreter: 'npx', interpreter_args: 'tsx', instances: 1, autorestart: true, max_memory_restart: '500M', env: { NODE_ENV: 'production' } },
    { name: 'aim-stay', script: 'apps/aim-stay/src/index.ts', interpreter: 'npx', interpreter_args: 'tsx', instances: 1, autorestart: true, max_memory_restart: '300M', env: { NODE_ENV: 'production' } },
    { name: 'aim-talks', script: 'apps/aim-talks/src/index.ts', interpreter: 'npx', interpreter_args: 'tsx', instances: 1, autorestart: true, max_memory_restart: '300M', env: { NODE_ENV: 'production' } },
  ],
};
