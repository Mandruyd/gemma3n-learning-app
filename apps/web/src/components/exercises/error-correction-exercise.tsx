'use client';

import React, { useState, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, CheckCircle, Lightbulb } from "lucide-react";
import { ErrorCorrectionExercise } from "@/lib/types";

interface ErrorCorrectionExerciseProps {
  exercise: ErrorCorrectionExercise;
  onComplete: (correct: boolean) => void;
  disabled?: boolean;
}

export function ErrorCorrectionExerciseComponent({ 
  exercise, 
  onComplete, 
  disabled = false 
}: ErrorCorrectionExerciseProps) {
  const [userCorrection, setUserCorrection] = useState('');
  const [showHints, setShowHints] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const normalizeText = (text: string) => {
    return text.trim().toLowerCase().replace(/[.,!?;:]/g, '');
  };

  const handleSubmit = useCallback(() => {
    if (submitted || disabled) return;
    
    const correct = normalizeText(userCorrection) === normalizeText(exercise.correctSentence);
    setIsCorrect(correct);
    setSubmitted(true);
    onComplete(correct);
  }, [userCorrection, exercise.correctSentence, submitted, disabled, onComplete]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && userCorrection.trim() && !submitted) {
      handleSubmit();
    }
  };

  return (
    <div className="space-y-6">
      {/* Error Type Badge */}
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 text-orange-500" />
        <span className="text-sm font-medium text-orange-600 dark:text-orange-400">
          {exercise.errorType} Error
        </span>
      </div>

      {/* Incorrect Sentence */}
      <Card className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20">
        <CardContent className="p-4">
          <Label className="text-sm font-medium text-red-700 dark:text-red-300 mb-2 block">
            Incorrect Sentence:
          </Label>
          <p className="text-red-800 dark:text-red-200 font-medium">
            {exercise.incorrectSentence}
          </p>
        </CardContent>
      </Card>

      {/* Correction Input */}
      <div className="space-y-2">
        <Label htmlFor="correction-input" className="text-sm font-medium">
          Write the corrected sentence:
        </Label>
        <Input
          id="correction-input"
          value={userCorrection}
          onChange={(e) => setUserCorrection(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type the corrected sentence here..."
          disabled={submitted || disabled}
          className={cn(
            "text-base",
            submitted && isCorrect && "border-green-500 bg-green-50 dark:bg-green-950/20",
            submitted && !isCorrect && "border-red-500 bg-red-50 dark:bg-red-950/20"
          )}
        />
      </div>

      {/* Hints Section */}
      {exercise.hints && exercise.hints.length > 0 && (
        <div className="space-y-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHints(!showHints)}
            className="text-blue-600 dark:text-blue-400 p-0 h-auto"
            disabled={disabled}
          >
            <Lightbulb className="h-4 w-4 mr-1" />
            {showHints ? 'Hide' : 'Show'} Hints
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
                    <ul className="space-y-1">
                      {exercise.hints.map((hint, index) => (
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

      {/* Submit Button */}
      <Button
        onClick={handleSubmit}
        disabled={!userCorrection.trim() || submitted || disabled}
        className="w-full"
      >
        Check Correction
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
                <AlertCircle className="h-5 w-5 text-red-600" />
              )}
              <span className={cn(
                "font-medium",
                isCorrect ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"
              )}>
                {isCorrect ? "Correct!" : "Not quite right"}
              </span>
            </div>
            
            {!isCorrect && (
              <div className="space-y-2">
                <p className="text-sm text-red-600 dark:text-red-400">
                  <strong>Correct answer:</strong> {exercise.correctSentence}
                </p>
                <p className="text-sm text-red-600 dark:text-red-400">
                  <strong>Your answer:</strong> {userCorrection}
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
