# Components Documentation

This directory contains all React components for the language learning application, organized by functionality and built with modern React patterns, TypeScript, and accessibility in mind.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    Component Architecture                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────┐     ┌──────────────────┐                 │
│  │   UI Components  │     │ Exercise Types   │                 │
│  │   (Radix UI)    │     │  (AI-Powered)    │                 │
│  └────────┬────────┘     └────────┬─────────┘                 │
│           │                        │                            │
│           ▼                        ▼                            │
│  ┌─────────────────────────────────────────────┐              │
│  │         Component Composition Layer          │              │
│  │    (Lesson Views, Layouts, Features)        │              │
│  └──────────────────┬──────────────────────────┘              │
│                     │                                           │
│                     ▼                                           │
│  ┌─────────────────────────────────────────────┐              │
│  │    State Management (Zustand) + Data Layer  │              │
│  │         (TanStack Query + APIs)             │              │
│  └─────────────────────────────────────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

## Component Categories

### 1. Core UI Components (`ui/`)

Built on [Radix UI](https://www.radix-ui.com/) primitives with Tailwind CSS styling.

**Key Components:**

#### Button
```typescript
interface ButtonProps {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
  asChild?: boolean
}
```

#### Card
```typescript
// Container with consistent styling
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>Content</CardContent>
  <CardFooter>Actions</CardFooter>
</Card>
```

#### Progress
```typescript
interface ProgressProps {
  value?: number
  max?: number
  className?: string
}
```

**Design Tokens:**
- Colors: Uses CSS variables for theme support
- Spacing: 4px base unit system
- Border radius: Consistent rounded corners
- Shadows: Layered elevation system

### 2. Exercise Components (`exercises/`)

Interactive learning exercises with AI integration and adaptive difficulty.

#### AI Conversation Exercise
**Purpose:** Real-time chat practice with AI language partner

**Features:**
- Dynamic AI responses with context awareness
- Vocabulary constraints for targeted practice
- Real-time translation tooltips
- Speech synthesis support
- Performance evaluation and XP rewards

**Props:**
```typescript
interface AIConversationExerciseProps {
  exercise: AIConversationExercise
  onComplete: (correct: boolean) => void
  onSkip: () => void
  isWordBankEnabled: boolean
}
```

**State Management:**
- Messages array for conversation history
- Loading states for AI responses
- Translation visibility toggles
- Rating and feedback system

#### Exercise Type Matrix

| Exercise Type | AI-Powered | Difficulty | Primary Skill |
|--------------|------------|------------|---------------|
| AI Conversation | ✓ | Adaptive | Speaking/Writing |
| Grammar Check | ✓ | Medium | Grammar |
| Verb Conjugation | ✗ | Variable | Grammar |
| Sentence Scramble | ✗ | Easy-Med | Syntax |
| Error Correction | ✗ | Medium | Grammar/Vocab |
| Cultural Quiz | ✗ | Easy | Culture |
| Story Adventure | ✓ | Hard | Comprehension |
| Detective Game | ✓ | Hard | Problem Solving |
| Cooking Challenge | ✓ | Medium | Vocabulary |

#### Adaptive Exercise Wrapper
Wraps exercises to provide:
- Difficulty adjustment based on performance
- Hint system integration
- Performance tracking
- Time limits (optional)

### 3. Lesson Components (`lesson/`)

Core lesson flow and interaction components.

#### Lesson Header
```typescript
interface LessonHeaderProps {
  lessonTitle: string
  currentExercise: number
  totalExercises: number
  hearts: number
  onExit: () => void
}
```

**Features:**
- Progress bar with smooth animations
- Hearts/lives system
- Exit confirmation dialog
- Time display (for timed lessons)

#### Exercise Renderers
Central component that renders appropriate exercise type:

```typescript
const EXERCISE_COMPONENTS = {
  'multiple-choice': MultipleChoiceRenderer,
  'fill-in-the-blank': FillBlanksRenderer,
  'sentence-translation': SentenceTranslationRenderer,
  'ai-conversation': AIConversationExercise,
  // ... more types
}
```

#### Answer Feedback
Provides immediate feedback after answers:
- Success animations (confetti)
- Error vibration effects
- Explanation tooltips
- Motivational messages

### 4. Layout Components

#### Section Display Grid
```typescript
interface SectionDisplayGridProps {
  section: Section
  lang: LanguageCode
  completedLessons: string[]
  unlockedLessons: string[]
}
```

**Grid Layout:**
- Responsive columns (1-4 based on viewport)
- Staggered reveal animations
- Progress tracking visualization
- "Continue Here" indicators

#### Lesson Grid Card
Individual lesson cards with:
- Lock/unlock states
- Progress indicators
- XP/Gem rewards display
- Hover animations
- Icon system with 15+ icons

**Animation Patterns:**
```typescript
const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.4, delay: index * 0.05 }
  },
  hover: { scale: 1.01 }
}
```

### 5. Feature Components

#### Daily Quests
```typescript
interface Quest {
  id: string
  type: 'completeLessons' | 'earnXP'
  description: string
  goal: number
  currentProgress: number
  reward: number
  gemReward: number
  isCompleted: boolean
  isClaimed: boolean
}
```

**Quest Types:**
- Complete X lessons
- Earn Y XP
- Practice Z minutes
- Perfect conversation bonus

#### Phrase of the Day
- Fetches daily phrase from content
- Audio pronunciation
- Translation toggle
- Save to favorites

### 6. Utility Components

#### Theme Provider
```typescript
type Theme = 'light' | 'dark' | 'system'

interface ThemeProviderProps {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}
```

#### Performance Optimizations
- **Lazy Loading**: Components loaded on demand
- **Image Optimization**: Next.js Image component
- **Memoization**: React.memo for expensive renders
- **Debouncing**: Input and search operations

## Component Patterns

### 1. Composition Pattern

```typescript
// Base component
export function ExerciseCard({ children, ...props }) {
  return (
    <Card {...props}>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

// Composed component
export function AIExerciseCard({ exercise }) {
  return (
    <ExerciseCard>
      <ExerciseHeader title={exercise.title} />
      <AIConversationExercise exercise={exercise} />
      <ExerciseFooter />
    </ExerciseCard>
  )
}
```

### 2. Render Props Pattern

```typescript
export function ExerciseWrapper({ 
  exercise, 
  render 
}: {
  exercise: Exercise
  render: (props: RenderProps) => React.ReactNode
}) {
  const [isCorrect, setIsCorrect] = useState(false)
  const [attempts, setAttempts] = useState(0)
  
  return render({ isCorrect, attempts, setIsCorrect })
}
```

### 3. Custom Hooks Pattern

```typescript
// Lesson state management
export function useLessonState(lessonId: string) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [hearts, setHearts] = useState(3)
  
  const nextExercise = () => {
    setCurrentIndex(prev => prev + 1)
  }
  
  return {
    currentIndex,
    answers,
    hearts,
    nextExercise,
    // ... more methods
  }
}
```

## Animation Guidelines

### 1. Motion Principles

```typescript
// Entrance animations
const enterAnimation = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: "easeOut" }
}

// Micro-interactions
const hoverAnimation = {
  scale: 1.02,
  transition: { duration: 0.2 }
}

// Success feedback
const successAnimation = {
  scale: [1, 1.2, 1],
  transition: { duration: 0.5 }
}
```

### 2. Performance Considerations

- Use CSS transforms over position changes
- Implement will-change for heavy animations
- Debounce rapid state changes
- Use React.memo for animation wrappers

## Accessibility Standards

### 1. Keyboard Navigation

```typescript
// Focus trap for modals
export function Modal({ isOpen, children }) {
  const ref = useFocusTrap(isOpen)
  
  return (
    <div ref={ref} role="dialog" aria-modal="true">
      {children}
    </div>
  )
}
```

### 2. Screen Reader Support

```typescript
// Exercise with announcements
<div role="region" aria-label="Exercise">
  <div aria-live="polite" aria-atomic="true">
    {feedback && <span>{feedback}</span>}
  </div>
  <button aria-label={`Submit answer: ${answer}`}>
    Submit
  </button>
</div>
```

### 3. Color Contrast

All text meets WCAG AA standards:
- Normal text: 4.5:1 ratio
- Large text: 3:1 ratio
- Interactive elements: Clear focus indicators

## Testing Strategies

### 1. Component Testing

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import { AIConversationExercise } from './ai-conversation-exercise'

describe('AIConversationExercise', () => {
  it('should handle message sending', async () => {
    const onComplete = jest.fn()
    render(
      <AIConversationExercise 
        exercise={mockExercise}
        onComplete={onComplete}
        onSkip={jest.fn()}
        isWordBankEnabled={true}
      />
    )
    
    const input = screen.getByPlaceholderText(/Type in/)
    const sendButton = screen.getByRole('button', { name: /send/i })
    
    fireEvent.change(input, { target: { value: 'Ciao!' } })
    fireEvent.click(sendButton)
    
    await waitFor(() => {
      expect(screen.getByText('Ciao!')).toBeInTheDocument()
    })
  })
})
```

### 2. Visual Regression Testing

Using Storybook + Chromatic:
```typescript
export default {
  title: 'Exercises/AIConversation',
  component: AIConversationExercise,
}

export const Default = {
  args: {
    exercise: mockConversationExercise,
  },
}

export const WithTranslations = {
  args: {
    exercise: mockConversationExercise,
    showTranslations: true,
  },
}
```

## Performance Optimization

### 1. Code Splitting

```typescript
// Lazy load heavy components
const AIStoryAdventure = lazy(() => 
  import('./exercises/ai-story-adventure')
)

// Usage with Suspense
<Suspense fallback={<ExerciseLoader />}>
  <AIStoryAdventure {...props} />
</Suspense>
```

### 2. Memoization Patterns

```typescript
// Memoize expensive calculations
const processedVocabulary = useMemo(() => 
  vocabulary.map(word => ({
    ...word,
    translation: vocabularyTranslations[word.text]
  })),
  [vocabulary]
)

// Memoize callbacks
const handleAnswer = useCallback((answer: string) => {
  if (answer === correctAnswer) {
    onComplete(true)
  }
}, [correctAnswer, onComplete])
```

### 3. Virtual Scrolling

For long lists (100+ items):
```typescript
import { VariableSizeList } from 'react-window'

export function LessonList({ lessons }) {
  return (
    <VariableSizeList
      height={600}
      itemCount={lessons.length}
      itemSize={getItemSize}
      width="100%"
    >
      {({ index, style }) => (
        <div style={style}>
          <LessonGridCard lesson={lessons[index]} />
        </div>
      )}
    </VariableSizeList>
  )
}
```

## Best Practices

### 1. Component Structure

```typescript
// ✅ Good: Single responsibility
export function ExerciseTimer({ duration, onTimeout }) {
  // Timer logic only
}

// ❌ Bad: Multiple responsibilities
export function ExerciseTimerAndScore({ duration, score, user }) {
  // Too many concerns
}
```

### 2. Props Design

```typescript
// ✅ Good: Clear, typed props
interface ButtonProps {
  variant: 'primary' | 'secondary'
  size: 'sm' | 'md' | 'lg'
  onClick: () => void
  children: React.ReactNode
}

// ❌ Bad: Ambiguous props
interface ButtonProps {
  type: string
  action: any
  content: any
}
```

### 3. State Management

```typescript
// ✅ Good: Colocated state
function Exercise() {
  const [localAnswer, setLocalAnswer] = useState('')
  // Component-specific state
}

// ✅ Good: Global state for shared data
const { user, addXP } = useUserProgressStore()
```

## Common Pitfalls

1. **Over-fetching in components**: Use React Query for caching
2. **Prop drilling**: Use context or Zustand for deep state
3. **Large bundle sizes**: Implement code splitting
4. **Memory leaks**: Clean up listeners and timers
5. **Accessibility**: Always test with screen readers

## Future Enhancements

1. **Component Library**: Storybook documentation
2. **Design Tokens**: CSS-in-JS with emotion
3. **Micro-frontends**: Module federation
4. **AI Components**: More intelligent interactions
5. **Offline Support**: Service worker integration
