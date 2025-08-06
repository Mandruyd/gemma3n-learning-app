// Adaptive learning types
export type ExerciseDifficulty = 'easy' | 'medium' | 'hard';

// Constants
export const TARGET_ACCURACY = 0.75;
export const MIN_EXERCISES_FOR_ADJUSTMENT = 5;
export const SPACED_REPETITION_INTERVALS = [1, 3, 7, 14, 30, 90]; // Days between reviews

export interface ExerciseAttempt {
  userId: string;
  exerciseId: string;
  lessonId: string;
  isCorrect: boolean;
  responseTime: number;
  attemptNumber: number;
  hintUsed: boolean;
  metadata?: {
    sessionId?: string;
    difficulty?: ExerciseDifficulty;
    concepts?: string[];
  };
}

export interface UserProficiency {
  userId: string;
  totalExercises: number;
  correctAnswers: number;
  averageAccuracy: number;
  averageResponseTime: number;
  strongConcepts: string[];
  weakConcepts: string[];
  lastUpdated: Date;
  vocabularyLevel?: number;
  grammarLevel?: number;
  listeningLevel?: number;
  readingLevel?: number;
  overallLevel?: number;
  updatedAt?: Date;
}

export interface AdaptiveExercise {
  id: string;
  type: string;
  question: string;
  difficulty: ExerciseDifficulty;
  concepts: string[];
  estimatedTime: number;
  adaptivePriority: number;
  isReview?: boolean;
  responseTimeTarget?: number;
}

export interface LearningSession {
  id: string;
  userId: string;
  sessionStart: Date;
  sessionEnd?: Date;
  exercisesCompleted: number;
  correctAnswers: number;
  averageResponseTime: number;
  difficultyAdjustments: number;
}

export interface ConceptReview {
  id?: string;
  userId: string;
  conceptId: string;
  lessonId: string;
  lastReviewed?: Date;
  reviewCount: number;
  correctCount: number;
  nextReview?: Date;
  nextReviewDate?: Date;
  strength?: number;
  interval?: number;
  easeFactor?: number;
  repetitions?: number;
}

export class AdaptiveSessionTracker {
  sessionId: string;
  currentDifficulty: ExerciseDifficulty;
  exercisesCompleted: number = 0;
  correctAnswers: number = 0;
  totalResponseTime: number = 0;
  recentPerformance: boolean[] = [];
  
  constructor(sessionId: string, initialDifficulty: ExerciseDifficulty) {
    this.sessionId = sessionId;
    this.currentDifficulty = initialDifficulty;
  }
  
  updatePerformance(isCorrect: boolean, responseTime: number) {
    this.exercisesCompleted++;
    if (isCorrect) this.correctAnswers++;
    this.totalResponseTime += responseTime;
    
    this.recentPerformance.push(isCorrect);
    if (this.recentPerformance.length > 5) {
      this.recentPerformance.shift();
    }
  }
  
  getAccuracy(): number {
    return this.exercisesCompleted > 0 
      ? this.correctAnswers / this.exercisesCompleted 
      : 0;
  }
  
  shouldAdjustDifficulty(): boolean {
    if (this.recentPerformance.length < 3) return false;
    
    const recentAccuracy = this.recentPerformance.filter(p => p).length / this.recentPerformance.length;
    return recentAccuracy < 0.5 || recentAccuracy > 0.8;
  }
  
  getNextDifficulty(): ExerciseDifficulty {
    if (this.recentPerformance.length < 3) return this.currentDifficulty;
    
    const recentAccuracy = this.recentPerformance.filter(p => p).length / this.recentPerformance.length;
    
    if (recentAccuracy < 0.5) {
      // Too hard, make easier
      if (this.currentDifficulty === 'hard') return 'medium';
      if (this.currentDifficulty === 'medium') return 'easy';
      return 'easy';
    } else if (recentAccuracy > 0.8) {
      // Too easy, make harder
      if (this.currentDifficulty === 'easy') return 'medium';
      if (this.currentDifficulty === 'medium') return 'hard';
      return 'hard';
    }
    
    return this.currentDifficulty;
  }
}
