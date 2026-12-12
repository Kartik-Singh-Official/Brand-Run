import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  compress: true,
  images: {
    unoptimized: true,
    formats: ['image/webp'],
  },
  outputFileTracingIncludes: {
    '/api/sprites': ['./public/sprites/**/*'],
  },
};

export default nextConfig;
