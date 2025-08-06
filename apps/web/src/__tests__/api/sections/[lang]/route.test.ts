import { GET } from '@/app/api/sections/[lang]/route'
import {
  createMockRequest,
  parseJsonResponse,
  mockFileSystem,
  resetAllMocks,
} from '@/__tests__/utils/api-test-helpers'
import path from 'path'

describe('/api/sections/[lang]', () => {
  beforeEach(() => {
    resetAllMocks()
  })

  describe('GET', () => {
    it('should return sections data for valid language', async () => {
      const mockCourseData = {
        sections: [
          {
            id: '01-fundamentals',
            title: 'Fundamentals',
            description: 'Basic concepts',
            lessons: [
              { id: 'greetings-essentials' },
              { id: 'common-numbers' }
            ]
          },
          {
            id: '02-daily-life',
            title: 'Daily Life',
            description: 'Everyday situations',
            lessons: [
              { id: 'family-members' }
            ]
          }
        ]
      }

      const courseMetadataPath = path.join(process.cwd(), 'public/data/courses/it/course-metadata.json')
      mockFileSystem({
        [courseMetadataPath]: JSON.stringify(mockCourseData),
      })

      const request = createMockRequest('http://localhost:3001/api/sections/it')
      const params = Promise.resolve({ lang: 'it' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.sections).toHaveLength(2)
      expect(data.sections[0].id).toBe('01-fundamentals')
      expect(data.sections[0].lessonIds).toEqual(['greetings-essentials', 'common-numbers'])
      expect(data.sections[1].lessonIds).toEqual(['family-members'])
    })

    it('should load section tooltips from section metadata', async () => {
      const mockCourseData = {
        sections: [{
          id: '01-fundamentals',
          title: 'Fundamentals',
          description: 'Basic concepts',
          lessons: []
        }]
      }

      const mockSectionData = {
        tooltipSentences: ['Ciao!', 'Buongiorno!']
      }

      const courseMetadataPath = path.join(process.cwd(), 'public/data/courses/it/course-metadata.json')
      const sectionMetadataPath = path.join(process.cwd(), 'public/data/courses/it/sections/01-fundamentals/section-metadata.json')
      
      mockFileSystem({
        [courseMetadataPath]: JSON.stringify(mockCourseData),
        [sectionMetadataPath]: JSON.stringify(mockSectionData),
      })

      const request = createMockRequest('http://localhost:3001/api/sections/it')
      const params = Promise.resolve({ lang: 'it' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data.sections[0].tooltipSentences).toEqual(['Ciao!', 'Buongiorno!'])
    })

    it('should return 400 for invalid language', async () => {
      const request = createMockRequest('http://localhost:3001/api/sections/fr')
      const params = Promise.resolve({ lang: 'fr' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid parameters')
    })

    it('should return 404 when course metadata is not found', async () => {
      mockFileSystem({})

      const request = createMockRequest('http://localhost:3001/api/sections/it')
      const params = Promise.resolve({ lang: 'it' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(404)
      expect(data.error).toBe('Sections not found')
    })

    it('should handle missing section metadata gracefully', async () => {
      const mockCourseData = {
        sections: [{
          id: '01-fundamentals',
          title: 'Fundamentals',
          description: 'Basic concepts',
          lessons: [],
          tooltipSentences: ['Default tooltip']
        }]
      }

      const courseMetadataPath = path.join(process.cwd(), 'public/data/courses/it/course-metadata.json')
      mockFileSystem({
        [courseMetadataPath]: JSON.stringify(mockCourseData),
      })

      const request = createMockRequest('http://localhost:3001/api/sections/it')
      const params = Promise.resolve({ lang: 'it' })
      
      const response = await GET(request, { params })
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      // Should use tooltips from course metadata when section metadata fails
      expect(data.sections[0].tooltipSentences).toEqual(['Default tooltip'])
    })

    it('should include cache headers', async () => {
      const mockCourseData = { sections: [] }
      const courseMetadataPath = path.join(process.cwd(), 'public/data/courses/it/course-metadata.json')
      mockFileSystem({
        [courseMetadataPath]: JSON.stringify(mockCourseData),
      })

      const request = createMockRequest('http://localhost:3001/api/sections/it')
      const params = Promise.resolve({ lang: 'it' })
      
      const response = await GET(request, { params })

      expect(response.headers.get('Cache-Control')).toBe('public, max-age=1800, stale-while-revalidate=3600')
      expect(response.headers.get('ETag')).toBe('"sections-it"')
    })
  })
})
