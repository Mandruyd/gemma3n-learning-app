'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Flame, RefreshCw, Timer, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AdaptiveExercise, ExerciseDifficulty } from '@/lib/types/adaptive-learning';

interface AdaptiveExerciseWrapperProps {
  exercise: AdaptiveExercise;
  children: React.ReactNode;
  onComplete: (isCorrect: boolean, responseTime: number) => void;
  sessionAccuracy?: number;
  currentDifficulty?: ExerciseDifficulty;
}

export function AdaptiveExerciseWrapper({
  exercise,
  children,
  onComplete,
  sessionAccuracy = 0,
  currentDifficulty = 'medium'
}: AdaptiveExerciseWrapperProps) {
  const startTimeRef = useRef<number>(Date.now());
  const [showTimer, setShowTimer] = useState(true);
  const [elapsedTime, setElapsedTime] = useState(0);

  // Timer effect
  useEffect(() => {
    if (!showTimer) return;

    const interval = setInterval(() => {
      setElapsedTime(Date.now() - startTimeRef.current);
    }, 100);

    return () => clearInterval(interval);
  }, [showTimer]);

  // Intercept child component's onComplete
  const handleComplete = (isCorrect: boolean) => {
    const responseTime = Date.now() - startTimeRef.current;
    setShowTimer(false);
    onComplete(isCorrect, responseTime);
  };

  // Format time display
  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    return `${seconds}.${tenths}s`;
  };

  // Get difficulty color
  const getDifficultyColor = (difficulty: ExerciseDifficulty) => {
    switch (difficulty) {
      case 'easy':
        return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'hard':
        return 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400';
    }
  };

  return (
    <div className="space-y-4">
      {/* Exercise Header with Adaptive Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Difficulty Badge */}
          <Badge className={cn('text-xs', getDifficultyColor(exercise.difficulty))}>
            {exercise.difficulty}
          </Badge>
          
          {/* Review Indicator */}
          {exercise.isReview && (
            <Badge variant="secondary" className="text-xs flex items-center gap-1">
              <RefreshCw className="h-3 w-3" />
              Review
            </Badge>
          )}
          
          {/* Current Session Difficulty (if different from exercise) */}
          {currentDifficulty !== exercise.difficulty && (
            <Badge variant="outline" className="text-xs">
              Session: {currentDifficulty}
            </Badge>
          )}
        </div>
        
        <div className="flex items-center gap-3">
          {/* Response Time Indicator */}
          {showTimer && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Timer className="h-3.5 w-3.5" />
              <span className="font-mono">{formatTime(elapsedTime)}</span>
            </div>
          )}
          
          {/* Session Accuracy */}
          {sessionAccuracy > 0 && (
            <div className="flex items-center gap-1">
              <Zap className={cn(
                'h-3.5 w-3.5',
                sessionAccuracy >= 0.8 ? 'text-green-500' : 
                sessionAccuracy >= 0.6 ? 'text-yellow-500' : 
                'text-red-500'
              )} />
              <span className="text-sm font-medium">
                {Math.round(sessionAccuracy * 100)}%
              </span>
            </div>
          )}
        </div>
      </div>
      
      {/* Exercise Content */}
      <div className="relative">
        {/* Clone children and inject our handleComplete */}
        {React.Children.map(children, child => {
          if (React.isValidElement(child)) {
            return React.cloneElement(child as React.ReactElement<any>, {
              onComplete: handleComplete
            });
          }
          return child;
        })}
      </div>
      
      {/* Target Time Indicator */}
      {exercise.responseTimeTarget && showTimer && (
        <div className="text-xs text-muted-foreground text-center">
          Target time: {(exercise.responseTimeTarget / 1000).toFixed(1)}s
        </div>
      )}
    </div>
  );
}

// Streak indicator component
export function StreakIndicator({ streak }: { streak: number }) {
  if (streak < 2) return null;
  
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-100 dark:bg-orange-900/20 rounded-full">
      <Flame className={cn(
        'h-4 w-4',
        streak >= 7 ? 'text-orange-600 dark:text-orange-400' :
        streak >= 3 ? 'text-orange-500 dark:text-orange-500' :
        'text-orange-400 dark:text-orange-600'
      )} />
      <span className="text-sm font-semibold text-orange-700 dark:text-orange-300">
        {streak} day streak!
      </span>
    </div>
  );
}
