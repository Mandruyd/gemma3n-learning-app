import { AdaptiveLearningService } from './adaptive-learning-db';

// Type definitions
export interface AdaptiveLearningProfile {
  userId: string;
  languageCode: string;
  proficiencyLevel: string;
  strengths: string[];
  weaknesses: string[];
  preferredExerciseTypes: string[];
  optimalDifficulty: number;
  lastUpdated: Date;
}

export interface PersonalizedExercise {
  exerciseId: string;
  type: string;
  difficulty: number;
  estimatedTime: number;
  adaptivePriority: number;
}

export interface PerformanceMetrics {
  accuracy: number;
  totalExercises: number;
  averageTimePerExercise: number;
  improvementTrend: number;
  exerciseTypeBreakdown: Record<string, number>;
}

// Difficulty adjustment algorithm
function calculateNewDifficulty(
  currentDifficulty: number,
  performance: number,
  targetSuccessRate: number = 0.7
): number {
  const error = performance - targetSuccessRate;
  const adjustment = error * 0.3; // Learning rate
  return Math.max(0.1, Math.min(1, currentDifficulty - adjustment));
}

// Performance calculation
function calculatePerformance(correct: number, total: number, timePerQuestion: number): number {
  if (total === 0) return 0;
  const accuracy = correct / total;
  const speedFactor = Math.min(1, 30 / timePerQuestion); // Ideal time: 30 seconds
  return accuracy * 0.7 + speedFactor * 0.3;
}

export class AdaptiveLearningSystem {
  static async trackExerciseAttempt(
    userId: string,
    lessonId: string,
    exerciseId: string,
    exerciseType: string,
    isCorrect: boolean,
    timeTaken: number,
    hintsUsed: number = 0,
    userAnswer: any,
    correctAnswer: any,
    metadata?: any
  ) {
    // Record the attempt
    await AdaptiveLearningService.recordExerciseAttempt({
      userId,
      lessonId,
      exerciseId,
      exerciseType,
      isCorrect,
      timeTaken,
      hintsUsed,
      userAnswer,
      correctAnswer,
      metadata
    });

    // Update learning session if active
    const sessions = await AdaptiveLearningService.getRecentSessions(userId, 1);
    const activeSession = sessions[0];
    
    if (activeSession && !activeSession.endedAt) {
      await AdaptiveLearningService.updateLearningSession(activeSession.id, {
        exercisesAttempted: activeSession.exercisesAttempted + 1,
        correctAnswers: activeSession.correctAnswers + (isCorrect ? 1 : 0)
      });
    }
  }

  static async updateUserProficiency(
    userId: string,
    languageCode: string,
    exerciseType: string,
    isCorrect: boolean
  ) {
    const proficiency = await AdaptiveLearningService.getOrCreateUserProficiency(userId, languageCode);
    
    if (!proficiency) return;

    const updates: any = {};
    
    // Update specific scores based on exercise type
    switch (exerciseType) {
      case 'vocabulary':
      case 'fill-in-the-blank':
        updates.vocabularySize = Math.min(10000, proficiency.vocabularySize + (isCorrect ? 1 : 0));
        break;
      case 'grammar':
      case 'sentence-structure':
        const grammarAdjust = isCorrect ? 0.01 : -0.005;
        updates.grammarScore = Math.max(0, Math.min(1, proficiency.grammarScore + grammarAdjust));
        break;
      case 'pronunciation':
      case 'speaking':
        const pronAdjust = isCorrect ? 0.01 : -0.005;
        updates.pronunciationScore = Math.max(0, Math.min(1, proficiency.pronunciationScore + pronAdjust));
        break;
      case 'conversation':
      case 'writing':
        const fluencyAdjust = isCorrect ? 0.01 : -0.005;
        updates.fluencyScore = Math.max(0, Math.min(1, proficiency.fluencyScore + fluencyAdjust));
        break;
    }

    // Calculate overall score
    const newScores = {
      vocabulary: updates.vocabularySize || proficiency.vocabularySize,
      grammar: updates.grammarScore || proficiency.grammarScore,
      pronunciation: updates.pronunciationScore || proficiency.pronunciationScore,
      fluency: updates.fluencyScore || proficiency.fluencyScore
    };

    updates.overallScore = (
      (newScores.vocabulary / 10000) * 0.25 +
      newScores.grammar * 0.25 +
      newScores.pronunciation * 0.25 +
      newScores.fluency * 0.25
    );

    // Update proficiency level
    if (updates.overallScore < 0.3) {
      updates.proficiencyLevel = 'beginner';
    } else if (updates.overallScore < 0.6) {
      updates.proficiencyLevel = 'intermediate';
    } else {
      updates.proficiencyLevel = 'advanced';
    }

    await AdaptiveLearningService.updateUserProficiency(userId, languageCode, updates);
  }

