import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const monorepoRoot = fileURLToPath(new URL('../..', import.meta.url));

const nextConfig: NextConfig = {
  // Fully static: deploys to Vercel, Netlify, S3 or any file host.
  output: 'export',
  images: { unoptimized: true },
  turbopack: { root: monorepoRoot },
  outputFileTracingRoot: monorepoRoot,
  // Don't write an AGENTS.md into the project on `next dev`.
  agentRules: false,
};

export default nextConfig;
