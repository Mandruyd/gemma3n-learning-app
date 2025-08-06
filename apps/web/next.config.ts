import type { NextConfig } from 'next'
import { withSentryConfig } from '@sentry/nextjs'
import path from 'path'

const nextConfig: NextConfig = {
  // Remove standalone output for now to fix Docker build
  // output: 'standalone', 
  
  // Skip static optimization if SKIP_STATIC_OPTIMIZATION is set
  ...(process.env.SKIP_STATIC_OPTIMIZATION && {
    generateStaticParams: false,
    // Force all pages to be server-rendered
    experimental: {
      ...({} as any).experimental,
      isrMemoryCacheSize: 0,
    },
  }),
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
    clientTraceMetadata: ['clientTraceMetadata'],
  },
  // Webpack configuration to handle Prisma client in Docker builds
  webpack: (config, { isServer, webpack }) => {
    if (isServer) {
      // Handle Prisma client during server builds
      config.externals = config.externals || []
      config.externals.push('_http_common')
      
      // Add fallback for binary files
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      }
    }
    return config
  },
  // Disable linting during build (we run it separately)
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Disable type checking during build (we run it separately)
  typescript: {
    ignoreBuildErrors: true,
  },
}

// Sentry configuration options
const sentryWebpackPluginOptions = {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT_WEB,
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Transpiles SDK to be compatible with IE11 (increases bundle size)
  transpileClientSDK: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers (increases server load)
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  // Hides source maps from generated client bundles
  hideSourceMaps: true,

  // Automatically tree-shake Sentry logger statements to reduce bundle size
  disableLogger: true,
}

export default withSentryConfig(nextConfig, sentryWebpackPluginOptions)
