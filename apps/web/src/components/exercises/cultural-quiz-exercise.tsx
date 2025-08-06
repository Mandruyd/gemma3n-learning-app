'use client';

import React, { useState, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, X, Globe, Info } from "lucide-react";
import { CulturalQuizExercise } from "@/lib/types";

interface CulturalQuizExerciseProps {
  exercise: CulturalQuizExercise;
  onComplete: (correct: boolean) => void;
  disabled?: boolean;
}

export function CulturalQuizExerciseComponent({ 
  exercise, 
  onComplete, 
  disabled = false 
}: CulturalQuizExerciseProps) {
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);

  const handleAnswerSelect = useCallback((answer: string) => {
    if (submitted || disabled) return;
    setSelectedAnswer(answer);
  }, [submitted, disabled]);

  const handleSubmit = useCallback(() => {
    if (!selectedAnswer || submitted || disabled) return;
    
    const correct = selectedAnswer === exercise.correctAnswer;
    setIsCorrect(correct);
    setSubmitted(true);
    setShowExplanation(true);
    onComplete(correct);
  }, [selectedAnswer, exercise.correctAnswer, submitted, disabled, onComplete]);

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      food: '🍝',
      customs: '🎭',
      history: '🏛️',
      geography: '🗺️',
      art: '🎨',
      music: '🎵',
      festivals: '🎉',
      language: '💬',
      traditions: '🕯️',
      sports: '⚽',
      architecture: '🏗️',
      literature: '📚'
    };
    return icons[category.toLowerCase()] || '🌍';
  };

  return (
    <div className="space-y-6">
      {/* Category Header */}
      <Card className="border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="text-2xl">
              {getCategoryIcon(exercise.category)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                  Cultural Knowledge
                </span>
              </div>
              <p className="text-indigo-800 dark:text-indigo-200 font-semibold capitalize">
                {exercise.category}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Optional Image */}
      {exercise.imageUrl && (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <img 
              src={exercise.imageUrl} 
              alt="Cultural context"
              className="w-full h-48 object-cover"
            />
          </CardContent>
        </Card>
      )}

      {/* Question */}
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-4">
          {exercise.question}
        </h3>
      </div>

      {/* Answer Options */}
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
                selectedAnswer === option && !submitted && "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20",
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

      {/* Submit Button */}
      <Button
        onClick={handleSubmit}
        disabled={!selectedAnswer || submitted || disabled}
        className="w-full"
      >
        Submit Answer
      </Button>

      {/* Result and Explanation */}
      <AnimatePresence>
        {submitted && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Result Header */}
            <div className={cn(
              "p-4 rounded-lg border",
              isCorrect 
                ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
            )}>
              <div className="flex items-center gap-2">
                {isCorrect ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <X className="h-5 w-5 text-red-600" />
                )}
                <span className={cn(
                  "font-medium",
                  isCorrect ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"
                )}>
                  {isCorrect ? "Correct!" : "Not quite right"}
                </span>
              </div>
              
              {!isCorrect && (
                <p className="text-sm mt-2 text-red-600 dark:text-red-400">
                  <strong>Correct answer:</strong> {exercise.correctAnswer}
                </p>
              )}
            </div>

            {/* Cultural Explanation */}
            {showExplanation && exercise.explanation && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="overflow-hidden"
              >
                <Card className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <Label className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2 block">
                          Cultural Context:
                        </Label>
                        <p className="text-blue-800 dark:text-blue-200 text-sm leading-relaxed">
                          {exercise.explanation}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
