'use client';

import React from 'react';
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ArrowLeft, Heart, Clock, Forward } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { formatTime } from '@repo/utils';

interface LessonHeaderProps {
  progress: number;
  lives: number;
  timer: number;
  lessonTimer: number | null;
  isTimedChallenge: boolean;
  availableSkips: number;
  selectedAnswer: string | null;
  onSkipExercise: () => void;
}

export const LessonHeader = React.memo(({
  progress,
  lives,
  timer,
  lessonTimer,
  isTimedChallenge,
  availableSkips,
  selectedAnswer,
  onSkipExercise
}: LessonHeaderProps) => {
  return (
    <>
      <header className="bg-background/50 backdrop-blur-md border-b border-border/50 sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center">
          <div className="flex items-center justify-between gap-3 sm:gap-4 w-full">
            <Link href="/">
              <Button 
                variant="ghost" 
                size="icon" 
                className="rounded-lg h-8 w-8 sm:h-9 sm:w-9 hover:bg-foreground/5"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            
            <div className="flex-1 mx-3 sm:mx-6">
              <Progress value={progress} className="h-1.5 sm:h-2" />
            </div>
            
            <div className="flex items-center gap-2 sm:gap-4">
              {/* Timer with refined styling */}
              <div className={cn(
                "flex items-center gap-1.5 text-xs sm:text-sm font-medium px-2 py-1 rounded-md",
                isTimedChallenge 
                  ? "bg-red-500/10 text-red-600 dark:text-red-400" 
                  : "text-muted-foreground"
              )}>
                <Clock className="h-3.5 w-3.5" />
                <span className="font-mono">
                  {isTimedChallenge ? formatTime(lessonTimer ?? 0) : formatTime(timer)}
                </span>
              </div>
              
              {/* Lives with better spacing */}
              <div className="flex items-center gap-0.5">
                {[...Array(lives)].map((_, i) => (
                  <motion.div 
                    key={i} 
                    initial={{ scale: 0 }} 
                    animate={{ scale: 1 }} 
                    transition={{ delay: i * 0.05 }}
                  >
                    <Heart className="h-4 w-4 sm:h-5 sm:w-5 text-red-500 fill-red-500" />
                  </motion.div>
                ))}
                {[...Array(Math.max(0, 3 - lives))].map((_, i) => (
                  <Heart 
                    key={i + lives} 
                    className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground/30" 
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Skip Button - Positioned Top Right */}
      {availableSkips > 0 && selectedAnswer === null && (
        <TooltipProvider delayDuration={100}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onSkipExercise}
                className="absolute top-20 right-4 z-20 rounded-full h-8 w-8 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Forward className="h-4 w-4" />
                <span className="sr-only">Skip Exercise ({availableSkips} left)</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>Skip Exercise ({availableSkips} left)</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </>
  );
});

LessonHeader.displayName = 'LessonHeader';
