import type {NextConfig} from 'next';

const isPagesExport = process.env.CF_PAGES_EXPORT === '1';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  distDir: isPagesExport
    ? '.next-pages'
    : (process.env.DARSAI_BUILD_DIR || (process.env.NODE_ENV === 'development' ? '.next-dev' : '.next')),
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  poweredByHeader: false,
  ...(isPagesExport
    ? {
        output: 'export' as const,
        images: { unoptimized: true },
      }
    : {
        async headers() {
          const dev = process.env.NODE_ENV === 'development';
          const csp = [
            "default-src 'self'", `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ''}`,
            "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://cdn.jsdelivr.net https://unpkg.com",
            "media-src 'self' blob: data:", "frame-src https://challenges.cloudflare.com", 
            "font-src 'self' data:", `connect-src 'self' https: http://localhost:* http://127.0.0.1:*${dev ? ' ws: wss:' : ''}`,
            "object-src 'none'", "base-uri 'self'", dev ? "frame-ancestors 'self' https: http://localhost:*" : "frame-ancestors 'none'", "form-action 'self'", "manifest-src 'self'", "worker-src 'self' blob:", ...(dev ? [] : ["upgrade-insecure-requests"]),
          ].join('; ');
          const security = [
            { key: 'Content-Security-Policy', value: csp },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'X-Frame-Options', value: 'DENY' },
            { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
            { key: 'Referrer-Policy', value: 'no-referrer' },
            { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
            ...(!dev ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' }] : []),
          ];
          return [
            { source: '/:path*', headers: security },
            { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }, { key: 'Service-Worker-Allowed', value: '/' }] },
            { source: '/manifest.webmanifest', headers: [{ key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' }, { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
            { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
          ];
        },
        output: 'standalone' as const,
        outputFileTracingIncludes: { '/api/agents/*': ['./lib/agent-profiles/**/*.md'] },
      }),
  experimental: {
    // Tree-shake icon and animation barrels so the first chat paint ships far less JS.
    optimizePackageImports: ['lucide-react', 'motion', 'motion/react'],
  },
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
