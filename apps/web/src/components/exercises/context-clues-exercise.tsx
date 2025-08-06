'use client';

import React, { useState, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, X, Search, Lightbulb } from "lucide-react";
import { ContextCluesExercise } from "@/lib/types";

interface ContextCluesExerciseProps {
  exercise: ContextCluesExercise;
  onComplete: (correct: boolean) => void;
  disabled?: boolean;
}

export function ContextCluesExerciseComponent({ 
  exercise, 
  onComplete, 
  disabled = false 
}: ContextCluesExerciseProps) {
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showHints, setShowHints] = useState(false);

  const handleAnswerSelect = useCallback((answer: string) => {
    if (submitted || disabled) return;
    setSelectedAnswer(answer);
  }, [submitted, disabled]);

  const handleSubmit = useCallback(() => {
    if (!selectedAnswer || submitted || disabled) return;
    
    const correct = selectedAnswer === exercise.correctAnswer;
    setIsCorrect(correct);
    setSubmitted(true);
    onComplete(correct);
  }, [selectedAnswer, exercise.correctAnswer, submitted, disabled, onComplete]);

  const highlightUnknownWord = (text: string) => {
    const parts = text.split(new RegExp(`(\\b${exercise.unknownWord}\\b)`, 'gi'));
    return parts.map((part, index) => {
      if (part.toLowerCase() === exercise.unknownWord.toLowerCase()) {
        return (
          <span 
            key={index} 
            className="bg-yellow-200 dark:bg-yellow-800 px-1 rounded font-semibold text-yellow-900 dark:text-yellow-100"
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="space-y-6">
      {/* Exercise Header */}
      <Card className="border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Search className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              Context Clues
            </span>
          </div>
          <p className="text-emerald-800 dark:text-emerald-200 text-sm">
            Read the passage and use context clues to determine the meaning of the highlighted word.
          </p>
        </CardContent>
      </Card>

      {/* Unknown Word Badge */}
      <div className="text-center">
        <Label className="text-sm font-medium text-muted-foreground mb-2 block">
          Find the meaning of:
        </Label>
        <Badge variant="outline" className="text-lg px-4 py-2 bg-yellow-100 dark:bg-yellow-900/20 border-yellow-500">
          {exercise.unknownWord}
        </Badge>
      </div>

      {/* Passage */}
      <Card className="border-2 border-dashed border-muted-foreground/30">
        <CardContent className="p-6">
          <div className="text-base leading-relaxed">
            {highlightUnknownWord(exercise.passage)}
          </div>
        </CardContent>
      </Card>

      {/* Context Hints */}
      {exercise.contextHints && exercise.contextHints.length > 0 && (
        <div className="space-y-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHints(!showHints)}
            className="text-blue-600 dark:text-blue-400 p-0 h-auto"
            disabled={disabled}
          >
            <Lightbulb className="h-4 w-4 mr-1" />
            {showHints ? 'Hide' : 'Show'} Context Clues
          </Button>
          
          <AnimatePresence>
            {showHints && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <Card className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
                  <CardContent className="p-3">
                    <Label className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2 block">
                      Look for these clues in the passage:
                    </Label>
                    <ul className="space-y-1">
                      {exercise.contextHints.map((hint, index) => (
                        <li key={index} className="text-sm text-blue-700 dark:text-blue-300">
                          • {hint}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Answer Options */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">
          What does "{exercise.unknownWord}" mean in this context?
        </Label>
        <div className="grid gap-3">
          {exercise.options.map((option, index) => (
            <motion.div 
              key={option} 
              initial={{ opacity: 0, x: -10 }} 
              animate={{ opacity: 1, x: 0 }} 
              transition={{ delay: index * 0.1 }}
            >
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left h-auto p-4 text-base",
                  selectedAnswer === option && !submitted && "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20",
                  submitted && option === exercise.correctAnswer && "border-green-500 bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-300",
                  submitted && selectedAnswer === option && option !== exercise.correctAnswer && "border-red-500 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300",
                  submitted && selectedAnswer !== option && option !== exercise.correctAnswer && "opacity-60"
                )}
                onClick={() => handleAnswerSelect(option)}
                disabled={submitted || disabled}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-medium">{option}</span>
                  <div className="flex items-center gap-2">
                    {submitted && option === exercise.correctAnswer && (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    )}
                    {submitted && selectedAnswer === option && option !== exercise.correctAnswer && (
                      <X className="h-4 w-4 text-red-600" />
                    )}
                  </div>
                </div>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Submit Button */}
      <Button
        onClick={handleSubmit}
        disabled={!selectedAnswer || submitted || disabled}
        className="w-full"
      >
        Submit Answer
      </Button>

      {/* Result Display */}
      <AnimatePresence>
        {submitted && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "p-4 rounded-lg border",
              isCorrect 
                ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              {isCorrect ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <X className="h-5 w-5 text-red-600" />
              )}
              <span className={cn(
                "font-medium",
                isCorrect ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"
              )}>
                {isCorrect ? "Excellent detective work!" : "Keep practicing!"}
              </span>
            </div>
            
            {!isCorrect && (
              <div className="space-y-2">
                <p className="text-sm text-red-600 dark:text-red-400">
                  <strong>Correct meaning:</strong> {exercise.correctAnswer}
                </p>
                <p className="text-sm text-red-600 dark:text-red-400">
                  <strong>Your answer:</strong> {selectedAnswer}
                </p>
              </div>
            )}
            
            {isCorrect && (
              <p className="text-sm text-green-600 dark:text-green-400 mt-2">
                You successfully used context clues to determine the word's meaning!
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
