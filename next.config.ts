import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Voorkomt trailing-slash redirect loops in Netlify's preview proxy
  trailingSlash: false,
  async redirects() {
    return [
      // De beurspagina is opgegaan in de evenementen-terugblikken
      { source: '/beurs-2026', destination: '/evenementen/beurs-2026', permanent: true },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.ctfassets.net',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'downloads.ctfassets.net',
        pathname: '/**',
      },
    ],
  },
}

export default nextConfig
