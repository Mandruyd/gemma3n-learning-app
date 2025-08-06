import { GET, POST, PATCH, DELETE } from '@/app/api/user-progress/route'
import {
  createMockRequest,
  parseJsonResponse,
  mockAuthenticatedUser,
  mockUnauthenticatedUser,
  resetAllMocks,
} from '@/__tests__/utils/api-test-helpers'

// Mock UserProgressService
jest.mock('@/lib/services/user-progress-db', () => ({
  UserProgressService: {
    getUserProgress: jest.fn(),
    upsertUserProgress: jest.fn(),
    incrementXP: jest.fn(),
    incrementGems: jest.fn(),
  },
}))

describe('/api/user-progress', () => {
  const testUserId = process.env.TEST_USER_ID || 'test-user-id'
  const testProfileId = process.env.TEST_PROFILE_ID || 'test-profile-id'

  beforeEach(() => {
    resetAllMocks()
  })

  describe('GET', () => {
    it('should return user progress for authenticated user', async () => {
      mockAuthenticatedUser()
      
      const mockProgress = {
        userId: testUserId,
        profileId: testProfileId,
        selectedLanguage: 'it',
        totalXp: 100,
        gems: 50,
        streak: 5,
        isWordBankEnabled: true,
      }

      const { UserProgressService } = require('@/lib/services/user-progress-db')
      UserProgressService.getUserProgress.mockResolvedValue(mockProgress)

      const request = createMockRequest('http://localhost:3001/api/user-progress')
      const response = await GET(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.userId).toBe(testUserId)
      expect(data.data.profileId).toBeUndefined() // Should be removed
      expect(UserProgressService.getUserProgress).toHaveBeenCalledWith(testUserId)
    })

    it('should return empty data when no progress found', async () => {
      mockAuthenticatedUser()
      
      const { UserProgressService } = require('@/lib/services/user-progress-db')
      UserProgressService.getUserProgress.mockResolvedValue(null)

      const request = createMockRequest('http://localhost:3001/api/user-progress')
      const response = await GET(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.data).toBe(null)
      expect(data.message).toBe('No progress found')
    })

    it('should return 401 for unauthenticated user', async () => {
      mockUnauthenticatedUser()

      const request = createMockRequest('http://localhost:3001/api/user-progress')
      const response = await GET(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return 403 if user tries to access another user data', async () => {
      mockAuthenticatedUser()
      
      const mockProgress = {
        userId: 'other-user',
        profileId: 'other-profile',
        totalXp: 100,
      }

      const { UserProgressService } = require('@/lib/services/user-progress-db')
      UserProgressService.getUserProgress.mockResolvedValue(mockProgress)

      const request = createMockRequest('http://localhost:3001/api/user-progress')
      const response = await GET(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(403)
      expect(data.error).toBe('Forbidden')
    })
  })

  describe('POST', () => {
    it('should update user progress for authenticated user', async () => {
      mockAuthenticatedUser()
      
      const updateData = {
        selectedLanguage: 'it',
        totalXp: 200,
        gems: 75,
        completedLessonsIt: ['lesson-1', 'lesson-2'],
      }

      const mockUpdatedProgress = {
        userId: testUserId,
        profileId: testProfileId,
        ...updateData,
      }

      const { UserProgressService } = require('@/lib/services/user-progress-db')
      UserProgressService.upsertUserProgress.mockResolvedValue(mockUpdatedProgress)

      const request = createMockRequest('http://localhost:3001/api/user-progress', {
        method: 'POST',
        body: updateData,
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.profileId).toBeUndefined() // Should be removed
      expect(UserProgressService.upsertUserProgress).toHaveBeenCalledWith(
        testUserId,
        expect.objectContaining(updateData)
      )
    })

    it('should validate input data', async () => {
      mockAuthenticatedUser()

      const invalidData = {
        selectedLanguage: 'fr', // Invalid language
        totalXp: -100, // Negative XP
        gems: 1000000, // Too many gems
      }

      const request = createMockRequest('http://localhost:3001/api/user-progress', {
        method: 'POST',
        body: invalidData,
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid input')
      expect(data.details).toBeDefined()
    })

    it('should handle boostEndTime conversion', async () => {
      mockAuthenticatedUser()
      
      const updateData = {
        activeBoostMultiplier: 2,
        boostEndTime: 1234567890,
      }

      const { UserProgressService } = require('@/lib/services/user-progress-db')
      UserProgressService.upsertUserProgress.mockResolvedValue({
        userId: testUserId,
        ...updateData,
      })

      const request = createMockRequest('http://localhost:3001/api/user-progress', {
        method: 'POST',
        body: updateData,
      })

      await POST(request)

      expect(UserProgressService.upsertUserProgress).toHaveBeenCalledWith(
        testUserId,
        expect.objectContaining({
          activeBoostMultiplier: 2,
          boostEndTime: BigInt(1234567890),
        })
      )
    })

    it('should return 401 for unauthenticated user', async () => {
      mockUnauthenticatedUser()

      const request = createMockRequest('http://localhost:3001/api/user-progress', {
        method: 'POST',
        body: { totalXp: 100 },
      })

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return 400 for invalid JSON', async () => {
      mockAuthenticatedUser()

      const request = createMockRequest('http://localhost:3001/api/user-progress', {
        method: 'POST',
        body: { totalXp: 100 }
      })
      // Mock invalid JSON
      ;(request as any).json = jest.fn().mockRejectedValue(new Error('Invalid JSON'))

      const response = await POST(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid JSON')
    })
  })

  describe('PATCH', () => {
    it('should increment XP for authenticated user', async () => {
      mockAuthenticatedUser()
      
      const mockUpdatedProgress = {
        userId: testUserId,
        profileId: testProfileId,
        totalXp: 150,
      }

      const { UserProgressService } = require('@/lib/services/user-progress-db')
      UserProgressService.incrementXP.mockResolvedValue(mockUpdatedProgress)

      const request = createMockRequest('http://localhost:3001/api/user-progress/xp', {
        method: 'PATCH',
        body: { amount: 50 },
      })

      const response = await PATCH(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(UserProgressService.incrementXP).toHaveBeenCalledWith(testUserId, 50)
    })

    it('should increment gems for authenticated user', async () => {
      mockAuthenticatedUser()
      
      const mockUpdatedProgress = {
        userId: testUserId,
        profileId: testProfileId,
        gems: 75,
      }

      const { UserProgressService } = require('@/lib/services/user-progress-db')
      UserProgressService.incrementGems.mockResolvedValue(mockUpdatedProgress)

      const request = createMockRequest('http://localhost:3001/api/user-progress/gems', {
        method: 'PATCH',
        body: { amount: 25 },
      })

      const response = await PATCH(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(UserProgressService.incrementGems).toHaveBeenCalledWith(testUserId, 25)
    })

    it('should prevent too large XP increments', async () => {
      mockAuthenticatedUser()

      const request = createMockRequest('http://localhost:3001/api/user-progress/xp', {
        method: 'PATCH',
        body: { amount: 101 }, // Exceeds limit
      })

      const response = await PATCH(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('XP increment too large')
    })

    it('should prevent too large gem increments', async () => {
      mockAuthenticatedUser()

      const request = createMockRequest('http://localhost:3001/api/user-progress/gems', {
        method: 'PATCH',
        body: { amount: 51 }, // Exceeds limit
      })

      const response = await PATCH(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Gem increment too large')
    })

    it('should validate amount parameter', async () => {
      mockAuthenticatedUser()

      const request = createMockRequest('http://localhost:3001/api/user-progress/xp', {
        method: 'PATCH',
        body: { amount: -10 }, // Negative amount
      })

      const response = await PATCH(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid amount')
    })

    it('should return 404 for invalid endpoint', async () => {
      mockAuthenticatedUser()

      const request = createMockRequest('http://localhost:3001/api/user-progress/invalid', {
        method: 'PATCH',
        body: { amount: 10 },
      })

      const response = await PATCH(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(404)
      expect(data.error).toBe('Invalid endpoint')
    })

    it('should return 401 for unauthenticated user', async () => {
      mockUnauthenticatedUser()

      const request = createMockRequest('http://localhost:3001/api/user-progress/xp', {
        method: 'PATCH',
        body: { amount: 10 },
      })

      const response = await PATCH(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should handle update failures', async () => {
      mockAuthenticatedUser()
      
      const { UserProgressService } = require('@/lib/services/user-progress-db')
      UserProgressService.incrementXP.mockResolvedValue(null)

      const request = createMockRequest('http://localhost:3001/api/user-progress/xp', {
        method: 'PATCH',
        body: { amount: 10 },
      })

      const response = await PATCH(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(500)
      expect(data.error).toBe('Update failed')
    })
  })

  describe('DELETE', () => {
    it('should not allow DELETE method', async () => {
      const request = createMockRequest('http://localhost:3001/api/user-progress', {
        method: 'DELETE',
      })

      const response = await DELETE(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(405)
      expect(data.error).toBe('Method not allowed')
    })
  })
})
