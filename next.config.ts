import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    '/api/sprites': ['./public/sprites/**/*'],
  },
};

export default nextConfig;
