'use client';

import React, { useState, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, CheckCircle, X } from "lucide-react";
import { VerbConjugationExercise } from "@/lib/types";

interface VerbConjugationExerciseProps {
  exercise: VerbConjugationExercise;
  onComplete: (correct: boolean) => void;
  disabled?: boolean;
}

export function VerbConjugationExerciseComponent({ 
  exercise, 
  onComplete, 
  disabled = false 
}: VerbConjugationExerciseProps) {
  const [userAnswer, setUserAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const normalizeText = (text: string) => {
    return text.trim().toLowerCase();
  };

  const handleSubmit = useCallback(() => {
    if (submitted || disabled) return;
    
    const answer = exercise.options ? selectedOption : userAnswer;
    if (!answer) return;
    
    const correct = normalizeText(answer) === normalizeText(exercise.correctAnswer);
    setIsCorrect(correct);
    setSubmitted(true);
    onComplete(correct);
  }, [userAnswer, selectedOption, exercise.correctAnswer, exercise.options, submitted, disabled, onComplete]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && userAnswer.trim() && !exercise.options && !submitted) {
      handleSubmit();
    }
  };

  const handleOptionSelect = (option: string) => {
    if (submitted || disabled) return;
    setSelectedOption(option);
  };

  return (
    <div className="space-y-6">
      {/* Verb Info Card */}
      <Card className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
              Verb Conjugation
            </span>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-sm">
            <div>
              <Label className="text-blue-600 dark:text-blue-400 font-medium text-xs sm:text-sm">Verb:</Label>
              <p className="text-blue-800 dark:text-blue-200 font-semibold text-base sm:text-lg">
                {exercise.verb}
              </p>
            </div>
            <div>
              <Label className="text-blue-600 dark:text-blue-400 font-medium text-xs sm:text-sm">Tense:</Label>
              <p className="text-blue-800 dark:text-blue-200 capitalize text-sm sm:text-base">
                {exercise.tense}
              </p>
            </div>
            <div>
              <Label className="text-blue-600 dark:text-blue-400 font-medium text-xs sm:text-sm">Person:</Label>
              <p className="text-blue-800 dark:text-blue-200 capitalize text-sm sm:text-base">
                {exercise.person}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Input or Multiple Choice */}
      {exercise.options ? (
        // Multiple Choice Mode
        <div className="space-y-3">
          <Label className="text-sm font-medium">
            Choose the correct conjugation:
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
                    "w-full justify-start text-left h-auto p-3 sm:p-4 text-sm sm:text-base",
                    selectedOption === option && !submitted && "border-blue-500 bg-blue-50 dark:bg-blue-950/20",
                    submitted && option === exercise.correctAnswer && "border-green-500 bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-300",
                    submitted && selectedOption === option && option !== exercise.correctAnswer && "border-red-500 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300",
                    submitted && selectedOption !== option && option !== exercise.correctAnswer && "opacity-60"
                  )}
                  onClick={() => handleOptionSelect(option)}
                  disabled={submitted || disabled}
                >
                  <span className="font-medium">{option}</span>
                  {submitted && option === exercise.correctAnswer && (
                    <CheckCircle className="h-4 w-4 ml-auto text-green-600" />
                  )}
                  {submitted && selectedOption === option && option !== exercise.correctAnswer && (
                    <X className="h-4 w-4 ml-auto text-red-600" />
                  )}
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        // Text Input Mode
        <div className="space-y-2">
          <Label htmlFor="conjugation-input" className="text-sm font-medium">
            Type the correct conjugation:
          </Label>
          <Input
            id="conjugation-input"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter the conjugated verb..."
            disabled={submitted || disabled}
            className={cn(
              "text-sm sm:text-base font-medium",
              submitted && isCorrect && "border-green-500 bg-green-50 dark:bg-green-950/20",
              submitted && !isCorrect && "border-red-500 bg-red-50 dark:bg-red-950/20"
            )}
          />
        </div>
      )}

      {/* Submit Button */}
      <Button
        onClick={handleSubmit}
        disabled={
          disabled || 
          submitted || 
          (exercise.options ? !selectedOption : !userAnswer.trim())
        }
        className="w-full"
      >
        Check Conjugation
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
                {isCorrect ? "Excellent!" : "Not quite right"}
              </span>
            </div>
            
            {!isCorrect && (
              <div className="space-y-2">
                <p className="text-sm text-red-600 dark:text-red-400">
                  <strong>Correct conjugation:</strong> {exercise.correctAnswer}
                </p>
                <p className="text-sm text-red-600 dark:text-red-400">
                  <strong>Your answer:</strong> {exercise.options ? selectedOption : userAnswer}
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
