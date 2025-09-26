/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    outputFileTracingIncludes: {
      '/api/**/*': ['./shared/**/*'],
    },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'ALLOWALL',
          },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://*.wixsite.com https://www.wix.com https://*.wix.com",
          },
        ],
      },
    ];
  },
  images: {
    domains: ['images.unsplash.com', 'storage.googleapis.com'],
  },
};

module.exports = nextConfig;
