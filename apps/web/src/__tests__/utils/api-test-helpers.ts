import { NextRequest } from 'next/server'

/**
 * Creates a mock NextRequest for testing API routes
 */
export function createMockRequest(
  url: string,
  options: {
    method?: string
    headers?: Record<string, string>
    body?: any
    searchParams?: Record<string, string>
  } = {}
) {
  const { method = 'GET', headers = {}, body, searchParams } = options

  const urlWithParams = new URL(url)
  if (searchParams) {
    Object.entries(searchParams).forEach(([key, value]) => {
      urlWithParams.searchParams.set(key, value)
    })
  }

  const init: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  }

  if (body) {
    init.body = JSON.stringify(body)
  }

  const request = new NextRequest(urlWithParams.toString(), init as any)
  
  // Mock the json() method
  ;(request as any).json = jest.fn().mockResolvedValue(body)
  
  return request
}

/**
 * Parses the JSON response from a NextResponse
 */
export async function parseJsonResponse(response: Response) {
  const text = await response.text()
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * Mock authenticated user for testing protected routes
 * @param userId - User ID to mock (defaults to TEST_USER_ID env var)
 */
export function mockAuthenticatedUser(userId?: string) {
  const testUserId = userId || process.env.TEST_USER_ID || 'test-user-id'
  const { createClient } = require('@/lib/supabase/server')
  createClient.mockReturnValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { 
          user: { 
            id: testUserId,
            email: 'test@example.com',
            app_metadata: { provider: 'google' },
            user_metadata: { 
              full_name: 'Test User',
              avatar_url: 'https://example.com/avatar.png' 
            }
          } 
        },
        error: null,
      }),
    },
  })
}

/**
 * Mock unauthenticated user
 */
export function mockUnauthenticatedUser() {
  const { createClient } = require('@/lib/supabase/server')
  createClient.mockReturnValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: null },
        error: { message: 'Unauthorized' },
      }),
    },
  })
}

/**
 * Mock file system for lesson/section routes
 */
export function mockFileSystem(files: Record<string, string>) {
  const { readFile, readdir } = require('fs/promises')
  
  readFile.mockImplementation((path: string) => {
    const content = files[path]
    if (content) {
      return Promise.resolve(content)
    }
    return Promise.reject(new Error(`File not found: ${path}`))
  })
  
  readdir.mockImplementation((path: string) => {
    const filesInDir = Object.keys(files)
      .filter(filePath => filePath.startsWith(path))
      .map(filePath => filePath.replace(path + '/', '').split('/')[0])
      .filter((file, index, self) => self.indexOf(file) === index)
    
    if (filesInDir.length > 0) {
      return Promise.resolve(filesInDir)
    }
    return Promise.reject(new Error(`Directory not found: ${path}`))
  })
}

/**
 * Reset all mocks
 */
export function resetAllMocks() {
  jest.clearAllMocks()
  jest.resetModules()
}
