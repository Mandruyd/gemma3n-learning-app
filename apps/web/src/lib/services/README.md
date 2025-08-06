# Services Layer Documentation

This directory contains the service layer that provides core business logic and data access patterns for the learning application. Services are organized by functionality with clear separation between database operations and business logic.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      Services Layer                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────┐        ┌────────────────────────┐        │
│  │  Business Logic  │        │   Database Services    │        │
│  │    Services      │  ───►  │     (*-db.ts)          │        │
│  │                  │        └───────────┬────────────┘        │
│  │ • Adaptive       │                    │                      │
│  │   Learning       │                    ▼                      │
│  │ • Spaced         │        ┌────────────────────────┐        │
│  │   Repetition     │        │       Prisma ORM       │        │
│  │ • Lesson API     │        └───────────┬────────────┘        │
│  └──────────────────┘                    │                      │
│                                          ▼                      │
│                              ┌────────────────────────┐        │
│                              │   Supabase Database    │        │
│                              └────────────────────────┘        │
└─────────────────────────────────────────────────────────────────┘
```

## Service Categories

### 1. User Progress Services

**Files:**
- `user-progress-db.ts` - Database operations for user progress

**Purpose:** Manages user learning progress, XP, gems, streaks, and lesson completion tracking.

**Key Features:**
- CRUD operations for user progress
- Atomic increment operations for XP and gems
- Upsert pattern for creating/updating progress
- Type-safe Prisma integration

**Usage Example:**
```typescript
import { UserProgressService } from '@/lib/services/user-progress-db'

// Get user progress
const progress = await UserProgressService.getUserProgress(userId)

// Update progress with upsert
await UserProgressService.upsertUserProgress(userId, {
  totalXp: 150,
  gems: 50,
  streak: 7,
  selectedLanguage: 'it'
})

// Atomic operations
await UserProgressService.incrementXP(userId, 25)
await UserProgressService.incrementGems(userId, 10)
```

### 2. Adaptive Learning System

**Files:**
- `adaptive-learning.ts` - Business logic for adaptive learning
- `adaptive-learning-db.ts` - Database operations

**Purpose:** Personalizes the learning experience by tracking performance and adjusting difficulty.

**Key Features:**
- Performance tracking per exercise type
- Difficulty adjustment algorithm
- Proficiency level calculation
- Learning session management
- Personalized exercise generation

**Core Concepts:**

1. **Proficiency Tracking**
   ```typescript
   interface UserProficiency {
     vocabularySize: number      // 0-10000
     grammarScore: number        // 0-1
     pronunciationScore: number  // 0-1
     fluencyScore: number        // 0-1
     overallScore: number        // Weighted average
     proficiencyLevel: 'beginner' | 'intermediate' | 'advanced'
   }
   ```

2. **Difficulty Adjustment**
   ```typescript
   // Algorithm adjusts based on performance
   const newDifficulty = calculateNewDifficulty(
     currentDifficulty,  // 0-1
     performance,        // 0-1
     targetSuccessRate   // Default 0.7
   )
   ```

**Usage Example:**
```typescript
import { AdaptiveLearningSystem } from '@/lib/services/adaptive-learning'

// Track exercise attempt
await AdaptiveLearningSystem.trackExerciseAttempt(
  userId,
  lessonId,
  exerciseId,
  'vocabulary',
  true,        // isCorrect
  45,          // timeTaken (seconds)
  0,           // hintsUsed
  userAnswer,
  correctAnswer
)

// Get personalized profile
const profile = await AdaptiveLearningSystem.getAdaptiveLearningProfile(
  userId,
  'it'
)

// Generate personalized exercises
const exercises = await AdaptiveLearningSystem.generatePersonalizedExercises(
  userId,
  'it',
  5  // count
)
```

### 3. Spaced Repetition System

**Files:**
- `spaced-repetition.ts` - SM-2 algorithm implementation
- `spaced-repetition-db.ts` - Database operations

**Purpose:** Optimizes long-term retention using the SuperMemo 2 (SM-2) algorithm.

**Algorithm Overview:**
```
Quality Ratings:
0 - Complete blackout
1 - Incorrect response; correct one remembered
2 - Incorrect response; correct one seemed easy to recall
3 - Correct response recalled with serious difficulty
4 - Correct response after a hesitation
5 - Perfect response

