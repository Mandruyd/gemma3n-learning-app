// =====================================================
// SAVED CONTENT TYPE DEFINITIONS
// =====================================================

// Content type constants
export const CONTENT_TYPES = {
  STORY: 'story',
  CONVERSATION: 'conversation',
  STORY_ADVENTURE: 'story_adventure',
  DETECTIVE_GAME: 'detective_game',
  COOKING_CHALLENGE: 'cooking_challenge',
  GRAMMAR_CHECK: 'grammar_check',
  ASSISTANT_CHAT: 'assistant_chat',
} as const;

export type ContentType = typeof CONTENT_TYPES[keyof typeof CONTENT_TYPES];

// =====================================================
// COMMON TYPES
// =====================================================

export interface VocabularyItem {
  word: string;
  translation: string;
}

export interface Question {
  question: string;
  options: string[];
  correct: number;
  answer?: string; // For questions with text answers
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  translation?: string;
  contentId?: string;
}

export interface SpeechSettings {
  provider?: 'openai' | 'lmnt' | 'elevenlabs';
  voice?: string;
}

// =====================================================
// STORY CONTENT
// =====================================================

export interface StoryContent {
  title: string;
  content: string[]; // Array of paragraphs
  vocabulary: VocabularyItem[];
  questions: Question[];
  contentWithIds?: Array<{
    text: string;
    contentId: string;
  }>;
  translations?: string[];
}

export interface StoryMetadata {
  theme: {
    id: string;
    icon: string;
    title: string;
    description: string;
  };
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  storyType: 'narrative' | 'dialog';
  language: string;
  speechSettings?: SpeechSettings;
}

// =====================================================
// CONVERSATION CONTENT
// =====================================================

export interface ConversationContent {
  messages: Message[];
  context: string;
  expectedTopics: string[];
  vocabularyConstraints?: string[];
  targetLanguage: string;
  feedback: string;
  rating: number;
  xpEarned: number;
  messageCount: number;
}

export interface ConversationMetadata {
  language: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  exerciseType: 'ai-conversation';
  messageCount: number;
  rating: number;
  xpEarned: number;
}

// =====================================================
// STORY ADVENTURE CONTENT
// =====================================================

export interface StoryChoice {
  id: string;
  text: string;
  difficulty: 'easy' | 'medium' | 'hard';
  contentId?: string;
}

export interface StorySegment {
  id: string;
  text: string;
  translation?: string;
  choices: StoryChoice[];
  isEnding?: boolean;
  contentId?: string;
}

export interface StoryAdventureContent {
  title: string;
  theme: string;
  storyHistory: StorySegment[];
  choicesMade: number;
  finalScore: number;
  completionTime: number; // in seconds
}

export interface StoryAdventureMetadata {
  language: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  theme: string;
  choicesMade: number;
  finalScore: number;
}

// =====================================================
// DETECTIVE GAME CONTENT
// =====================================================

export interface Suspect {
  id: string;
  name: string;
  role: string;
  description: string;
  interviewed: boolean;
  suspicionLevel: number;
}

export interface Evidence {
  id: string;
  description: string;
  translation?: string;
  relevance: 'low' | 'medium' | 'high';
  discovered: boolean;
}

export interface DetectiveConversation {
  question: string;
  answer: string;
  translation?: string;
  suspectId: string;
  timestamp: number;
}

export interface DetectiveGameContent {
  mysteryCase: string;
  caseTranslation?: string;
  mysteryTheme: string;
  suspects: Suspect[];
  evidence: Evidence[];
  conversations: DetectiveConversation[];
  solution: string;
  userSolution: string;
  isCorrect: boolean;
  hintsUsed: number;
}

export interface DetectiveGameMetadata {
  language: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  theme: string;
  interviewsConducted: number;
  evidenceFound: number;
  hintsUsed: number;
  solvedCorrectly: boolean;
}

// =====================================================
// COOKING CHALLENGE CONTENT
// =====================================================

export interface CookingStep {
  id: string;
  instruction: string;
  translation?: string;
  expectedActions: string[];
  completed: boolean;
  timeLimit?: number;
  userAction?: string;
}

export interface Ingredient {
  name: string;
  amount: string;
  used: boolean;
}

export interface CookingChallengeContent {
  dishName: string;
  description: string;
  ingredients: Ingredient[];
  steps: CookingStep[];
  totalTime: number; // in seconds
  score: number;
  mistakes: number;
  completedSteps: number;
}

export interface CookingChallengeMetadata {
  language: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  dishName: string;
  score: number;
  mistakes: number;
  completionRate: number; // percentage of steps completed
  timeSpent: number; // in seconds
}

// =====================================================
// GRAMMAR CHECK CONTENT
// =====================================================

export interface GrammarCheckContent {
  originalSentence: string;
  correctedSentence: string;
  errors: Array<{
    type: string;
    position: number;
    original: string;
    correction: string;
    explanation: string;
  }>;
  overallFeedback: string;
  grammarPoints: string[];
}

