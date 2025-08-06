# API Documentation

This directory contains Next.js API routes for the language learning app.

## API Structure

### Lesson Management
- **`/api/lessons/[lang]/[id]`**: Individual lesson data retrieval
- **`/api/sections/[lang]`**: Course structure and section information

### AI Integration
- **`/api/ai/chat`**: AI conversation endpoint for language practice
- **`/api/ai/generate`**: AI content generation endpoint

### Speech Services
- **`/api/speech`**: Text-to-speech endpoint with multiple provider support

### User Progress
- **`/api/user-progress`**: User progress management (GET, POST, PATCH)

## Key Features

### Lesson API (`lessons/[lang]/[id]/route.ts`)
Handles lesson data retrieval with backward compatibility:

#### ID Mapping System
Maps old lesson IDs to new hierarchical structure:
```typescript
'greetings-essentials' → 'sections/01-fundamentals/chapters/01-greetings/lessons/01-basic-greetings.json'
```

#### Features
- **Legacy Support**: Old lesson IDs continue to work through mapping
- **ID Override**: Returns lesson with requested ID, not file ID
- **Multiple Data Sources**: Searches through old structure, integrated lessons, and new course structure
- **Input Validation**: Validates language and lesson ID format

#### Caching Strategy
- **Browser Cache**: 1 hour max-age with stale-while-revalidate
- **ETags**: Efficient cache validation

### Sections API (`sections/[lang]/route.ts`)
Provides course structure and metadata:

#### Features
- **Course Metadata**: Loads from `course-metadata.json`
- **Section Tooltips**: Attempts to load additional section-specific metadata
- **Frontend Format**: Transforms to expected section structure with `lessonIds` array
- **Language Validation**: Ensures only 'it' and 'es' languages are supported

#### Response Format
```json
{
  "sections": [
    {
      "id": "section-id",
      "title": "Section Title",
      "description": "Section Description",
      "lessonIds": ["lesson1", "lesson2"],
      "tooltipSentences": ["sentence1", "sentence2"]
    }
  ]
}
```

### AI APIs (`ai/`)
Integration with multiple AI providers:

#### Chat API (`ai/chat/route.ts`)
- **Providers**: Supports google, openai, anthropic, ollama
- **Authentication**: Optional authentication with different limits for authenticated/anonymous users
- **Message Validation**: 
  - Validates message array format
  - Limits number of messages (authenticated: 50, anonymous: 10)
  - Sanitizes message content
  - Enforces maximum message length
- **Response Format**: Returns AI response with authentication status

#### Generation API (`ai/generate/route.ts`)
- **Providers**: Supports google, openai, anthropic, ollama
- **Authentication**: Optional authentication with different limits
- **Prompt Validation**:
  - Maximum prompt length (authenticated: 5000, anonymous: 1000 characters)
  - Sanitizes prompt content
- **Options Control**:
  - Limits max_tokens (authenticated: 2000, anonymous: 500)
  - Controls temperature (0-2.0)
  - Removes potentially dangerous options
- **Response Format**: Returns generated content with authentication status

### Speech API (`speech/route.ts`)
Text-to-speech conversion with multiple providers:

#### Supported Providers
1. **OpenAI**: 
   - Models: tts-1, tts-1-hd (fallback)
   - Voices: nova (default)
   
2. **LMNT**: 
   - Model: blizzard
   - Voices: ava (default)
   
3. **ElevenLabs**: 
   - Model: eleven_multilingual_v2
   - Extensive voice selection (40+ voices)
   - Output format: mp3_44100_128

#### Features
- **Authentication**: Optional with different text length limits
- **Text Validation**:
  - Maximum text length (authenticated: 2000, anonymous: 500 characters)
  - Sanitizes text content
- **Response Format**: Returns base64-encoded audio with MIME type

### User Progress API (`user-progress/route.ts`)
Manages user learning progress with authentication required:

#### Endpoints
1. **GET /api/user-progress**
   - Returns authenticated user's progress data
   - Removes sensitive fields (profileId)

2. **POST /api/user-progress**
   - Updates user progress with validation
   - Supports partial updates
   - Validates all fields with strict schemas

