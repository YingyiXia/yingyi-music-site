import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(process.env.STATIC_EXPORT === '1' ? {
    output: 'export',
    images: { unoptimized: true },
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
    trailingSlash: false,
  } : {}),
};

export default nextConfig;