Interval Calculation:
- First review: 1 day
- Second review: 6 days
- Subsequent: previous_interval * ease_factor
```

**Usage Example:**
```typescript
import { scheduleReview, getDueReviews } from '@/lib/services/spaced-repetition'

// Schedule a review after practice
const { nextReviewAt, interval } = await scheduleReview(
  userId,
  'verb-conjugation-present',  // conceptId
  4  // quality (0-5)
)

// Get concepts due for review
const dueReviews = await getDueReviews(userId)

// Initialize a new concept for review
await initializeConceptReview(
  userId,
  'subjunctive-mood'
)
```

### 4. Lesson Services

**Files:**
- `lesson-api.ts` - REST API client for lessons
- `lesson-loader.ts` - File system lesson loader

**Purpose:** Handles lesson data loading from both API and file system sources.

**Features:**
- Dual loading strategy (API fallback to file system)
- Type-safe lesson data structures
- Caching support
- Error handling with fallbacks

## Service Patterns

### 1. Static Class Pattern

All services use static methods for stateless operations:

```typescript
export class ServiceName {
  static async methodName(params: Type): Promise<ReturnType> {
    // Implementation
  }
}
```

**Benefits:**
- No instantiation needed
- Clear namespace organization
- Easy to mock in tests
- Stateless by design

### 2. Database Service Pattern

Database services follow a consistent pattern:

```typescript
export class EntityService {
  // Read operations
  static async getEntity(id: string): Promise<Entity | null> {
    try {
      return await prisma.entity.findUnique({ where: { id } })
    } catch (error) {
      console.error('Error fetching entity:', error)
      return null
    }
  }

  // Write operations with upsert
  static async upsertEntity(
    id: string,
    data: Partial<Entity>
  ): Promise<Entity> {
    return await prisma.entity.upsert({
      where: { id },
      update: data,
      create: { id, ...data }
    })
  }

  // Atomic operations
  static async incrementField(
    id: string,
    amount: number
  ): Promise<Entity | null> {
    try {
      return await prisma.entity.update({
        where: { id },
        data: { field: { increment: amount } }
      })
    } catch (error) {
      console.error('Error incrementing field:', error)
      return null
    }
  }
}
```

### 3. Business Logic Pattern

Business logic services orchestrate database operations:

```typescript
export class BusinessLogicService {
  static async complexOperation(params: Params): Promise<Result> {
    // 1. Validate inputs
    if (!isValid(params)) {
      throw new Error('Invalid parameters')
    }

    // 2. Fetch required data
    const data = await DatabaseService.getData(params.id)

    // 3. Apply business logic
    const processed = processData(data, params)

    // 4. Update database
    await DatabaseService.updateData(params.id, processed)

    // 5. Trigger side effects
    await notifySystem(params.id, processed)

    return processed
  }
}
```

## Integration Examples

### Complete Exercise Flow

```typescript
// 1. User completes an exercise
const isCorrect = checkAnswer(userAnswer, correctAnswer)
const timeTaken = endTime - startTime

// 2. Track in adaptive learning
await AdaptiveLearningSystem.trackExerciseAttempt(
  userId,
  lessonId,
  exerciseId,
  exerciseType,
  isCorrect,
  timeTaken,
  hintsUsed,
  userAnswer,
  correctAnswer
)

// 3. Update proficiency
await AdaptiveLearningSystem.updateUserProficiency(
  userId,
  languageCode,
  exerciseType,
  isCorrect
)

// 4. Schedule spaced repetition
const concepts = extractConcepts(exercise)
await trackConceptFromExercise(
  userId,
  exerciseType,
  isCorrect,
  concepts
)

