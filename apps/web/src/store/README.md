# State Management Documentation

This directory contains the Zustand stores that manage the global application state. The app uses a hybrid approach with both database-backed and local storage persistence.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Application State                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────┐  ┌──────────────────┐  ┌────────────┐│
│  │ User Progress   │  │  Achievements    │  │ Settings   ││
│  │    Store        │  │     Store        │  │   Store    ││
│  └────────┬────────┘  └────────┬─────────┘  └──────┬─────┘│
│           │                    │                    │       │
│           ▼                    ▼                    ▼       │
│  ┌─────────────────┐  ┌──────────────────┐  ┌────────────┐│
│  │ Prisma/Supabase │  │  Local Storage   │  │   Local    ││
│  │   (Auth Users)  │  │  (Persistent)    │  │  Storage   ││
│  └─────────────────┘  └──────────────────┘  └────────────┘│
│           │                                                 │
│           ▼                                                 │
│  ┌─────────────────┐                                       │
│  │  Local Storage  │                                       │
│  │ (Anonymous Users)│                                       │
│  └─────────────────┘                                       │
└─────────────────────────────────────────────────────────────┘
```

## Store Overview

### 1. User Progress Store (`user-progress.ts`)

The main store managing user learning progress with dual persistence strategy.

**Key Features:**
- **Hybrid Persistence**: Database for authenticated users, localStorage for anonymous
- **Seamless Migration**: Progress carries over when users sign up
- **Real-time Sync**: Updates propagate to database immediately
- **Offline Support**: Works without authentication

**State Structure:**
```typescript
interface UserProgressState {
  // Authentication
  user: User | null
  isLoading: boolean
  
  // Core Progress
  username: string | null
  selectedLanguage: LanguageCode
  totalXP: number
  gems: number
  streak: number
  lastCompletedDate: string | null
  dailyProgress: number
  isWordBankEnabled: boolean
  availableSkips: number
  
  // Lesson Progress (per language)
  completedLessons_it: string[]
  unlockedLessons_it: string[]
  completedLessons_es: string[]
  unlockedLessons_es: string[]
  
  // Gamification
  activeBoostMultiplier: number
  boostEndTime: number | null
  dailyQuests: Quest[]
  lessonsCompletedToday: number
  xpEarnedToday: number
  lastQuestResetDate: string | null
  lastLessonResult: LastLessonResult | null
  
  // Developer
  devMode: boolean
}
```

### 2. Achievements Store (`achievements.ts`)

Manages gamification achievements and milestones.

**Key Features:**
- **Local Storage Only**: Achievements are device-specific
- **Auto-unlock Logic**: Progress tracking with automatic unlocking
- **Category System**: Conversation, vocabulary, streak, and special achievements
- **XP Rewards**: Bonus XP for unlocking achievements

**Achievement Categories:**
- **Conversation**: Track AI conversation completions
- **Vocabulary**: Monitor words learned
- **Streak**: Consecutive days of practice
- **Special**: Time-based and content-specific achievements

### 3. Settings Store (`settings.ts`)

User preferences and configuration options.

**Key Features:**
- **Local Persistence**: Settings saved to localStorage
- **Theme Support**: Light, dark, and system themes
- **Accessibility**: Font size controls
- **AI/Speech Config**: Provider selection and voice preferences

**Settings Categories:**
- **Difficulty**: Learning level and hint preferences
- **Display**: Theme, fonts, UI preferences
- **Learning**: Daily goals and reminders
- **Speech**: TTS provider and voice selection
- **AI**: Model provider preferences

## Usage Examples

### Accessing Store State

```typescript
import { useUserProgressStore } from '@/store/user-progress'
import { useAchievementsStore } from '@/store/achievements'
import { useSettingsStore } from '@/store/settings'

// In a React component
function MyComponent() {
  // Subscribe to specific state slices
  const totalXP = useUserProgressStore(state => state.totalXP)
  const selectedLanguage = useUserProgressStore(state => state.selectedLanguage)
  
  // Access multiple values
  const { gems, streak, addXP } = useUserProgressStore()
  
  // Achievements
  const achievements = useAchievementsStore(state => state.achievements)
  const unlockedCount = achievements.filter(a => a.unlocked).length
  
  // Settings
  const theme = useSettingsStore(state => state.theme)
  const difficulty = useSettingsStore(state => state.difficulty)
}
```

### Updating State

```typescript
// Adding XP with boost multiplier
const addXP = useUserProgressStore(state => state.addXP)
addXP(10, 'lesson') // Base XP, source

