// Vocabulary tracking types and interfaces

export enum MasteryLevel {
  NEW = 0,        // Just encountered
  LEARNING = 1,   // Seen 2-3 times, <50% correct
  FAMILIAR = 2,   // Seen 4-7 times, 50-70% correct
  PROFICIENT = 3, // Seen 8-15 times, 70-85% correct
  MASTERED = 4,   // Seen 16+ times, 85-95% correct
  EXPERT = 5      // Expert level, >95% correct
}

export const MASTERY_LABELS: Record<MasteryLevel, string> = {
  [MasteryLevel.NEW]: 'New',
  [MasteryLevel.LEARNING]: 'Learning',
  [MasteryLevel.FAMILIAR]: 'Familiar',
  [MasteryLevel.PROFICIENT]: 'Proficient',
  [MasteryLevel.MASTERED]: 'Mastered',
  [MasteryLevel.EXPERT]: 'Expert'
};

// Spaced repetition intervals in days
export const REVIEW_INTERVALS: Record<MasteryLevel, number> = {
  [MasteryLevel.NEW]: 1,        // Review tomorrow
  [MasteryLevel.LEARNING]: 3,   // Review in 3 days
  [MasteryLevel.FAMILIAR]: 7,   // Review in 1 week
  [MasteryLevel.PROFICIENT]: 14, // Review in 2 weeks
  [MasteryLevel.MASTERED]: 30,  // Review in 1 month
  [MasteryLevel.EXPERT]: 90     // Review in 3 months
};

export interface UserVocabulary {
  id: string;
  userId: string;
  word: string;
  translation: string;
  languageCode: string;
  
  // Learning context
  firstSeenLessonId?: string;
  firstSeenAt: string;
  lastReviewedAt?: string;
  
  // Mastery tracking
  timesSeen: number;
  timesCorrect: number;
  masteryLevel: MasteryLevel;
  confidenceScore: number;
  
  // Spaced repetition
  nextReviewAt?: string;
  reviewIntervalDays: number;
  easeFactor: number;
  
  // Additional data
  partOfSpeech?: string;
  gender?: string;
  pronunciation?: string;
  audioUrl?: string;
  notes?: string;
  tags: string[];
  
  // AI exercise tracking
  aiExerciseCount: number;
  lastAiExerciseAt?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface VocabularyContext {
  id: string;
  vocabularyId: string;
  contextType: 'lesson' | 'ai_exercise' | 'user_added';
  exampleSentence: string;
  translation?: string;
  sourceId?: string;
  createdAt: string;
}

export interface VocabularyAIExercise {
  id: string;
  userId: string;
  vocabularyIds: string[];
  exerciseType: 'story' | 'conversation' | 'fill_blank' | 'sentence_building' | 'word_association';
  difficulty: 'easy' | 'medium' | 'hard';
  content: any; // Type varies by exercise type
  userResponse?: any;
  score?: number;
  feedback?: any;
  completedAt?: string;
  createdAt: string;
}

// Database field mapping types
export interface UserVocabularyDB {
  id: string;
  user_id: string;
  word: string;
  translation: string;
  language_code: string;
  first_seen_lesson_id?: string;
  first_seen_at: string;
  last_reviewed_at?: string;
  times_seen: number;
  times_correct: number;
  mastery_level: number;
  confidence_score: number;
  next_review_at?: string;
  review_interval_days: number;
  ease_factor: number;
  part_of_speech?: string;
  gender?: string;
  pronunciation?: string;
  audio_url?: string;
  notes?: string;
  tags: string[];
  ai_exercise_count: number;
  last_ai_exercise_at?: string;
  created_at: string;
  updated_at: string;
}

// Vocabulary statistics
export interface VocabularyStats {
  totalWords: number;
  wordsByMastery: Record<MasteryLevel, number>;
  wordsToReview: number;
  averageConfidence: number;
  languageBreakdown: Record<string, number>;
  recentlyAdded: number;
  streakDays: number;
}

// AI Exercise generation parameters
export interface GenerateAIExerciseParams {
  userId: string;
  exerciseType: VocabularyAIExercise['exerciseType'];
  difficulty: VocabularyAIExercise['difficulty'];
  wordCount?: number;
  focusWords?: string[];
  theme?: string;
  focusMastery?: MasteryLevel[];
}

// Vocabulary filter options
export interface VocabularyFilters {
  languageCode?: string;
  masteryLevel?: MasteryLevel[];
  partOfSpeech?: string[];
  tags?: string[];
  searchTerm?: string;
  needsReview?: boolean;
  sortBy?: 'word' | 'mastery' | 'nextReview' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

// Vocabulary update params
export interface UpdateVocabularyParams {
  id: string;
  notes?: string;
  tags?: string[];
  masteryLevel?: MasteryLevel;
  nextReviewAt?: string;
}

// Spaced repetition update result
export interface SpacedRepetitionResult {
  correct: boolean;
  newMasteryLevel: MasteryLevel;
  newInterval: number;
  newEaseFactor: number;
  nextReviewDate: Date;
}

// Helper functions for mastery calculation
export function calculateMasteryProgress(mastery: MasteryLevel): number {
  return (mastery / 5) * 100;
}

export function getMasteryColor(mastery: MasteryLevel): string {
  const colors: Record<MasteryLevel, string> = {
    [MasteryLevel.NEW]: '#9CA3AF',      // Gray
    [MasteryLevel.LEARNING]: '#F59E0B', // Amber
    [MasteryLevel.FAMILIAR]: '#3B82F6', // Blue
    [MasteryLevel.PROFICIENT]: '#10B981', // Emerald
    [MasteryLevel.MASTERED]: '#8B5CF6',  // Purple
    [MasteryLevel.EXPERT]: '#EF4444'     // Red (expert badge)
  };
  return colors[mastery];
}

// Map database fields to interface fields
export function mapDBToVocabulary(db: UserVocabularyDB): UserVocabulary {
  return {
    id: db.id,
    userId: db.user_id,
    word: db.word,
    translation: db.translation,
    languageCode: db.language_code,
    firstSeenLessonId: db.first_seen_lesson_id,
    firstSeenAt: db.first_seen_at,
    lastReviewedAt: db.last_reviewed_at,
    timesSeen: db.times_seen,
    timesCorrect: db.times_correct,
    masteryLevel: db.mastery_level as MasteryLevel,
    confidenceScore: db.confidence_score,
    nextReviewAt: db.next_review_at,
    reviewIntervalDays: db.review_interval_days,
    easeFactor: db.ease_factor,
    partOfSpeech: db.part_of_speech,
    gender: db.gender,
    pronunciation: db.pronunciation,
    audioUrl: db.audio_url,
    notes: db.notes,
    tags: db.tags,
    aiExerciseCount: db.ai_exercise_count,
    lastAiExerciseAt: db.last_ai_exercise_at,
    createdAt: db.created_at,
    updatedAt: db.updated_at
  };
}