// 5. Update user progress
await UserProgressService.incrementXP(userId, xpEarned)
```

### Learning Session Flow

```typescript
// 1. Start session
const sessionId = await AdaptiveLearningSystem.startLearningSession(
  userId,
  'it',
  { goal: 'practice-verbs', duration: 30 }
)

// 2. Get personalized exercises
const exercises = await AdaptiveLearningSystem.generatePersonalizedExercises(
  userId,
  'it',
  10
)

// 3. Track progress during session
for (const exercise of exercises) {
  // ... exercise completion ...
  
  await AdaptiveLearningSystem.updateSessionProgress(
    sessionId,
    false,  // lessonCompleted
    5       // xpEarned
  )
}

// 4. End session
await AdaptiveLearningSystem.endLearningSession(sessionId)

// 5. Get performance metrics
const metrics = await AdaptiveLearningSystem.getPerformanceMetrics(
  userId,
  'week'
)
```

## Testing Services

### Unit Testing

```typescript
import { UserProgressService } from '@/lib/services/user-progress-db'
import { prisma } from '@/lib/prisma'

jest.mock('@/lib/prisma', () => ({
  prisma: {
    userProgress: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn()
    }
  }
}))

describe('UserProgressService', () => {
  it('should get user progress', async () => {
    const mockProgress = {
      userId: 'user-123',
      totalXp: 100,
      gems: 50
    }
    
    prisma.userProgress.findUnique.mockResolvedValue(mockProgress)
    
    const result = await UserProgressService.getUserProgress('user-123')
    
    expect(result).toEqual(mockProgress)
    expect(prisma.userProgress.findUnique).toHaveBeenCalledWith({
      where: { userId: 'user-123' },
      include: { profile: true }
    })
  })
})
```

### Integration Testing

```typescript
// Test complete flow
it('should track learning progress correctly', async () => {
  const userId = 'test-user'
  
  // Start session
  const sessionId = await AdaptiveLearningSystem.startLearningSession(
    userId,
    'it'
  )
  
  // Track exercise
  await AdaptiveLearningSystem.trackExerciseAttempt(
    userId,
    'lesson-1',
    'exercise-1',
    'vocabulary',
    true,
    30,
    0,
    'gatto',
    'gatto'
  )
  
  // Verify proficiency updated
  const profile = await AdaptiveLearningSystem.getAdaptiveLearningProfile(
    userId,
    'it'
  )
  
  expect(profile.strengths).toContain('vocabulary')
})
```

## Performance Considerations

### 1. Database Queries

- Use `select` to limit fields returned
- Implement pagination for large datasets
- Use database indexes for frequently queried fields
- Consider caching for read-heavy operations

### 2. Batch Operations

```typescript
// Instead of multiple calls
for (const concept of concepts) {
  await scheduleReview(userId, concept, quality)
}

// Use batch operations
await SpacedRepetitionService.batchScheduleReviews(
  userId,
  concepts.map(c => ({ conceptId: c, quality }))
)
```

### 3. Error Handling

All services implement consistent error handling:

```typescript
try {
  // Operation
  return await operation()
} catch (error) {
  // Log for debugging
  console.error('Descriptive error message:', error)
  
  // Return safe default or rethrow
  return null  // or throw new ServiceError('User-friendly message')
}
```

## Best Practices

1. **Type Safety**: Always use TypeScript types from Prisma
2. **Error Handling**: Log errors but return safe defaults
3. **Atomicity**: Use database transactions for related operations
4. **Validation**: Validate inputs at service boundaries
5. **Separation**: Keep database and business logic separate
6. **Testing**: Mock database layer for unit tests
7. **Documentation**: Document complex algorithms and business rules

## Future Enhancements

1. **Caching Layer**: Redis integration for frequently accessed data
2. **Event System**: Emit events for cross-service communication
3. **Batch Processing**: Optimize bulk operations
4. **Analytics Pipeline**: Real-time learning analytics
5. **ML Integration**: Advanced difficulty prediction
6. **A/B Testing**: Service-level feature flags