// Completing a lesson
const { markLessonCompleted, unlockLesson, addXP, completeLessonToday } = useUserProgressStore()

// Full lesson completion flow
markLessonCompleted('greetings-basics', 'it')
unlockLesson('greetings-advanced', 'it')
addXP(15, 'lesson')
completeLessonToday()

// Updating achievements
const incrementConversations = useAchievementsStore(state => state.incrementConversations)
incrementConversations(true) // true if perfect conversation

// Changing settings
const setTheme = useSettingsStore(state => state.setTheme)
setTheme('dark')
```

### Authentication Flow

```typescript
// On user login
const setUser = useUserProgressStore(state => state.setUser)
setUser(supabaseUser) // Triggers data loading from database

// On logout
setUser(null) // Switches to anonymous/localStorage mode
```

## Persistence Strategies

### 1. Database Persistence (Authenticated Users)

When a user is authenticated:
- Progress syncs with Supabase via Prisma
- Updates are immediate and atomic
- Data persists across devices
- Handles conflicts gracefully

```typescript
// Internal database update
_updateDatabaseProgress: async (data) => {
  const currentUser = get().user
  if (!currentUser) {
    saveLocalState(currentState) // Fallback to localStorage
    return
  }
  
  await UserProgressService.upsertUserProgress(currentUser.id, data)
}
```

### 2. Local Storage (Anonymous Users)

For anonymous users:
- Progress saves to localStorage
- Data persists on device only
- Migrates to database on signup
- No sync between devices

```typescript
// Local storage helpers
const getInitialLocalState = () => {
  const localData = localStorage.getItem('anonymousUserProgress')
  return localData ? JSON.parse(localData) : {}
}

const saveLocalState = (state) => {
  localStorage.setItem('anonymousUserProgress', JSON.stringify(state))
}
```

## State Management Patterns

### 1. Optimistic Updates

Updates apply immediately to UI, then sync to database:

```typescript
addGems: (amount) => {
  // Update local state immediately
  set(produce((state) => {
    state.gems += amount
  }))
  
  // Sync to database asynchronously
  if (currentUser) {
    UserProgressService.incrementGems(currentUser.id, amount)
      .catch(error => console.error('Sync failed:', error))
  }
}
```

### 2. Computed Values

Some values are derived or calculated:

```typescript
// XP with boost multiplier
const finalXP = baseXP * get().activeBoostMultiplier

// Quest progress
const questProgress = Math.min(currentProgress, questGoal)
```

### 3. Side Effects

Actions can trigger multiple updates:

```typescript
claimQuestReward: (questId) => {
  // Mark quest as claimed
  updateQuest(questId, { isClaimed: true })
  
  // Add rewards
  if (quest.reward > 0) addXP(quest.reward, 'quest')
  if (quest.gemReward > 0) addGems(quest.gemReward)
}
```

## Best Practices

### 1. State Access

```typescript
// ✅ Good: Subscribe to specific values
const gems = useUserProgressStore(state => state.gems)

// ❌ Avoid: Subscribing to entire store
const store = useUserProgressStore()
```

### 2. Action Patterns

```typescript
// ✅ Good: Atomic actions
store.addXP(10, 'lesson')
store.markLessonCompleted(lessonId, language)

// ❌ Avoid: Direct state manipulation
store.setState({ totalXP: store.totalXP + 10 }) 
```

### 3. Async Operations

```typescript
// ✅ Good: Handle errors gracefully
try {
  await UserProgressService.incrementXP(userId, amount)
  // Update local state on success
} catch (error) {
  console.error('Failed to sync XP:', error)
  // Local state already updated optimistically
}
```

### 4. Performance

```typescript
// ✅ Good: Selective subscriptions
const MyComponent = () => {
  const gems = useUserProgressStore(state => state.gems)
  // Component only re-renders when gems change
}

// ❌ Avoid: Unnecessary re-renders
const MyComponent = () => {
  const store = useUserProgressStore()
  // Re-renders on any state change
}
```

## Testing Stores

### Unit Testing

```typescript
import { renderHook, act } from '@testing-library/react'
import { useUserProgressStore } from '@/store/user-progress'

