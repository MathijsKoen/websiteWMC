import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  trailingSlash: false,
  async redirects() {
    return [
      // De beurspagina is opgegaan in de evenementen-terugblikken
      { source: '/beurs-2026', destination: '/evenementen/beurs-2026', permanent: true },
    ]
  },
  images: {
    loader: 'custom',
    loaderFile: './lib/contentful-loader.ts',
  },
}

export default nextConfig
import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
