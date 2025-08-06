import { useState, useEffect, useCallback } from 'react';
import { Exercise, Lesson } from '@/lib/types';
import { useUserProgressStore } from '@/store/user-progress';
import { useRouter } from 'next/navigation';
import useSound from 'use-sound';

// Sound effects hook
export const useLessonSounds = () => {
  const [playCorrectSound] = useSound('/sounds/correct.mp3');
  const [playIncorrectSound] = useSound('/sounds/incorrect.mp3');
  const [playFailSound] = useSound('/sounds/fail.mp3');
  
  return {
    playCorrectSound,
    playIncorrectSound,
    playFailSound
  };
};

// Timer hook
export const useLessonTimer = (
  lessonData: Lesson | undefined,
  isLoading: boolean,
  setError: (error: string | null) => void
) => {
  const [timer, setTimer] = useState(0);
  const [lessonTimer, setLessonTimer] = useState<number | null>(null);
  const [isTimerActive, setIsTimerActive] = useState(false);
  
  const { playFailSound } = useLessonSounds();

  // Regular timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (!isLoading && lessonData && !lessonData.challengeType) {
      interval = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLoading, lessonData]);

  // Countdown timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerActive && lessonTimer !== null && lessonTimer > 0) {
      interval = setInterval(() => {
        setLessonTimer((prev) => {
          const newTime = prev !== null ? prev - 1 : 0;
          if (newTime <= 0) {
            playFailSound();
            setError("Time's Up!");
            setIsTimerActive(false);
            if (interval) clearInterval(interval);
            return 0;
          }
          return newTime;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerActive, lessonTimer, playFailSound, setError]);

  return {
    timer,
    lessonTimer,
    isTimerActive,
    setTimer,
    setLessonTimer,
    setIsTimerActive
  };
};

// Lesson completion hook
export const useLessonCompletion = (
  lessonData: Lesson | undefined,
  isReviewSession: boolean,
  searchParams: URLSearchParams
) => {
  const router = useRouter();
  const {
    addXP,
    addGems,
    updateDailyProgress,
    checkAndManageStreak,
    completeLessonToday,
    recordLastLessonResult,
    markLessonCompleted,
    unlockLesson,
    loadInitialData
  } = useUserProgressStore();

  const handleLessonComplete = useCallback(async () => {
    if (!lessonData) return;

    const lang = (searchParams.get('lang') as 'it' | 'es' | 'ro') || 'it';
    
    // Calculate rewards
    const baseXP = lessonData.xpReward || 10;
    const awardedXP = isReviewSession ? Math.max(1, Math.floor(baseXP / 2)) : baseXP;
    const awardedGems = isReviewSession ? 0 : lessonData.gemRewardOnCompletion || 0;

    // Record result with exercises for vocabulary extraction
    recordLastLessonResult({ 
      lessonId: lessonData.id, 
      baseXpEarned: awardedXP, 
      gemsEarned: awardedGems,
      exercises: lessonData.exercises 
    });

    // Add rewards
    addXP(awardedXP, 'lesson');
    if (awardedGems > 0) {
      addGems(awardedGems);
    }

    // Update progress
    updateDailyProgress(awardedXP);
    checkAndManageStreak(new Date());
    completeLessonToday();

    // Mark lesson complete and unlock next via API
    if (!isReviewSession) {
      try {
        console.log('[LESSON HOOKS] Calling complete API for:', lessonData.id, lang);
        
        const response = await fetch('/api/lesson-progress/complete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            lessonId: lessonData.id,
            courseCode: lang,
            xpEarned: awardedXP,
            score: 100  // You can calculate actual score if needed
          })
        });

        if (!response.ok) {
          console.error('Failed to complete lesson:', await response.text());
          return;
        }

        const result = await response.json();
        console.log('[LESSON HOOKS] API response:', result);
        
        // Update local store with the results from the API
        markLessonCompleted(lessonData.id, lang);
        if (result.nextLessonId) {
          console.log('[LESSON HOOKS] Unlocking next lesson:', result.nextLessonId);
          unlockLesson(result.nextLessonId, lang);
        }
        
        // Add a small delay before refreshing to ensure database has been updated
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Refresh the store from database to ensure sync
        console.log('[LESSON HOOKS] Refreshing store from database...');
        await loadInitialData();
      } catch (error) {
        console.error('Error completing lesson:', error);
      }
    }

    // Redirect to completion page
    console.log('[LESSON HOOKS] About to redirect. lastLessonResult exercises:', lessonData.exercises?.length || 0);
    router.push("/lesson/completed");
  }, [
    lessonData,
    isReviewSession,
    searchParams,
    router,
    addXP,
    addGems,
    updateDailyProgress,
    checkAndManageStreak,
    completeLessonToday,
    recordLastLessonResult,
    markLessonCompleted,
    unlockLesson,
    loadInitialData
  ]);

  return { handleLessonComplete };
};

