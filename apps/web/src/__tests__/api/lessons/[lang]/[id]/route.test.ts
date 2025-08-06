import { GET } from '@/app/api/lessons/[lang]/[id]/route'
import {
  createMockRequest,
  parseJsonResponse,
  mockFileSystem,
  resetAllMocks,
} from '@/__tests__/utils/api-test-helpers'
import path from 'path'

describe('/api/lessons/[lang]/[id]', () => {
  beforeEach(() => {
    resetAllMocks()
  })

  describe('GET', () => {
    it('should return lesson data for valid lesson ID', async () => {
      const mockLesson = {
        id: 'greetings-essentials',
        title: 'Basic Greetings',
        icon: 'BookOpen',
        exercises: [],
      }

      const lessonPath = path.join(process.cwd(), 'public/data/courses/it/sections/01-fundamentals/chapters/01-greetings/lessons/01-basic-greetings.json')
      mockFileSystem({
        [lessonPath]: JSON.stringify(mockLesson),
      })

      const request = createMockRequest('http://localhost:3001/api/lessons/it/greetings-essentials')
      const params = Promise.resolve({ lang: 'it', id: 'greetings-essentials' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.id).toBe('greetings-essentials')
      expect(data.title).toBe('Basic Greetings')
    })

    it('should return 400 for invalid language', async () => {
      const request = createMockRequest('http://localhost:3001/api/lessons/fr/greetings-essentials')
      const params = Promise.resolve({ lang: 'fr', id: 'greetings-essentials' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid parameters')
    })

    it('should return 400 for invalid lesson ID format', async () => {
      const request = createMockRequest('http://localhost:3001/api/lessons/it/invalid@id')
      const params = Promise.resolve({ lang: 'it', id: 'invalid@id' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid parameters')
    })

    it('should return 404 when lesson is not found', async () => {
      mockFileSystem({})

      const request = createMockRequest('http://localhost:3001/api/lessons/it/non-existent')
      const params = Promise.resolve({ lang: 'it', id: 'non-existent' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(404)
      expect(data.error).toBe('Lesson not found')
    })

    it('should use lesson ID mapping for legacy IDs', async () => {
      const mockLesson = {
        id: '01-basic-greetings',
        title: 'Basic Greetings',
        icon: 'BookOpen',
      }

      const lessonPath = path.join(process.cwd(), 'public/data/courses/it/sections/01-fundamentals/chapters/01-greetings/lessons/01-basic-greetings.json')
      mockFileSystem({
        [lessonPath]: JSON.stringify(mockLesson),
      })

      const request = createMockRequest('http://localhost:3001/api/lessons/it/greetings-essentials')
      const params = Promise.resolve({ lang: 'it', id: 'greetings-essentials' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      // Should override the file ID with the requested ID
      expect(data.id).toBe('greetings-essentials')
    })

    it('should load from old lesson structure', async () => {
      const mockLesson = { id: 'test', title: 'Test Lesson' }
      
      const oldStructurePath = path.join(process.cwd(), 'public/data/lessons_it.json')
      mockFileSystem({
        [oldStructurePath]: JSON.stringify({ lessons: [mockLesson] }),
      })

      const request = createMockRequest('http://localhost:3001/api/lessons/it/test')
      const params = Promise.resolve({ lang: 'it', id: 'test' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.id).toBe('test')
      expect(data.title).toBe('Test Lesson')
    })

    it('should include cache headers', async () => {
      const mockLesson = { id: 'test', title: 'Test' }
      const oldStructurePath = path.join(process.cwd(), 'public/data/lessons_it.json')
      mockFileSystem({
        [oldStructurePath]: JSON.stringify({ lessons: [mockLesson] }),
      })

      const request = createMockRequest('http://localhost:3001/api/lessons/it/test')
      const params = Promise.resolve({ lang: 'it', id: 'test' })
      
      const response = await GET(request, { params })

      expect(response.headers.get('Cache-Control')).toBe('public, max-age=3600, stale-while-revalidate=86400')
      expect(response.headers.get('ETag')).toBe('"test-it"')
    })
  })
})
