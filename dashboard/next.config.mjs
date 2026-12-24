// language: JavaScript — Next.js config for dashboard (Vercel + Neon)
/** @type {import('next').NextConfig} */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  output: 'standalone',
  eslint: { ignoreDuringBuilds: true },
  transpilePackages: ['@legitx/shared'],
  images: { remotePatterns: [{ protocol: 'https', hostname: 'cdn.discordapp.com' }] },
  webpack: (config) => {
    // discord.js is bot-only — the dashboard imports the shared barrel for
    // models/crypto/redis and must not bundle the gateway stack.
    config.resolve.alias['discord.js'] = require.resolve('./stubs/discord-stub.js');
    return config;
  },
};

export default nextConfig;
