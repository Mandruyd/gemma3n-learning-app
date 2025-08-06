# Core Libraries Documentation

This directory contains the foundational libraries and utilities that power the language learning application. These modules handle everything from AI integration to data management, authentication, and performance optimization.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      Core Libraries                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────┐    ┌────────────────┐    ┌──────────────┐ │
│  │  AI Services   │    │ Speech Services │    │  Languages   │ │
│  │  • Chat        │    │  • TTS          │    │  • Config    │ │
│  │  • Generate    │    │  • Providers    │    │  • Types     │ │
│  └───────┬────────┘    └────────┬────────┘    └──────┬───────┘ │
│          │                       │                     │         │
│          ▼                       ▼                     ▼         │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              API Layer (Rate Limited)                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌────────────────┐    ┌────────────────┐    ┌──────────────┐ │
│  │ Data Management│    │  Auth & DB      │    │  Utilities   │ │
│  │ • Lessons      │    │  • Supabase     │    │  • Utils     │ │
│  │ • Types        │    │  • Prisma       │    │  • Query     │ │
│  └────────────────┘    └────────────────┘    └──────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Core Services

### 1. AI Integration

#### AI Service Client (`ai-service-client.ts`)
Client-side wrapper for AI operations. Ensures API keys remain server-side.

**Methods:**
```typescript
// Chat with AI
aiServiceClient.chat(messages: Message[], provider?: 'google' | 'openai'): Promise<string>

// Generate text
aiServiceClient.generate(
  prompt: string, 
  options?: {
    temperature?: number
    top_p?: number
    max_tokens?: number
    provider?: 'google' | 'openai'
  }
): Promise<string>
```

**Usage Example:**
```typescript
// AI Conversation
const response = await aiServiceClient.chat([
  { role: 'system', content: 'You are a language tutor...' },
  { role: 'user', content: 'Ciao, come stai?' }
], 'google')

// Text Generation
const translation = await aiServiceClient.generate(
  'Translate to English: "Mi piace la pizza"',
  { temperature: 0.3, max_tokens: 100 }
)
```

#### AI Service (`ai-service.ts`)
Server-side AI integration supporting multiple providers.

**Supported Providers:**
- **Google Generative AI** (Gemini 1.5 Flash)
- **OpenAI** (GPT-3.5 Turbo)

**Features:**
- Provider abstraction
- Error handling with fallbacks
- Token management
- Response formatting

#### AI Configuration (`ai-config.ts`)
Manages API keys and provider settings.

```typescript
interface AIConfig {
  provider: 'google' | 'openai'
  apiKey: string
  model?: string
  temperature?: number
  maxTokens?: number
}
```

### 2. Speech Services

#### Speech Service (`speech-service.ts`)
Text-to-speech functionality with multiple provider support.

**Providers:**
- **OpenAI TTS** - 6 voices (alloy, echo, fable, onyx, nova, shimmer)
- **LMNT** - 2 voices (ava, morgan)
- **ElevenLabs** - 40+ voices

**Features:**
- Audio caching for performance
- Base64 audio streaming
- Error recovery
- Provider-specific voice selection

**Usage:**
```typescript
await speechService.generateAndPlaySpeech(
  "Buongiorno! Come stai?",
  {
    provider: 'openai',
    voice: 'nova'
  }
)

// Clear cache when needed
speechService.clearCache()
```

**Audio Processing:**
1. Text → API request
2. API → Base64 audio
3. Base64 → Blob conversion
4. Blob → Audio playback
5. Cache for reuse

### 3. Language Management

#### Languages Configuration (`languages.ts`)
Central configuration for supported languages.

**Language Interface:**
```typescript
interface Language {
  code: string        // ISO 639-1 code
  name: string        // English name
  nativeName: string  // Native name
  flag: string        // Emoji flag
  available: boolean  // Currently enabled
}
```

**Supported Languages:**
- ✅ Italian (`it`)
- ✅ Spanish (`es`)
- 🔜 French (`fr`)
- 🔜 German (`de`)
- 🔜 Portuguese (`pt`)
- 🔜 Japanese (`ja`)
- 🔜 Chinese (`zh`)
- 🔜 Korean (`ko`)

**Helper Functions:**
```typescript
// Get available languages
getAvailableLanguages(): Language[]

// Get language details
getLanguageByCode(code: string): Language | undefined
getLanguageName(code: string): string
getNativeLanguageName(code: string): string

// Validation
isLanguageSupported(code: string): boolean
isValidLanguageCode(code: string): code is LanguageCode
```

