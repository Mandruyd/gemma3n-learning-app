'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { 
  MultipleChoiceExercise, 
  TranslationExercise,
  MatchingExercise,
  MatchingPair,
  SentenceTranslationExercise,
  FillInBlanksExercise
} from "@/lib/types";
import { Check } from "lucide-react";

// Multiple Choice Exercise Renderer
export const MultipleChoiceRenderer = React.memo(({ 
  exercise, 
  shuffledOptions, 
  selectedAnswer, 
  isCorrect, 
  handleAnswerSelect, 
  lives 
}: {
  exercise: MultipleChoiceExercise;
  shuffledOptions: string[];
  selectedAnswer: string | null;
  isCorrect: boolean | null;
  handleAnswerSelect: (answer: string, exercise: MultipleChoiceExercise) => void;
  lives: number;
}) => {
  if (!exercise.options) return <p>Error: Options missing for multiple choice.</p>;
  
  return (
    <div className="grid gap-3">
      {shuffledOptions.map((option: string, index: number) => (
        <motion.div 
          key={option + index} 
          initial={{ opacity: 0, x: -10 }} 
          animate={{ opacity: 1, x: 0 }} 
          transition={{ delay: index * 0.1 }}
        >
          <Button
            className={cn(
              "relative justify-start text-left h-auto p-3 sm:p-4 pl-8 sm:pl-10 w-full text-sm sm:text-base text-foreground",
              "transition-all duration-200 hover:scale-[1.02]",
              "border-2 bg-card/50",
              selectedAnswer === option && isCorrect === true && "border-accent-green bg-accent-green/10 text-accent-green shadow-accent-green/20 shadow-lg",
              selectedAnswer === option && isCorrect === false && "border-destructive bg-destructive/10 text-destructive animate-shake",
              selectedAnswer && option === exercise.correctAnswer && "border-accent-green bg-accent-green/10 text-accent-green",
              selectedAnswer && selectedAnswer !== option && "opacity-50",
              !selectedAnswer && "border-accent-teal/30 hover:border-accent-teal/50 hover:bg-accent-teal/5 hover:shadow-accent-teal/20 hover:shadow-md"
            )}
            onClick={() => handleAnswerSelect(option, exercise)}
            disabled={selectedAnswer !== null || lives <= 0}
          >
            <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-semibold text-muted-foreground">
              {index + 1}
            </span>
            {option}
          </Button>
        </motion.div>
      ))}
    </div>
  );
});

MultipleChoiceRenderer.displayName = 'MultipleChoiceRenderer';

// Translation Exercise Renderer (similar to MC)
export const TranslationRenderer = React.memo(({ 
  exercise, 
  shuffledOptions, 
  selectedAnswer, 
  isCorrect, 
  handleAnswerSelect, 
  lives 
}: {
  exercise: TranslationExercise;
  shuffledOptions: string[];
  selectedAnswer: string | null;
  isCorrect: boolean | null;
  handleAnswerSelect: (answer: string, exercise: TranslationExercise) => void;
  lives: number;
}) => {
  if (!exercise.options) return <p>Error: Options missing for translation.</p>;
  
  return (
    <div className="grid gap-3">
      {shuffledOptions.map((option: string, index: number) => (
        <motion.div 
          key={option + index} 
          initial={{ opacity: 0, x: -10 }} 
          animate={{ opacity: 1, x: 0 }} 
          transition={{ delay: index * 0.1 }}
        >
          <Button
            className={cn(
              "relative justify-start text-left h-auto p-3 sm:p-4 pl-8 sm:pl-10 w-full text-sm sm:text-base text-foreground",
              "transition-all duration-200 hover:scale-[1.02]",
              "border-2 bg-card/50",
              selectedAnswer === option && isCorrect === true && "border-accent-green bg-accent-green/10 text-accent-green shadow-accent-green/20 shadow-lg",
              selectedAnswer === option && isCorrect === false && "border-destructive bg-destructive/10 text-destructive animate-shake",
              selectedAnswer && option === exercise.correctAnswer && "border-accent-green bg-accent-green/10 text-accent-green",
              selectedAnswer && selectedAnswer !== option && "opacity-50",
              !selectedAnswer && "border-accent-teal/30 hover:border-accent-teal/50 hover:bg-accent-teal/5 hover:shadow-accent-teal/20 hover:shadow-md"
            )}
            onClick={() => handleAnswerSelect(option, exercise)}
            disabled={selectedAnswer !== null || lives <= 0}
          >
            <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-semibold text-muted-foreground/50">
              {index + 1}
            </span>
            {option}
          </Button>
        </motion.div>
      ))}
    </div>
  );
});

TranslationRenderer.displayName = 'TranslationRenderer';

