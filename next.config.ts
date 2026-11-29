import type { NextConfig } from 'next';
import { BASE_PATH } from './lib/config';
import { toYearMonth } from './lib/dates';

const nextConfig: NextConfig = {
  output: 'export',
  basePath: BASE_PATH,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  devIndicators: false,
  env: {
    NEXT_PUBLIC_BUILD_MONTH: toYearMonth(new Date()),
  },
};

export default nextConfig;