describe('UserProgressStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useUserProgressStore.setState({
      totalXP: 0,
      gems: 0,
      streak: 0
    })
  })
  
  it('should add XP correctly', () => {
    const { result } = renderHook(() => useUserProgressStore())
    
    act(() => {
      result.current.addXP(10, 'lesson')
    })
    
    expect(result.current.totalXP).toBe(10)
  })
  
  it('should apply boost multiplier', () => {
    const { result } = renderHook(() => useUserProgressStore())
    
    act(() => {
      result.current.activateBoost(2, 30) // 2x for 30 minutes
      result.current.addXP(10, 'lesson')
    })
    
    expect(result.current.totalXP).toBe(20) // 10 * 2
  })
})
```

### Integration Testing

```typescript
// Test authentication flow
it('should load user data on login', async () => {
  const mockUser = { id: 'user-123', email: 'test@example.com' }
  const mockProgress = {
    totalXp: 100,
    gems: 50,
    streak: 5
  }
  
  // Mock database response
  jest.mocked(UserProgressService.getUserProgress).mockResolvedValue(mockProgress)
  
  const { result } = renderHook(() => useUserProgressStore())
  
  await act(async () => {
    result.current.setUser(mockUser)
  })
  
  expect(result.current.totalXP).toBe(100)
  expect(result.current.gems).toBe(50)
  expect(result.current.streak).toBe(5)
})
```

## Common Patterns

### 1. Daily Reset Logic

```typescript
checkAndResetQuests: () => {
  const today = startOfDay(new Date()).toISOString()
  const lastReset = get().lastQuestResetDate
  
  if (!lastReset || lastReset !== today) {
    // Reset daily values
    set({
      dailyQuests: generateNewQuests(),
      lessonsCompletedToday: 0,
      xpEarnedToday: 0,
      lastQuestResetDate: today
    })
  }
}
```

### 2. Streak Management

```typescript
checkAndManageStreak: (completionDate) => {
  const today = startOfDay(completionDate)
  const lastDate = get().lastCompletedDate
  
  if (lastDate) {
    const daysDiff = differenceInDays(today, lastDate)
    if (daysDiff === 1) {
      // Consecutive day - increment
      set(state => ({ streak: state.streak + 1 }))
    } else if (daysDiff > 1) {
      // Streak broken - reset
      set({ streak: 1 })
    }
    // daysDiff === 0 means already practiced today
  } else {
    // First time
    set({ streak: 1 })
  }
}
```

### 3. Dev Mode Features

```typescript
toggleDevMode: () => {
  const newDevMode = !get().devMode
  set({ devMode: newDevMode })
  
  if (newDevMode) {
    // Unlock all content for testing
    unlockAllLessons()
  }
}
```

## Migration Guide

### From Anonymous to Authenticated

When a user signs up after using the app anonymously:

1. Anonymous progress is stored in localStorage
2. On first login, database checks for existing progress
3. If none found, localStorage data migrates to database
4. Future updates sync with database

### Handling Schema Changes

When updating store structure:

1. Add new fields with default values
2. Use migration logic in store initialization
3. Handle missing fields gracefully
4. Test with existing localStorage data

## Troubleshooting

### Common Issues

**1. State not persisting**
- Check if user is authenticated
- Verify localStorage is enabled
- Check for database sync errors

**2. Achievements not unlocking**
- Verify progress tracking logic
- Check achievement thresholds
- Ensure proper category updates

**3. Settings not applying**
- Confirm localStorage access
- Check component subscriptions
- Verify setting key names

### Debug Helpers

```typescript
// Log all state changes
useUserProgressStore.subscribe(
  state => console.log('State updated:', state)
)

// Check persistence
const debugPersistence = () => {
  const localData = localStorage.getItem('anonymousUserProgress')
  console.log('Local storage:', JSON.parse(localData))
}
```

## Future Considerations

1. **State Synchronization**: Real-time sync between devices
2. **Offline Queue**: Queue actions when offline
3. **State Versioning**: Handle breaking changes
4. **Performance**: Optimize for large lesson datasets
5. **Testing**: Expand test coverage for edge cases