// Matching Exercise Renderer
export const MatchingRenderer = React.memo(({ 
  exercise,
  shuffledAnswers,
  selectedPromptId,
  selectedAnswerId,
  isItemMatched,
  handleMatchingSelect,
  lives
}: {
  exercise: MatchingExercise;
  shuffledAnswers: MatchingPair[];
  selectedPromptId: string | null;
  selectedAnswerId: string | null;
  isItemMatched: (id: string) => boolean;
  handleMatchingSelect: (id: string, type: 'prompt' | 'answer', exercise: MatchingExercise) => void;
  lives: number;
}) => {
  if (!exercise.pairs || exercise.pairs.length === 0 || shuffledAnswers.length === 0) {
    return <p>Error: Matching data incomplete.</p>;
  }
  
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6">
      {/* Prompts Column */}
      <div className="space-y-2 sm:space-y-3">
        <h3 className="font-medium text-muted-foreground text-sm sm:text-base">Prompts</h3>
        {exercise.pairs.map(({ prompt }, index) => (
          <motion.div 
            key={prompt.id} 
            initial={{ opacity: 0, x: -10 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ delay: index * 0.1 }}
          >
            <Button 
              variant="outline" 
              className={cn(
                "relative justify-start text-left h-auto p-2 sm:p-3 md:p-4 pl-7 sm:pl-8 md:pl-10 w-full text-xs sm:text-sm md:text-base text-foreground",
                "transition-all duration-200 border-2 bg-card/50",
                isItemMatched(prompt.id) && "border-accent-green bg-accent-green/10 !opacity-100 cursor-default shadow-accent-green/20 shadow-md text-accent-green",
                selectedPromptId === prompt.id && "border-accent-teal bg-accent-teal/10 shadow-accent-teal/20 shadow-md scale-[1.02]",
                isItemMatched(prompt.id) && "pointer-events-none",
                (selectedAnswerId || selectedPromptId) && !selectedPromptId && !isItemMatched(prompt.id) && "opacity-50",
                !isItemMatched(prompt.id) && !selectedPromptId && !selectedAnswerId && "border-accent-teal/30 hover:scale-[1.02] hover:shadow-md hover:border-accent-teal/50 hover:bg-accent-teal/5"
              )} 
              onClick={() => handleMatchingSelect(prompt.id, 'prompt', exercise)} 
              disabled={isItemMatched(prompt.id) || !!selectedPromptId || lives <= 0}
            >
              <span className="absolute left-2 sm:left-2.5 md:left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-semibold text-muted-foreground">
                {index + 1}
              </span>
              <div className="flex items-center justify-between w-full gap-1">
                <span className="truncate pr-1">{prompt.content}</span>
                {isItemMatched(prompt.id) && (
                  <Check className="h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-accent-green flex-shrink-0" />
                )}
              </div>
            </Button>
          </motion.div>
        ))}
      </div>
      
      {/* Answers Column */}
      <div className="space-y-2 sm:space-y-3">
        <h3 className="font-medium text-muted-foreground text-sm sm:text-base">Answers</h3>
        {shuffledAnswers.map((answer, index) => (
          <motion.div 
            key={answer.id} 
            initial={{ opacity: 0, x: 10 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ delay: index * 0.1 }}
          >
            <Button 
              variant="outline" 
              className={cn(
                "relative justify-start text-left h-auto p-2 sm:p-3 md:p-4 pl-7 sm:pl-8 md:pl-10 w-full text-xs sm:text-sm md:text-base text-foreground",
                "transition-all duration-200 border-2 bg-card/50",
                isItemMatched(answer.id) && "border-accent-green bg-accent-green/10 !opacity-100 cursor-default shadow-accent-green/20 shadow-md text-accent-green",
                selectedAnswerId === answer.id && "border-accent-teal bg-accent-teal/10 shadow-accent-teal/20 shadow-md scale-[1.02]",
                isItemMatched(answer.id) && "pointer-events-none",
                (selectedPromptId || selectedAnswerId) && !selectedAnswerId && !isItemMatched(answer.id) && "opacity-50",
                !isItemMatched(answer.id) && !selectedAnswerId && !selectedPromptId && "border-accent-teal/30 hover:scale-[1.02] hover:shadow-md hover:border-accent-teal/50 hover:bg-accent-teal/5"
              )} 
              onClick={() => handleMatchingSelect(answer.id, 'answer', exercise)} 
              disabled={isItemMatched(answer.id) || !!selectedAnswerId || lives <= 0}
            >
              <span className="absolute left-2 sm:left-2.5 md:left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-semibold text-muted-foreground">
                {index + 1}
              </span>
              <div className="flex items-center justify-between w-full gap-1">
                <span className="truncate pr-1">{answer.content}</span>
                {isItemMatched(answer.id) && (
                  <Check className="h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-accent-green flex-shrink-0" />
                )}
              </div>
            </Button>
          </motion.div>
        ))}
      </div>
    </div>
  );
});

MatchingRenderer.displayName = 'MatchingRenderer';
