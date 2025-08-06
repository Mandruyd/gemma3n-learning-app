import { POST } from '@/app/api/ai/generate/route'
import {
  createMockRequest,
  parseJsonResponse,
  mockAuthenticatedUser,
  mockUnauthenticatedUser,
  resetAllMocks,
} from '@/__tests__/utils/api-test-helpers'

// Mock the AI service
jest.mock('@/lib/ai-service', () => ({
  aiService: {
    generate: jest.fn(),
  },
}))

describe('/api/ai/generate', () => {
  beforeEach(() => {
    resetAllMocks()
  })

  describe('POST', () => {
    it('should generate AI content for valid prompt', async () => {
      const mockResponse = 'Generated content'
      const { aiService } = require('@/lib/ai-service')
      aiService.generate.mockResolvedValue(mockResponse)

      const prompt = 'Generate a story about learning Italian'
      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { prompt, provider: 'google' }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.response).toBe(mockResponse)
      expect(aiService.generate).toHaveBeenCalledWith(
        prompt,
        expect.objectContaining({
          provider: 'google',
          max_tokens: expect.any(Number),
          temperature: 0.7
        })
      )
    })

    it('should handle authenticated users with higher limits', async () => {
      mockAuthenticatedUser()
      const { aiService } = require('@/lib/ai-service')
      aiService.generate.mockResolvedValue('Response')

      const prompt = 'a'.repeat(5000) // Max for authenticated
      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { prompt, options: { max_tokens: 2000 } }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.authenticated).toBe(true)
      expect(aiService.generate).toHaveBeenCalledWith(
        prompt,
        expect.objectContaining({ max_tokens: 2000 })
      )
    })

    it('should limit prompt length for unauthenticated users', async () => {
      mockUnauthenticatedUser()

      const prompt = 'a'.repeat(1001) // Exceeds anonymous limit
      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { prompt }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toContain('Prompt too long')
      expect(data.error).toContain('Maximum 1000 characters allowed')
      expect(data.error).toContain('You provided 1001 characters')
    })

    it('should limit max tokens for unauthenticated users', async () => {
      mockUnauthenticatedUser()
      const { aiService } = require('@/lib/ai-service')
      aiService.generate.mockResolvedValue('Response')

      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { 
          prompt: 'Test prompt',
          options: { max_tokens: 1000 } // Will be capped at 500
        }
      })

      const response = await POST(request)
      expect(response.status).toBe(200)
      
      expect(aiService.generate).toHaveBeenCalledWith(
        'Test prompt',
        expect.objectContaining({ max_tokens: 500 })
      )
    })

    it('should return 400 for missing prompt', async () => {
      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { provider: 'google' }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Prompt is required and must be a string')
    })

    it('should return 400 for non-string prompt', async () => {
      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { prompt: 123 }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Prompt is required and must be a string')
    })

    it('should return 400 for invalid provider', async () => {
      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { 
          prompt: 'Test',
          provider: 'invalid-provider'
        }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toContain('Invalid provider')
    })

    it('should sanitize prompt content', async () => {
      const { aiService } = require('@/lib/ai-service')
      aiService.generate.mockResolvedValue('Response')

      const prompt = 'Hello\x00\x1F World' // Contains control characters
      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { prompt }
      })

      const response = await POST(request)
      expect(response.status).toBe(200)
      
      // Check that sanitized content was passed
      expect(aiService.generate).toHaveBeenCalledWith(
        'Hello World',
        expect.any(Object)
      )
    })

    it('should return 400 for empty prompt after sanitization', async () => {
      const prompt = '\x00\x1F\x7F' // Only control characters
      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { prompt }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Prompt cannot be empty after sanitization')
    })

    it('should clamp temperature between 0 and 2', async () => {
      const { aiService } = require('@/lib/ai-service')
      aiService.generate.mockResolvedValue('Response')

      // Test temperature too high
      let request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { 
          prompt: 'Test',
          options: { temperature: 5.0 }
        }
      })

      await POST(request)
      expect(aiService.generate).toHaveBeenCalledWith(
        'Test',
        expect.objectContaining({ temperature: 2.0 })
      )

      // Test temperature too low
      request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { 
          prompt: 'Test',
          options: { temperature: -1.0 }
        }
      })

      await POST(request)
      expect(aiService.generate).toHaveBeenCalledWith(
        'Test',
        expect.objectContaining({ temperature: 0 })
      )
    })

    it('should remove dangerous options', async () => {
      const { aiService } = require('@/lib/ai-service')
      aiService.generate.mockResolvedValue('Response')

      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { 
          prompt: 'Test',
          options: { 
            stop: ['bad'],
            stream: true,
            max_tokens: 100
          }
        }
      })

      await POST(request)
      
      const calledOptions = aiService.generate.mock.calls[0][1]
      expect(calledOptions.stop).toBeUndefined()
      expect(calledOptions.stream).toBeUndefined()
      expect(calledOptions.max_tokens).toBe(100) // Should keep safe options
    })

    it('should handle AI service errors', async () => {
      const { aiService } = require('@/lib/ai-service')
      aiService.generate.mockRejectedValue(new Error('AI service error'))

      const request = createMockRequest('http://localhost:3001/api/ai/generate', {
        method: 'POST',
        body: { prompt: 'Test' }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to generate AI response')
    })
  })
})