// Mistake tracking hook
export const useMistakeTracking = () => {
  const trackMistake = useCallback((lessonId: string, exerciseId: string) => {
    try {
      const currentMistakes = JSON.parse(localStorage.getItem('mistakes') || '[]');
      const mistake = { lessonId, exerciseId };
      
      if (!currentMistakes.some((m: any) => 
        m.lessonId === mistake.lessonId && m.exerciseId === mistake.exerciseId
      )) {
        const newMistakes = [...currentMistakes, mistake];
        localStorage.setItem('mistakes', JSON.stringify(newMistakes));
      }
    } catch (err) {
      console.error("Failed to save mistake:", err);
    }
  }, []);

  return { trackMistake };
};

// AI explanation hook
export const useAIExplanation = (
  exercise: Exercise | undefined,
  selectedAnswer: string | null,
  searchParams: URLSearchParams
) => {
  const [showExplanation, setShowExplanation] = useState(false);
  const [explanation, setExplanation] = useState<string>('');
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);

  const getAIExplanation = useCallback(async () => {
    if (!exercise || isLoadingExplanation) return;
    
    setIsLoadingExplanation(true);
    try {
      // Import dynamically to avoid circular dependencies
      const { aiServiceClient } = await import('@/lib/ai-service-client');
      
      let prompt = '';
      const lang = searchParams.get('lang') as 'it' | 'es' | 'ro' || 'it';
      const targetLang = lang === 'it' ? 'Italian' : lang === 'es' ? 'Spanish' : 'Romanian';
      
      // Generate prompt based on exercise type
      switch (exercise.type) {
        case 'multipleChoice':
        case 'translation':
          prompt = `Explain why "${(exercise as any).correctAnswer}" is the correct answer to the question "${exercise.question}" in a ${targetLang} learning context. ${selectedAnswer !== (exercise as any).correctAnswer ? `Also explain why "${selectedAnswer}" is incorrect.` : ''} Keep it brief and educational (2-3 sentences).`;
          break;
        case 'sentenceTranslation':
          prompt = `Explain the correct ${targetLang} translation: "${(exercise as any).correctAnswer}" for the sentence "${(exercise as any).promptSentence}". ${selectedAnswer !== (exercise as any).correctAnswer ? `Explain what's wrong with "${selectedAnswer}".` : ''} Focus on grammar and vocabulary. Keep it brief (2-3 sentences).`;
          break;
        case 'fillInBlanks':
          prompt = `Explain why the correct blanks are "${(exercise as any).correctBlanks.join(', ')}" in this ${targetLang} sentence context. ${selectedAnswer !== (exercise as any).correctBlanks.join(' ') ? `Explain what's wrong with "${selectedAnswer}".` : ''} Keep it brief (2-3 sentences).`;
          break;
        case 'matching':
          prompt = `Explain the correct matching pairs in this ${targetLang} exercise: "${exercise.question}". Focus on why these specific items match. Keep it brief (2-3 sentences).`;
          break;
      }
      
      if (prompt) {
        const response = await aiServiceClient.generate(prompt, {
          temperature: 0.3,
          max_tokens: 150
        });
        setExplanation(response);
        setShowExplanation(true);
      }
    } catch (error) {
      console.error('Error getting AI explanation:', error);
      setExplanation('Sorry, I couldn\'t generate an explanation at this time.');
      setShowExplanation(true);
    } finally {
      setIsLoadingExplanation(false);
    }
  }, [exercise, selectedAnswer, isLoadingExplanation, searchParams]);

  return {
    showExplanation,
    explanation,
    isLoadingExplanation,
    getAIExplanation,
    setShowExplanation,
    setExplanation
  };
};
