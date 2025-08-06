'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, X, Clock, Zap, Plus } from "lucide-react";
import { TimedWordAssociationExercise } from "@/lib/types";
import { formatTime } from '@repo/utils';

interface TimedWordAssociationExerciseProps {
  exercise: TimedWordAssociationExercise;
  onComplete: (correct: boolean) => void;
  disabled?: boolean;
}

export function TimedWordAssociationExerciseComponent({ 
  exercise, 
  onComplete, 
  disabled = false 
}: TimedWordAssociationExerciseProps) {
  const [timeLeft, setTimeLeft] = useState(exercise.timeLimit);
  const [isActive, setIsActive] = useState(false);
  const [currentInput, setCurrentInput] = useState('');
  const [userAssociations, setUserAssociations] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const normalizeText = (text: string) => {
    return text.trim().toLowerCase();
  };

  const startTimer = useCallback(() => {
    if (isActive || submitted || disabled) return;
    
    setIsActive(true);
    inputRef.current?.focus();
    
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsActive(false);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [isActive, submitted, disabled]);

  const handleTimeUp = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    const validAssociations = userAssociations.filter(association => 
      exercise.expectedAssociations.some(expected => 
        normalizeText(association) === normalizeText(expected)
      )
    );
    
    const finalScore = validAssociations.length;
    const passed = finalScore >= exercise.minAssociations;
    
    setScore(finalScore);
    setIsCorrect(passed);
    setSubmitted(true);
    onComplete(passed);
  }, [userAssociations, exercise.expectedAssociations, exercise.minAssociations, onComplete]);

  const addAssociation = useCallback(() => {
    if (!currentInput.trim() || !isActive || submitted) return;
    
    const newAssociation = currentInput.trim();
    if (!userAssociations.includes(newAssociation)) {
      setUserAssociations(prev => [...prev, newAssociation]);
    }
    setCurrentInput('');
    inputRef.current?.focus();
  }, [currentInput, isActive, submitted, userAssociations]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && currentInput.trim() && isActive && !submitted) {
      e.preventDefault();
      addAssociation();
    }
  };

  const removeAssociation = (index: number) => {
    if (!isActive || submitted) return;
    setUserAssociations(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const getValidAssociations = () => {
    return userAssociations.filter(association => 
      exercise.expectedAssociations.some(expected => 
        normalizeText(association) === normalizeText(expected)
      )
    );
  };

  const getInvalidAssociations = () => {
    return userAssociations.filter(association => 
      !exercise.expectedAssociations.some(expected => 
        normalizeText(association) === normalizeText(expected)
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Exercise Info */}
      <Card className="border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-4 w-4 text-yellow-600" />
            <span className="text-sm font-medium text-yellow-700 dark:text-yellow-300">
              Timed Word Association
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <Label className="text-yellow-600 dark:text-yellow-400 font-medium">Trigger Word:</Label>
              <p className="text-yellow-800 dark:text-yellow-200 font-semibold text-xl">
                {exercise.triggerWord}
              </p>
            </div>
            <div>
              <Label className="text-yellow-600 dark:text-yellow-400 font-medium">Goal:</Label>
              <p className="text-yellow-800 dark:text-yellow-200">
                Find {exercise.minAssociations} related words in {exercise.timeLimit} seconds
              </p>
            </div>
          </div>
          
          {exercise.category && (
            <div className="mt-3">
              <Label className="text-yellow-600 dark:text-yellow-400 font-medium">Category Hint:</Label>
              <p className="text-yellow-800 dark:text-yellow-200 capitalize">
                {exercise.category}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Timer and Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className={cn(
            "h-5 w-5",
            isActive ? "text-red-500" : "text-muted-foreground"
          )} />
          <span className={cn(
            "text-lg font-mono font-bold",
            isActive && timeLeft <= 10 ? "text-red-500" : "text-foreground"
          )}>
            {formatTime(timeLeft)}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge variant={userAssociations.length >= exercise.minAssociations ? "default" : "secondary"}>
            {userAssociations.length} / {exercise.minAssociations}
          </Badge>
        </div>
      </div>

      {/* Input Area */}
      {!submitted && (
        <div className="space-y-3">
          {!isActive ? (
            <Button
              onClick={startTimer}
              disabled={disabled}
              className="w-full"
              size="lg"
            >
              <Zap className="h-4 w-4 mr-2" />
              Start Timer
            </Button>
          ) : (
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a related word and press Enter..."
                disabled={!isActive || disabled}
                className="text-base"
              />
              <Button
                onClick={addAssociation}
                disabled={!currentInput.trim() || !isActive || disabled}
                size="icon"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* User Associations */}
      {userAssociations.length > 0 && (
        <div className="space-y-3">
          <Label className="text-sm font-medium">Your associations:</Label>
          <div className="flex flex-wrap gap-2">
            <AnimatePresence>
              {userAssociations.map((association, index) => (
                <motion.div
                  key={`${association}-${index}`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  layout
                >
                  <Badge
                    variant="outline"
                    className={cn(
                      "cursor-pointer hover:bg-destructive/10",
                      submitted && getValidAssociations().includes(association) && "bg-green-100 dark:bg-green-950/20 border-green-500",
                      submitted && getInvalidAssociations().includes(association) && "bg-red-100 dark:bg-red-950/20 border-red-500"
                    )}
                    onClick={() => removeAssociation(index)}
                  >
                    {association}
                    {!submitted && <X className="h-3 w-3 ml-1" />}
                    {submitted && getValidAssociations().includes(association) && <CheckCircle className="h-3 w-3 ml-1 text-green-600" />}
                    {submitted && getInvalidAssociations().includes(association) && <X className="h-3 w-3 ml-1 text-red-600" />}
                  </Badge>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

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
            <div className="flex items-center gap-2 mb-3">
              {isCorrect ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <X className="h-5 w-5 text-red-600" />
              )}
              <span className={cn(
                "font-medium",
                isCorrect ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"
              )}>
                {isCorrect ? "Great job!" : "Keep practicing!"}
              </span>
            </div>
            
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <strong>Valid associations:</strong> {getValidAssociations().length}
                </div>
                <div>
                  <strong>Goal:</strong> {exercise.minAssociations}
                </div>
              </div>
              
              {getValidAssociations().length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-green-600 dark:text-green-400">
                    ✓ Correct associations:
                  </Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {getValidAssociations().map((association, index) => (
                      <Badge key={index} variant="outline" className="bg-green-100 dark:bg-green-950/20 border-green-500">
                        {association}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {getInvalidAssociations().length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-red-600 dark:text-red-400">
                    ✗ Not recognized:
                  </Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {getInvalidAssociations().map((association, index) => (
                      <Badge key={index} variant="outline" className="bg-red-100 dark:bg-red-950/20 border-red-500">
                        {association}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
