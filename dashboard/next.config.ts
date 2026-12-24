// language: TypeScript, dashboard — Next.js config for Vercel + monorepo
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  // transpile the shared workspace package
  transpilePackages: ['@legitx/shared'],
  images: { remotePatterns: [{ protocol: 'https', hostname: 'cdn.discordapp.com' }] },
};

export default nextConfig;