3. **PATCH /api/user-progress/xp** or **PATCH /api/user-progress/gems**
   - Single PATCH handler that checks the pathname
   - `/xp` endpoint: Increments user XP (max 100 per request)
   - `/gems` endpoint: Increments user gems (max 50 per request)

#### Security Features
- **Authentication Required**: All endpoints require valid authentication
- **User Isolation**: Users can only access/modify their own data
- **Input Validation**: Comprehensive validation using Zod schemas
- **Rate Limiting**: Handled by middleware

## Security Measures

### Authentication
- **Bearer Token Support**: For API clients
- **Cookie Support**: For browser requests
- **Optional Auth Routes**: AI and Speech APIs work with reduced limits for anonymous users

### Input Validation
- **Zod Schemas**: All inputs validated with strict schemas
- **Sanitization**: Control characters removed from text inputs
- **Length Limits**: Enforced based on authentication status
- **Type Safety**: TypeScript and runtime validation

### Rate Limiting
- Handled by middleware (see rate-limit-config.ts)
- Different limits for authenticated vs anonymous users
- Prevents API abuse

### Error Handling
- **Graceful Degradation**: Fallback options for failures
- **Safe Error Messages**: Internal errors not exposed to clients
- **Logging**: Detailed server-side logging for debugging

## Development Guidelines for New Routes

### Standard Route Pattern
When creating new API routes, follow this pattern:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAuth } from '@/lib/auth-utils';

// 1. Define input validation schemas
const inputSchema = z.object({
  field: z.string().min(1).max(100),
  // ... other fields
});