export interface GrammarCheckMetadata {
  language: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  errorCount: number;
  grammarTopics: string[];
}

// =====================================================
// ASSISTANT CHAT CONTENT
// =====================================================

export interface NavigationAction {
  label: string;
  href: string;
  description?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: NavigationAction[];
  timestamp?: Date;
}

export interface AssistantChatContent {
  messages: AssistantMessage[];
  language: string;
  lastMessage: string; // For preview in list
  topics: string[]; // Extracted topics for search/filtering
}

export interface AssistantChatMetadata {
  language: string;
  messageCount: number;
  hasNavigationActions: boolean;
  topics: string[];
}

// =====================================================
// MAIN SAVED CONTENT INTERFACE
// =====================================================

export interface SavedContent {
  id: string;
  userId: string;
  contentType: ContentType;
  title: string;
  content: 
    | StoryContent 
    | ConversationContent 
    | StoryAdventureContent 
    | DetectiveGameContent 
    | CookingChallengeContent 
    | GrammarCheckContent
    | AssistantChatContent;
  metadata: 
    | StoryMetadata 
    | ConversationMetadata 
    | StoryAdventureMetadata 
    | DetectiveGameMetadata 
    | CookingChallengeMetadata 
    | GrammarCheckMetadata
    | AssistantChatMetadata;
  audioUrls?: Record<string, string>;
  isFavorite: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  lastAccessedAt?: string;
}

// =====================================================
// TYPE GUARDS
// =====================================================

export function isStoryContent(content: any): content is StoryContent {
  return content && 
    typeof content.title === 'string' &&
    Array.isArray(content.content) &&
    Array.isArray(content.vocabulary) &&
    Array.isArray(content.questions);
}

export function isConversationContent(content: any): content is ConversationContent {
  return content && 
    Array.isArray(content.messages) &&
    typeof content.context === 'string' &&
    typeof content.targetLanguage === 'string';
}

export function isStoryAdventureContent(content: any): content is StoryAdventureContent {
  return content && 
    typeof content.title === 'string' &&
    Array.isArray(content.storyHistory) &&
    typeof content.choicesMade === 'number';
}

export function isDetectiveGameContent(content: any): content is DetectiveGameContent {
  return content && 
    typeof content.mysteryCase === 'string' &&
    Array.isArray(content.suspects) &&
    Array.isArray(content.evidence);
}

export function isCookingChallengeContent(content: any): content is CookingChallengeContent {
  return content && 
    typeof content.dishName === 'string' &&
    Array.isArray(content.ingredients) &&
    Array.isArray(content.steps);
}

export function isGrammarCheckContent(content: any): content is GrammarCheckContent {
  return content && 
    typeof content.originalSentence === 'string' &&
    typeof content.correctedSentence === 'string' &&
    Array.isArray(content.errors);
}

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

export function getContentTypeLabel(contentType: ContentType): string {
  const labels: Record<ContentType, string> = {
    [CONTENT_TYPES.STORY]: 'Story',
    [CONTENT_TYPES.CONVERSATION]: 'Conversation',
    [CONTENT_TYPES.STORY_ADVENTURE]: 'Story Adventure',
    [CONTENT_TYPES.DETECTIVE_GAME]: 'Detective Game',
    [CONTENT_TYPES.COOKING_CHALLENGE]: 'Cooking Challenge',
    [CONTENT_TYPES.GRAMMAR_CHECK]: 'Grammar Check',
    [CONTENT_TYPES.ASSISTANT_CHAT]: 'Lingo Chat',
  };
  return labels[contentType] || 'Unknown';
}

export function getContentIcon(contentType: ContentType): string {
  const icons: Record<ContentType, string> = {
    [CONTENT_TYPES.STORY]: 'BookOpen',
    [CONTENT_TYPES.CONVERSATION]: 'MessageSquare',
    [CONTENT_TYPES.STORY_ADVENTURE]: 'BookOpen',
    [CONTENT_TYPES.DETECTIVE_GAME]: 'Search',
    [CONTENT_TYPES.COOKING_CHALLENGE]: 'ChefHat',
    [CONTENT_TYPES.GRAMMAR_CHECK]: 'CheckCircle',
    [CONTENT_TYPES.ASSISTANT_CHAT]: 'Bot',
  };
  return icons[contentType] || 'File';
}

// =====================================================
// HOOK TYPES
// =====================================================

export interface UseSavedContentReturn {
  savedContent: SavedContent[];
  isLoading: boolean;
  fetchSavedContent: (contentType?: ContentType) => Promise<SavedContent[]>;
  saveContent: (
    contentType: ContentType,
    title: string,
    content: any,
    metadata: any,
    tags?: string[]
  ) => Promise<SavedContent>;
  updateContent: (id: string, updates: Partial<SavedContent>) => Promise<SavedContent>;
  deleteContent: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<SavedContent>;
}
