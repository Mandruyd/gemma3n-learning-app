import '@testing-library/jest-dom'
import { loadEnvConfig } from '@next/env'

// Load environment variables
const projectDir = process.cwd()
loadEnvConfig(projectDir)

// Set up test environment variables if not already set
process.env.TEST_USER_ID = process.env.TEST_USER_ID || 'test-user-id'
process.env.TEST_PROFILE_ID = process.env.TEST_PROFILE_ID || 'test-profile-id'
process.env.TEST_API_KEY = process.env.TEST_API_KEY || 'test-api-key'

// Mock Next.js modules
jest.mock('next/server', () => ({
  NextRequest: jest.fn().mockImplementation((url, init) => {
    const request = new Request(url, init)
    return Object.assign(request, {
      nextUrl: new URL(url),
      cookies: {
        get: jest.fn(),
        set: jest.fn(),
        delete: jest.fn(),
      },
    })
  }),
  NextResponse: {
    json: jest.fn((body, init) => ({
      ...new Response(JSON.stringify(body), {
        ...init,
        headers: {
          'content-type': 'application/json',
          ...(init?.headers || {}),
        },
      }),
      headers: new Headers(init?.headers || {}),
    })),
    error: jest.fn(() => new Response(null, { status: 500 })),
    redirect: jest.fn((url) => new Response(null, {
      status: 302,
      headers: { Location: url.toString() },
    })),
  },
}))

// Mock Supabase
jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(() => ({
    auth: {
      getUser: jest.fn(),
    },
  })),
}))

// Mock AI service
jest.mock('@/lib/ai-service', () => ({
  aiService: {
    chat: jest.fn(),
    generate: jest.fn(),
  },
}))

// Mock file system for API routes that read files
jest.mock('fs/promises', () => ({
  readFile: jest.fn(),
  readdir: jest.fn(),
}))

// Global test utilities
global.fetch = jest.fn()

// Silence console errors during tests
const originalError = console.error
beforeAll(() => {
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render')
    ) {
      return
    }
    originalError.call(console, ...args)
  }
})

afterAll(() => {
  console.error = originalError
})