// 2. Main handler function
export async function METHOD(request: NextRequest) {
  try {
    // 3. Authentication (if required)
    const auth = await verifyAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 4. Parse and validate input
    const body = await request.json();
    const validation = inputSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { 
          error: 'Invalid input',
          details: validation.error.format()
        },
        { status: 400 }
      );
    }

    // 5. Business logic
    const result = await processRequest(validation.data);

    // 6. Return success response
    return NextResponse.json({ 
      data: result,
      success: true 
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

### API Conventions

1. **URL Structure**
   - Use kebab-case for URLs: `/api/user-progress`, not `/api/userProgress`
   - Use dynamic segments for IDs: `/api/[resource]/[id]`
   - Group related endpoints: `/api/ai/chat`, `/api/ai/generate`

2. **HTTP Methods**
   - GET: Retrieve data (idempotent)
   - POST: Create new resources or perform actions
   - PATCH: Partial updates
   - PUT: Full replacement (rarely used)
   - DELETE: Remove resources

3. **Response Format**
   ```json
   {
     "data": { ... },      // For successful responses
     "error": "...",       // For error responses
     "success": true,      // Optional success indicator
     "authenticated": true // For auth-optional endpoints
   }
   ```

4. **Status Codes**
   - 200: Success
   - 400: Bad Request (validation errors)
   - 401: Unauthorized
   - 403: Forbidden
   - 404: Not Found
   - 405: Method Not Allowed
   - 500: Internal Server Error

5. **Validation Best Practices**
   - Always validate inputs with Zod schemas
   - Sanitize text inputs (remove control characters)
   - Set reasonable limits (length, size, count)
   - Return detailed validation errors in development

6. **Security Checklist**
   - [ ] Authentication required?
   - [ ] Input validation implemented?
   - [ ] Rate limiting configured?
   - [ ] Sensitive data filtered from responses?
   - [ ] Error messages don't leak internal details?
   - [ ] CORS properly configured?

7. **Performance Considerations**
   - Add caching headers where appropriate
   - Use ETags for conditional requests
   - Implement pagination for list endpoints
   - Consider response size limits

### Testing Guidelines

1. **Unit Tests** - Test validation logic and business rules
2. **Integration Tests** - Test full request/response cycle
3. **Security Tests** - Test auth, validation, and rate limits
4. **Load Tests** - Test performance under load

### Running API Tests

The project includes comprehensive Jest tests for all API routes. To run tests:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test src/__tests__/api/lessons

# Run tests matching pattern
npm test -- --testNamePattern="should return lesson data"
```

#### Test Structure
Tests are located in `src/__tests__/api/` with the following structure:
- `lessons/[lang]/[id]/route.test.ts` - Lesson API tests
- `sections/[lang]/route.test.ts` - Sections API tests
- `ai/chat/route.test.ts` - AI Chat API tests
- `ai/generate/route.test.ts` - AI Generation API tests
- `speech/route.test.ts` - Speech API tests
- `user-progress/route.test.ts` - User Progress API tests

#### Test Utilities
Helper functions are available in `src/__tests__/utils/api-test-helpers.ts`:
- `createMockRequest()` - Create mock NextRequest objects
- `parseJsonResponse()` - Parse Response objects
- `mockAuthenticatedUser()` - Mock authenticated user context
- `mockUnauthenticatedUser()` - Mock unauthenticated user context
- `mockFileSystem()` - Mock file system for lesson/section tests
- `resetAllMocks()` - Reset all Jest mocks

#### Writing New Tests
When adding new API routes, create corresponding tests following this pattern:

```typescript
import { GET, POST } from '@/app/api/your-route/route'
import {
  createMockRequest,
  parseJsonResponse,
  mockAuthenticatedUser,
  resetAllMocks,
} from '@/__tests__/utils/api-test-helpers'

describe('/api/your-route', () => {
  beforeEach(() => {
    resetAllMocks()
  })

  describe('GET', () => {
    it('should handle valid requests', async () => {
      mockAuthenticatedUser('user-123')
      
      const request = createMockRequest('http://localhost:3001/api/your-route')
      const response = await GET(request)
      const data = await parseJsonResponse(response)

      expect(response.status).toBe(200)
      expect(data).toMatchObject({
        // Expected response shape
      })
    })

    it('should validate input', async () => {
      const request = createMockRequest('http://localhost:3001/api/your-route', {
        method: 'GET',
        searchParams: { invalid: 'param' }
      })
      
      const response = await GET(request)
      expect(response.status).toBe(400)
    })

    it('should require authentication', async () => {
      mockUnauthenticatedUser()
      
      const request = createMockRequest('http://localhost:3001/api/your-route')
      const response = await GET(request)
      
      expect(response.status).toBe(401)
    })
  })
})
```

#### Test Coverage Goals
- All endpoints should have tests for:
  - ✅ Happy path (valid inputs, expected outputs)
  - ✅ Input validation (invalid/missing parameters)
  - ✅ Authentication (if required)
  - ✅ Error handling (service failures, edge cases)
  - ✅ Security measures (sanitization, limits)

#### Testing Authentication with Google Login

Since the app uses Google OAuth exclusively, the tests mock the authentication layer at the Supabase level. This approach:

1. **Mocks Supabase Auth**: Tests mock the `createClient().auth.getUser()` method to simulate authenticated/unauthenticated states
2. **No Real Google Login**: Tests don't require actual Google OAuth flow
3. **Simulates Google Provider**: Mock user objects include `app_metadata: { provider: 'google' }` to match production behavior
4. **Environment Variables**: Use `.env.test` for test-specific configuration:
   ```bash
   cp .env.test.example .env.test
   # Edit .env.test with your test values
   ```

The authentication mocking allows testing all auth-protected routes without needing:
- Valid Google OAuth tokens
- Active Google accounts
- Network calls to Google services

This makes tests fast, reliable, and independent of external services.

### Common Patterns

1. **Authentication-Optional Endpoints**
   ```typescript
   const auth = await verifyAuth(request);
   const isAuthenticated = !!auth;
   // Different limits/features based on auth status
   ```

2. **Pagination**
   ```typescript
   const page = parseInt(searchParams.get('page') || '1');
   const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
   ```

3. **File Uploads**
   ```typescript
   const formData = await request.formData();
   const file = formData.get('file') as File;
   ```

4. **Streaming Responses**
   ```typescript
   return new Response(stream, {
     headers: { 'Content-Type': 'text/event-stream' }
   });
   ```

### Adding New Routes

1. Create route file: `src/app/api/[category]/[endpoint]/route.ts`
2. Implement handlers following the standard pattern
3. Add comprehensive input validation
4. Update this README with endpoint documentation
5. Add tests for the new endpoint
6. Configure rate limiting if needed