#### Language Utilities (`language-utils.ts`)
Additional language-related helper functions.

```typescript
// Display name formatting
getLanguageDisplayName(code: string): string

// Flag emoji helpers
getLanguageFlag(code: string): string

// Locale formatting
formatLocale(languageCode: string, countryCode?: string): string
```

### 4. Data Management

#### Lesson System (`lessons.ts`)
Core lesson loading and management.

**Architecture:**
```
Course
  └── Section (e.g., "Fundamentals")
      └── Chapter (e.g., "Greetings")
          └── Lesson (e.g., "Basic Greetings")
              └── Exercises (Multiple types)
```

**Key Functions:**
```typescript
// Load sections for a language
loadSections(lang: LanguageCode): Promise<Section[]>

// Get specific lesson
getLesson(lessonId: string, lang: LanguageCode): Promise<Lesson>

// Progress tracking
getLessonProgress(lessonId: string): LessonProgress
```

#### Multi-language Support (`lessons-multilang.ts`)
Extends lesson system for multiple languages.

**Features:**
- Dynamic language switching
- Fallback content loading
- Translation management
- Progress synchronization

#### Type Definitions (`types.ts`)
Central TypeScript interfaces for the application.

**Core Types:**
```typescript
// Exercise types
type ExerciseType = 
  | 'multiple-choice'
  | 'fill-in-the-blank'
  | 'sentence-translation'
  | 'ai-conversation'
  | 'verb-conjugation'
  // ... more types

// Exercise interfaces
interface Exercise {
  id: string
  type: ExerciseType
  question: string
  difficulty: 'easy' | 'medium' | 'hard'
  xpReward: number
}

// Lesson structure
interface Lesson {
  id: string
  title: string
  description: string
  exercises: Exercise[]
  requiredXP: number
  gemRewardOnCompletion?: number
}

// User progress
interface UserProgress {
  userId: string
  completedLessons: string[]
  unlockedLessons: string[]
  totalXP: number
  currentStreak: number
}
```

### 5. Database & Authentication

#### Supabase Client (`supabaseClient.ts`)
Main database client for authentication and data.

**Features:**
- Authentication management
- Real-time subscriptions
- Row-level security
- File storage

**Usage:**
```typescript
// Authentication
const { user } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
})

// Data operations
const { data } = await supabase
  .from('user_progress')
  .select('*')
  .eq('user_id', user.id)
```

#### Supabase Utilities (`supabase/`)
Server and client-specific Supabase configurations.

- `server.ts` - Server-side client with service role
- `client.ts` - Browser-safe client

#### Prisma Client (`prisma.ts`)
ORM for type-safe database operations.

```typescript
// Singleton pattern
const prismaClientSingleton = () => {
  return new PrismaClient()
}

// Usage
const user = await prisma.user.findUnique({
  where: { id: userId },
  include: { progress: true }
})
```

#### Auth Utilities (`auth-utils.ts`)
Authentication helper functions.

```typescript
// Get current user
getCurrentUser(): Promise<User | null>

// Check authentication
requireAuth(): Promise<User>

// Role checking
hasRole(user: User, role: string): boolean
```

### 6. Performance & Utilities

#### Query Client (`query-client.ts`)
TanStack Query configuration for data fetching.

**Configuration:**
```typescript
{
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,      // 5 minutes
      cacheTime: 1000 * 60 * 10,     // 10 minutes
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
}
```

#### Performance Utilities (`performance-utils.ts`)
Performance monitoring and optimization helpers.

```typescript
// Measure execution time
measurePerformance<T>(
  name: string,
  fn: () => T
): T

// Debounce function calls
debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): T

// Throttle function calls
throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): T
```

#### General Utilities (`utils.ts`)
Common utility functions.

```typescript
// Class name merging (uses clsx + tailwind-merge)
cn(...inputs: ClassValue[]): string

// Example usage
cn('px-4 py-2', condition && 'bg-blue-500', {
  'text-white': isActive,
  'opacity-50': isDisabled
})
```

### 7. Rate Limiting

#### Rate Limit Configuration (`rate-limit-config.ts`)
Defines API rate limits for different user types.

**Limits:**
```typescript
// Authenticated users
- Chat: 30 requests/minute
- Generate: 50 requests/minute  
- Speech: 20 requests/minute

// Anonymous users
- Chat: 5 requests/minute
- Generate: 10 requests/minute
- Speech: 5 requests/minute
```

**Input Constraints:**
```typescript
// Text-to-speech: Max 500 characters
// Chat messages: Max 2000 characters, 20 messages
// Generation: Max 2000 prompt chars, 2000 output tokens
```

