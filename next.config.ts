import type { NextConfig } from 'next'

// GitHub Pages serves the site from a folder. BASE_PATH= builds it for the root of a domain.
const basePath = process.env.BASE_PATH ?? (process.env.NODE_ENV === 'production' ? '/KhoaForge' : '')

const config: NextConfig = {
  output: 'export',
  basePath,
  // Every page becomes <page>/index.html, which any static host can serve.
  trailingSlash: true,
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // Previews run in a sandbox with an origin of its own, so fonts need this header. GitHub Pages
  // and scripts/serve.ts send it too. The export itself cannot contain headers.
  ...(process.env.NODE_ENV === 'development' && {
    headers: async () => [{ source: '/_next/static/media/:file*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] }],
  }),
}

export default config