  static async getAdaptiveLearningProfile(userId: string, languageCode: string): Promise<AdaptiveLearningProfile> {
    const proficiency = await AdaptiveLearningService.getOrCreateUserProficiency(userId, languageCode);
    const recentAttempts = await AdaptiveLearningService.getExerciseAttempts(userId, { limit: 100 });
    const sessions = await AdaptiveLearningService.getRecentSessions(userId, 10);

    // Calculate strengths and weaknesses
    const exerciseTypeStats: Record<string, { correct: number; total: number }> = {};
    
    for (const attempt of recentAttempts) {
      if (!exerciseTypeStats[attempt.exerciseType]) {
        exerciseTypeStats[attempt.exerciseType] = { correct: 0, total: 0 };
      }
      exerciseTypeStats[attempt.exerciseType].total++;
      if (attempt.isCorrect) {
        exerciseTypeStats[attempt.exerciseType].correct++;
      }
    }

    const strengths: string[] = [];
    const weaknesses: string[] = [];

    for (const [type, stats] of Object.entries(exerciseTypeStats)) {
      const accuracy = stats.total > 0 ? stats.correct / stats.total : 0;
      if (accuracy >= 0.8) {
        strengths.push(type);
      } else if (accuracy < 0.6) {
        weaknesses.push(type);
      }
    }

    // Calculate optimal difficulty
    const recentAccuracy = recentAttempts.length > 0
      ? recentAttempts.filter(a => a.isCorrect).length / recentAttempts.length
      : 0.7;
    
    const optimalDifficulty = calculateNewDifficulty(0.5, recentAccuracy);

    // Determine preferred exercise types based on performance
    const preferredExerciseTypes = Object.entries(exerciseTypeStats)
      .sort((a, b) => {
        const accuracyA = a[1].total > 0 ? a[1].correct / a[1].total : 0;
        const accuracyB = b[1].total > 0 ? b[1].correct / b[1].total : 0;
        return accuracyB - accuracyA;
      })
      .slice(0, 3)
      .map(([type]) => type);

    return {
      userId,
      languageCode,
      proficiencyLevel: proficiency?.proficiencyLevel || 'beginner',
      strengths,
      weaknesses,
      preferredExerciseTypes,
      optimalDifficulty,
      lastUpdated: new Date()
    };
  }

  static async startLearningSession(
    userId: string,
    languageCode: string,
    sessionGoals?: any
  ): Promise<string> {
    const session = await AdaptiveLearningService.startLearningSession(
      userId,
      languageCode,
      sessionGoals
    );
    
    return session?.id || '';
  }

  static async endLearningSession(sessionId: string): Promise<void> {
    await AdaptiveLearningService.endLearningSession(sessionId);
  }

  static async updateSessionProgress(
    sessionId: string,
    lessonCompleted: boolean = false,
    xpEarned: number = 0
  ): Promise<void> {
    const updates: any = {};
    
    if (lessonCompleted) {
      updates.lessonsCompleted = { increment: 1 };
    }
    
    if (xpEarned > 0) {
      updates.xpEarned = { increment: xpEarned };
    }

    await AdaptiveLearningService.updateLearningSession(sessionId, updates);
  }

  static async getPerformanceMetrics(
    userId: string,
    timeframe: 'day' | 'week' | 'month' = 'week'
  ): Promise<PerformanceMetrics> {
    const now = new Date();
    const fromDate = new Date();
    
    switch (timeframe) {
      case 'day':
        fromDate.setDate(now.getDate() - 1);
        break;
      case 'week':
        fromDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        fromDate.setMonth(now.getMonth() - 1);
        break;
    }

    const attempts = await AdaptiveLearningService.getExerciseAttempts(userId, {
      fromDate,
      toDate: now
    });

    // Calculate metrics
    const totalExercises = attempts.length;
    const correctAnswers = attempts.filter(a => a.isCorrect).length;
    const accuracy = totalExercises > 0 ? correctAnswers / totalExercises : 0;
    
    const totalTime = attempts.reduce((sum, a) => sum + a.timeTaken, 0);
    const averageTimePerExercise = totalExercises > 0 ? totalTime / totalExercises : 0;

    // Calculate improvement trend
    const midpoint = Math.floor(attempts.length / 2);
    const firstHalf = attempts.slice(0, midpoint);
    const secondHalf = attempts.slice(midpoint);
    
    const firstHalfAccuracy = firstHalf.length > 0
      ? firstHalf.filter(a => a.isCorrect).length / firstHalf.length
      : 0;
    const secondHalfAccuracy = secondHalf.length > 0
      ? secondHalf.filter(a => a.isCorrect).length / secondHalf.length
      : 0;
    
    const improvementTrend = secondHalfAccuracy - firstHalfAccuracy;

    // Exercise type breakdown
    const exerciseTypeBreakdown: Record<string, number> = {};
    for (const attempt of attempts) {
      exerciseTypeBreakdown[attempt.exerciseType] = 
        (exerciseTypeBreakdown[attempt.exerciseType] || 0) + 1;
    }

    return {
      accuracy,
      totalExercises,
      averageTimePerExercise,
      improvementTrend,
      exerciseTypeBreakdown
    };
  }

  static async generatePersonalizedExercises(
    userId: string,
    languageCode: string,
    count: number = 5
  ): Promise<PersonalizedExercise[]> {
    const profile = await this.getAdaptiveLearningProfile(userId, languageCode);
    const exercises: PersonalizedExercise[] = [];

    // Mix of exercises targeting weaknesses and maintaining strengths
    const weaknessExercises = Math.ceil(count * 0.6);
    const strengthExercises = Math.floor(count * 0.4);

    // This is a placeholder - in real implementation, you'd generate
    // exercises based on the profile
    for (let i = 0; i < count; i++) {
      const targetWeakness = i < weaknessExercises && profile.weaknesses.length > 0;
      const exerciseType = targetWeakness
        ? profile.weaknesses[i % profile.weaknesses.length]
        : profile.strengths[i % Math.max(1, profile.strengths.length)] || 'vocabulary';

      exercises.push({
        exerciseId: `adaptive-${Date.now()}-${i}`,
        type: exerciseType,
        difficulty: profile.optimalDifficulty,
        estimatedTime: 30,
        adaptivePriority: targetWeakness ? 0.8 : 0.4
      });
    }

    return exercises;
  }
}

// Export the service for direct use if needed
export { AdaptiveLearningService };
