// \microai-frontend\next.config.mjs

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '',
        pathname: '/users/media/**',
      },
    ],
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    loader: 'custom',
    loaderFile: './image_loader.js',
  },
  distDir: '.next',
  // Stop `next dev` from generating an AGENTS.md; CLAUDE.md is maintained by hand.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  sassOptions: {
    includePaths: ['./src/styles'],
  }
};

export default nextConfig;