### 8. Reference Data

#### Reference Data Management (`reference-data.ts`)
Quick reference content and phrases.

**Categories:**
- Common phrases
- Grammar rules
- Cultural notes
- Pronunciation guides

## Integration Patterns

### 1. AI-Powered Exercise Flow

```typescript
// 1. Initialize exercise
const exercise: AIConversationExercise = {
  type: 'ai-conversation',
  context: 'Restaurant ordering',
  targetLanguage: 'it'
}

// 2. Start conversation
const response = await aiServiceClient.chat(
  messages,
  settings.aiProvider
)

// 3. Generate speech
await speechService.generateAndPlaySpeech(
  response,
  { 
    provider: settings.speechProvider,
    voice: settings.voice 
  }
)

// 4. Evaluate performance
const feedback = await aiServiceClient.generate(
  `Evaluate this Italian conversation: ${transcript}`
)
```

### 2. Data Loading Pattern

```typescript
// Use React Query for caching
const { data: sections } = useQuery({
  queryKey: ['sections', language],
  queryFn: () => loadSections(language),
  staleTime: 1000 * 60 * 30 // 30 minutes
})

// Prefetch next lesson
queryClient.prefetchQuery({
  queryKey: ['lesson', nextLessonId, language],
  queryFn: () => getLesson(nextLessonId, language)
})
```

### 3. Authentication Flow

```typescript
// 1. Check authentication
const user = await getCurrentUser()

// 2. Load user-specific data
if (user) {
  // Authenticated path
  const progress = await prisma.userProgress.findUnique({
    where: { userId: user.id }
  })
} else {
  // Anonymous path
  const progress = localStorage.getItem('anonymousProgress')
}

// 3. Apply rate limits
const rateLimit = user 
  ? RATE_LIMITS.authenticated 
  : RATE_LIMITS.anonymous
```

## Error Handling

### AI Service Errors

```typescript
try {
  const response = await aiServiceClient.chat(messages)
} catch (error) {
  if (error.message.includes('quota')) {
    // Handle quota exceeded
    showError('Daily AI limit reached. Try again tomorrow.')
  } else if (error.message.includes('API key')) {
    // Handle missing configuration
    showError('AI service not configured.')
  } else {
    // Generic error
    showError('AI service temporarily unavailable.')
  }
}
```

### Speech Service Errors

```typescript
try {
  await speechService.generateAndPlaySpeech(text, options)
} catch (error) {
  if (error.message.includes('Audio format not supported')) {
    // Browser compatibility issue
    showError('Your browser does not support audio playback.')
  } else {
    // Fallback to text display
    showTranscript(text)
  }
}
```

## Testing

### Unit Testing

```typescript
// Mock AI service
jest.mock('@/lib/ai-service-client', () => ({
  aiServiceClient: {
    chat: jest.fn().mockResolvedValue('Ciao! Come posso aiutarti?'),
    generate: jest.fn().mockResolvedValue('Hello! How can I help you?')
  }
}))

// Test AI integration
it('should handle AI chat', async () => {
  const response = await aiServiceClient.chat([
    { role: 'user', content: 'Hello' }
  ])
  expect(response).toBeTruthy()
})
```

### Integration Testing

```typescript
// Test full exercise flow
it('should complete AI conversation exercise', async () => {
  // 1. Start conversation
  const firstMessage = await startConversation(exercise)
  
  // 2. Send user response
  const aiResponse = await sendMessage('Vorrei ordinare una pizza')
  
  // 3. Verify speech generation
  expect(speechService.generateAndPlaySpeech).toHaveBeenCalledWith(
    aiResponse,
    expect.any(Object)
  )
  
  // 4. Complete exercise
  const result = await completeExercise()
  expect(result.xpEarned).toBeGreaterThan(0)
})
```

## Best Practices

1. **API Key Security**: Never expose API keys client-side
2. **Rate Limiting**: Respect limits to avoid service disruption
3. **Error Recovery**: Provide fallbacks for service failures
4. **Caching**: Cache expensive operations (AI responses, audio)
5. **Type Safety**: Use TypeScript interfaces consistently
6. **Performance**: Monitor and optimize API calls

## Future Enhancements

1. **WebSocket Support**: Real-time AI conversations
2. **Offline Mode**: Cache lessons and exercises
3. **Speech Recognition**: Add voice input support
4. **More Languages**: Expand beyond current 8
5. **Custom Voices**: User-uploaded voice models
6. **AI Fine-tuning**: Language-specific model training
