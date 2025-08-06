import { POST } from '@/app/api/ai/chat/route'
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
    chat: jest.fn(),
  },
}))

describe('/api/ai/chat', () => {
  beforeEach(() => {
    resetAllMocks()
  })

  describe('POST', () => {
    it('should generate AI response for valid messages', async () => {
      const mockResponse = 'Ciao! Come stai?'
      const { aiService } = require('@/lib/ai-service')
      aiService.chat.mockResolvedValue(mockResponse)

      const messages = [
        { role: 'user', content: 'Hello' }
      ]

      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages, provider: 'google' }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.response).toBe(mockResponse)
      expect(aiService.chat).toHaveBeenCalledWith(messages, 'google')
    })

    it('should work with authenticated users', async () => {
      mockAuthenticatedUser()
      const { aiService } = require('@/lib/ai-service')
      aiService.chat.mockResolvedValue('Response')

      const messages = [{ role: 'user', content: 'Test' }]
      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.authenticated).toBe(true)
    })

    it('should work with unauthenticated users with limited messages', async () => {
      mockUnauthenticatedUser()
      const { aiService } = require('@/lib/ai-service')
      aiService.chat.mockResolvedValue('Response')

      // Create 10 messages (the anonymous limit)
      const messages = Array(10).fill(null).map((_, i) => ({
        role: i % 2 === 0 ? 'user' : 'assistant',
        content: `Message ${i}`
      }))

      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.authenticated).toBe(false)
    })

    it('should reject too many messages for unauthenticated users', async () => {
      mockUnauthenticatedUser()

      // Create 11 messages (exceeds anonymous limit)
      const messages = Array(11).fill(null).map((_, i) => ({
        role: i % 2 === 0 ? 'user' : 'assistant',
        content: `Message ${i}`
      }))

      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toContain('Too many messages')
      expect(data.error).toContain('Maximum 10 messages allowed')
    })

    it('should return 400 for missing messages', async () => {
      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { provider: 'google' }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Messages array is required')
    })

    it('should return 400 for invalid messages format', async () => {
      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages: 'not an array' }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Messages array is required')
    })

    it('should return 400 for invalid provider', async () => {
      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { 
          messages: [{ role: 'user', content: 'Hello' }],
          provider: 'invalid-provider'
        }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toContain('Invalid provider')
    })

    it('should sanitize message content', async () => {
      const { aiService } = require('@/lib/ai-service')
      aiService.chat.mockResolvedValue('Response')

      const messages = [{
        role: 'user',
        content: 'Hello\x00\x1F World' // Contains control characters
      }]

      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages }
      })

      const response = await POST(request)
      expect(response.status).toBe(200)
      
      // Check that sanitized content was passed
      expect(aiService.chat).toHaveBeenCalledWith(
        [{ role: 'user', content: 'Hello World' }],
        'google'
      )
    })

    it('should validate message structure', async () => {
      const messages = [{
        // Missing role
        content: 'Hello'
      }]

      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toContain('Message at index 0 must have role and content')
    })

    it('should enforce message length limits', async () => {
      const messages = [{
        role: 'user',
        content: 'a'.repeat(10001) // Exceeds max length
      }]

      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toContain('Message at index 0 exceeds maximum length')
    })

    it('should handle AI service errors', async () => {
      const { aiService } = require('@/lib/ai-service')
      aiService.chat.mockRejectedValue(new Error('AI service error'))

      const messages = [{ role: 'user', content: 'Hello' }]
      const request = createMockRequest('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        body: { messages }
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to generate AI response')
    })
  })
})
