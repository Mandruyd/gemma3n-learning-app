import { useState, useEffect, useRef } from 'react';
import { useUserProgressStore } from '@/store/user-progress';
import { AdaptiveLearningSystem } from '@/lib/services/adaptive-learning';
import { scheduleReview, getDueReviews } from '@/lib/services/spaced-repetition';
import {
  ExerciseAttempt,
  AdaptiveExercise,
  UserProficiency,
  ExerciseDifficulty,
  AdaptiveSessionTracker
} from '@/lib/types/adaptive-learning';

interface UseAdaptiveLearningReturn {
  // Session management
  sessionId: string | null;
  sessionTracker: AdaptiveSessionTracker | null;
  startSession: () => Promise<void>;
  endSession: () => Promise<void>;
  
  // Exercise tracking
  trackExerciseAttempt: (
    exerciseId: string,
    isCorrect: boolean,
    responseTime: number,
    concepts?: string[]
  ) => Promise<void>;
  
  // Performance metrics
  accuracy: number;
  currentDifficulty: ExerciseDifficulty;
  exercisesCompleted: number;
  
  // User proficiency
  userProficiency: UserProficiency | null;
  isLoading: boolean;
}

export function useAdaptiveLearning(lessonId: string): UseAdaptiveLearningReturn {
  const { user } = useUserProgressStore();
  const userId = user?.id;
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionTracker, setSessionTracker] = useState<AdaptiveSessionTracker | null>(null);
  const [userProficiency, setUserProficiency] = useState<UserProficiency | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const attemptNumberRef = useRef<Record<string, number>>({});

  // Load user proficiency on mount
  useEffect(() => {
    if (userId) {
      loadUserProficiency();
    }
  }, [userId]);

  const loadUserProficiency = async () => {
    if (!userId) return;
    
    setIsLoading(true);
    try {
      const proficiency = await AdaptiveLearningSystem.getAdaptiveLearningProfile(userId, 'it').then(profile => ({
        userId,
        totalExercises: 0,
        correctAnswers: 0,
        averageAccuracy: 0.7,
        averageResponseTime: 30,
        strongConcepts: profile.strengths,
        weakConcepts: profile.weaknesses,
        lastUpdated: profile.lastUpdated
      }));
      setUserProficiency(proficiency);
    } catch (error) {
      console.error('Error loading user proficiency:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const startSession = async () => {
    if (!userId) return;

    try {
      const newSessionId = await AdaptiveLearningSystem.startLearningSession(userId, 'it');
      setSessionId(newSessionId);
      
      const tracker = new AdaptiveSessionTracker(
        newSessionId,
        userProficiency ? getDifficultyFromProficiency(userProficiency) : 'medium'
      );
      setSessionTracker(tracker);
    } catch (error) {
      console.error('Error starting session:', error);
    }
  };

  const endSession = async () => {
    if (!sessionId) return;

    try {
      await AdaptiveLearningSystem.endLearningSession(sessionId);
      setSessionId(null);
      setSessionTracker(null);
      attemptNumberRef.current = {};
      
      // Reload proficiency after session
      await loadUserProficiency();
    } catch (error) {
      console.error('Error ending session:', error);
    }
  };

  const trackExerciseAttempt = async (
    exerciseId: string,
    isCorrect: boolean,
    responseTime: number,
    concepts: string[] = []
  ) => {
    if (!userId || !sessionTracker || !sessionId) return;

    // Track attempt number
    const attemptNumber = (attemptNumberRef.current[exerciseId] || 0) + 1;
    attemptNumberRef.current[exerciseId] = attemptNumber;

    // Update session tracker
    sessionTracker.updatePerformance(isCorrect, responseTime);

    // Create attempt record
    const attempt: ExerciseAttempt = {
      userId,
      exerciseId,
      lessonId,
      isCorrect,
      responseTime,
      attemptNumber,
      hintUsed: false,
      metadata: {
        sessionId,
        difficulty: sessionTracker.currentDifficulty,
        concepts
      }
    };

    try {
      // Track in database
      await AdaptiveLearningSystem.trackExerciseAttempt(
        userId,
        lessonId,
        exerciseId,
        'unknown', // exercise type
        isCorrect,
        responseTime,
        0, // hints used
        null, // user answer
        null, // correct answer
        attempt.metadata
      );

      // Update spaced repetition
      if (concepts.length > 0) {
        for (const concept of concepts) {
          // Quality is 4 for correct, 2 for incorrect (SM-2 algorithm uses 0-5 scale)
          const quality = isCorrect ? 4 : 2;
          await scheduleReview(userId, concept, quality);
        }
      }

      // Check if difficulty should be adjusted
      if (sessionTracker.shouldAdjustDifficulty()) {
        const newDifficulty = sessionTracker.getNextDifficulty();
        if (newDifficulty !== sessionTracker.currentDifficulty) {
          sessionTracker.currentDifficulty = newDifficulty;
          await AdaptiveLearningSystem.updateSessionProgress(sessionId, false, 0);
        }
      }
    } catch (error) {
      console.error('Error tracking exercise attempt:', error);
    }
  };

  return {
    // Session management
    sessionId,
    sessionTracker,
    startSession,
    endSession,
    
    // Exercise tracking
    trackExerciseAttempt,
    
    // Performance metrics
    accuracy: sessionTracker?.getAccuracy() || 0,
    currentDifficulty: sessionTracker?.currentDifficulty || 'medium',
    exercisesCompleted: sessionTracker?.exercisesCompleted || 0,
    
    // User proficiency
    userProficiency,
    isLoading
  };
}

// Helper function to determine difficulty from proficiency
function getDifficultyFromProficiency(proficiency: UserProficiency): ExerciseDifficulty {
  if (proficiency.averageAccuracy < 0.6) return 'easy';
  if (proficiency.averageAccuracy < 0.8) return 'medium';
  return 'hard';
}

// Hook for loading adaptive exercises
export function useAdaptiveExercises(lessonId: string, language: 'it' | 'es' | 'fr' | 'de' | 'pt' = 'it') {
  const { user, selectedLanguage } = useUserProgressStore();
  const userId = user?.id;
  const [exercises, setExercises] = useState<AdaptiveExercise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const lang = language || selectedLanguage;

  useEffect(() => {
    if (userId && lessonId) {
      loadAdaptiveExercises();
    }
  }, [userId, lessonId, lang]);

  const loadAdaptiveExercises = async () => {
    if (!userId) return;
    
    setIsLoading(true);
    try {
      // Use the lesson loader service instead of direct fetch
      const { lessonLoader } = await import('@/lib/services/lesson-loader');
      const lessonData = await lessonLoader.loadLesson(lessonId, lang);
      
      if (!lessonData) {
        setExercises([]);
        return;
      }
      
      const lessonExercises = lessonData.exercises || [];

      // Get review items
      const dueReviews = await getDueReviews(userId);
      
      // Convert lesson exercises to adaptive format
      const adaptedExercises: AdaptiveExercise[] = lessonExercises.map((exercise: any) => ({
        id: exercise.id,
        type: exercise.type,
        question: exercise.question || exercise.text || '',
        difficulty: 'medium' as ExerciseDifficulty,
        concepts: [],
        estimatedTime: 30,
        adaptivePriority: 0.5
      }));

      // Add review exercises if any
      if (dueReviews.length > 0) {
        // Prioritize review exercises
        adaptedExercises.forEach(ex => ex.adaptivePriority = 0.3);
        
        // Add review exercises at the beginning
        const reviewExercises: AdaptiveExercise[] = dueReviews.slice(0, 3).map(review => ({
          id: `review-${review.conceptId}`,
          type: 'review',
          question: `Review: ${review.conceptId}`,
          difficulty: 'medium' as ExerciseDifficulty,
          concepts: [review.conceptId],
          estimatedTime: 30,
          adaptivePriority: 0.8,
          isReview: true
        }));
        
        adaptedExercises.unshift(...reviewExercises);
      }

      setExercises(adaptedExercises);
    } catch (error) {
      console.error('Error loading adaptive exercises:', error);
      setExercises([]);
    } finally {
      setIsLoading(false);
    }
  };

  return { exercises, isLoading, refetch: loadAdaptiveExercises };
}
