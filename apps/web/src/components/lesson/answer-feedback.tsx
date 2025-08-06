'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Sparkles } from "lucide-react";
import { Exercise, MultipleChoiceExercise, TranslationExercise, SentenceTranslationExercise, FillInBlanksExercise } from "@/lib/types";

interface AnswerFeedbackProps {
  isCorrect: boolean | null;
  exercise: Exercise | undefined;
  selectedAnswer: string | null;
  lives: number;
  showExplanation: boolean;
  explanation: string;
  isLoadingExplanation: boolean;
  handleContinue: () => void;
  getAIExplanation: () => void;
  renderHighlightedExplanation: (text: string) => React.ReactNode;
}

export const AnswerFeedback = React.memo(({
  isCorrect,
  exercise,
  selectedAnswer,
  lives,
  showExplanation,
  explanation,
  isLoadingExplanation,
  handleContinue,
  getAIExplanation,
  renderHighlightedExplanation
}: AnswerFeedbackProps) => {
  if (selectedAnswer === null) return null;

  const getCorrectAnswer = () => {
    if (!exercise) return '';
    
    switch (exercise.type) {
      case 'multipleChoice':
      case 'translation':
        return (exercise as MultipleChoiceExercise | TranslationExercise).correctAnswer;
      case 'sentenceTranslation':
        return (exercise as SentenceTranslationExercise).correctAnswer;
      case 'fillInBlanks':
        // For fillInBlanks, show each blank's answer in the template context
        const blanksExercise = exercise as FillInBlanksExercise;
        const template = (blanksExercise as any).template || '';
        
        if (template) {
          // Replace each __BLANK__ with the correct answer
          let result = template;
          blanksExercise.correctBlanks.forEach((answer) => {
            result = result.replace('__BLANK__', answer);
          });
          return result;
        }
        
        // Fallback: just return the correct blanks without spaces
        return blanksExercise.correctBlanks.join('');
      default:
        return '';
    }
  };

  const showAIButton = exercise && (
    exercise.type === 'multipleChoice' || 
    exercise.type === 'translation' || 
    exercise.type === 'sentenceTranslation' || 
    exercise.type === 'fillInBlanks' || 
    exercise.type === 'matching'
  );

  return (
    <motion.div
      className={cn(
        "fixed bottom-0 left-0 right-0 p-4 border-t border-border",
        isCorrect === true ? "bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700" : "",
        isCorrect === false ? "bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700" : "",
        !isCorrect && "bg-background/80 backdrop-blur-md"
      )}
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      exit={{ y: 100 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div className="container mx-auto max-w-3xl">
        {isCorrect !== null && (
          <div className="space-y-3">
            {/* Mobile Layout */}
            <div className="sm:hidden">
              <div className="flex items-center justify-between mb-3">
                <div className={cn("font-bold flex items-center", isCorrect ? "text-green-600 dark:text-green-400" : "text-destructive")}>
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 10 }}>
                    {isCorrect ? <Check className="h-5 w-5 mr-2" /> : <X className="h-5 w-5 mr-2" />}
                  </motion.div>
                  <span className="text-lg">{isCorrect ? "Correct!" : "Incorrect"}</span>
                </div>
                <div className="flex items-center gap-2">
                  {showAIButton && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={getAIExplanation}
                      disabled={isLoadingExplanation}
                      className="h-8 w-8"
                    >
                      <Sparkles className="h-4 w-4" />
                    </Button>
                  )}
                  <Button onClick={handleContinue} disabled={lives <= 0} size="sm">
                    {lives <= 0 ? "Out of Lives" : "Continue"}
                  </Button>
                </div>
              </div>
              {/* Correct answer on separate line for mobile */}
              {isCorrect === false && exercise && (exercise.type === 'multipleChoice' || exercise.type === 'translation' || exercise.type === 'sentenceTranslation' || exercise.type === 'fillInBlanks') && (
                <div className="bg-muted/50 rounded-lg px-3 py-2">
                  <p className="text-xs text-muted-foreground mb-1">Correct answer:</p>
                  <p className="text-sm font-medium">{getCorrectAnswer()}</p>
                </div>
              )}
            </div>

            {/* Desktop Layout */}
            <div className="hidden sm:flex sm:items-center sm:justify-between">
              <div className={cn("font-bold flex items-center", isCorrect ? "text-green-600 dark:text-green-400" : "text-destructive")}>
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 10 }}>
                  {isCorrect ? <Check className="h-5 w-5 mr-2" /> : <X className="h-5 w-5 mr-2" />}
                </motion.div>
                {isCorrect ? "Correct!" : "Incorrect"}
                {/* Show correct answer inline on desktop */}
                {isCorrect === false && exercise && (exercise.type === 'multipleChoice' || exercise.type === 'translation' || exercise.type === 'sentenceTranslation' || exercise.type === 'fillInBlanks') && (
                  <span className="ml-4 text-sm font-normal text-muted-foreground">
                    Correct answer: {getCorrectAnswer()}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {showAIButton && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={getAIExplanation}
                    disabled={isLoadingExplanation}
                    className="gap-1.5"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {isLoadingExplanation ? 'Loading...' : 'Explain'}
                  </Button>
                )}
                <Button onClick={handleContinue} disabled={lives <= 0}>
                  {lives <= 0 ? "Out of Lives" : "Continue"}
                </Button>
              </div>
            </div>

            {/* AI Explanation Section */}
            <AnimatePresence>
              {showExplanation && explanation && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-background/50 backdrop-blur-sm rounded-lg p-4 border border-border/50">
                    <div className="flex items-start gap-2">
                      <Sparkles className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-foreground/90 leading-relaxed">
                        {renderHighlightedExplanation(explanation)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
});

AnswerFeedback.displayName = 'AnswerFeedback';
