'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, X, RotateCcw, Lightbulb } from "lucide-react";
import { SentenceScrambleExercise } from "@/lib/types";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  UniqueIdentifier,
  DragStartEvent,
  DragOverEvent,
  rectIntersection,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface WordItem {
  id: string;
  word: string;
}

interface SentenceScrambleExerciseProps {
  exercise: SentenceScrambleExercise;
  onComplete: (correct: boolean) => void;
  disabled?: boolean;
}

function SortableWordChip({ id, word, isDragging }: { id: string; word: string; isDragging?: boolean }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: sortableIsDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: sortableIsDragging ? 0.3 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
      className="touch-none select-none"
    >
      <Button
        variant="outline"
        size="sm"
        className={cn(
          "cursor-grab active:cursor-grabbing",
          "h-8 sm:h-10 px-3 sm:px-4 text-sm sm:text-base font-medium",
          "bg-background hover:bg-accent border-2",
          "transition-all duration-200",
          sortableIsDragging && "shadow-lg ring-2 ring-primary/50 bg-primary/10"
        )}
        tabIndex={-1}
      >
        {word}
      </Button>
    </div>
  );
}

function WordChip({ word }: { word: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="h-8 sm:h-10 px-3 sm:px-4 text-sm sm:text-base font-medium bg-background border-2 shadow-md"
      tabIndex={-1}
    >
      {word}
    </Button>
  );
}

export function SentenceScrambleExerciseComponent({ 
  exercise, 
  onComplete, 
  disabled = false 
}: SentenceScrambleExerciseProps) {
  const [wordItems, setWordItems] = useState<WordItem[]>([]);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  // Initialize scrambled words
  useEffect(() => {
    const shuffled = [...exercise.scrambledWords]
      .sort(() => Math.random() - 0.5)
      .map((word, index) => ({
        id: `word-${index}`,
        word
      }));
    setWordItems(shuffled);
  }, [exercise.scrambledWords]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Track mouse position for custom drag overlay
  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setMousePosition({ x: event.clientX, y: event.clientY });
    };

    if (activeId) {
      document.addEventListener('mousemove', handleMouseMove);
      return () => document.removeEventListener('mousemove', handleMouseMove);
    }
  }, [activeId]);

  const normalizeText = (text: string) => {
    return text.trim().toLowerCase().replace(/[.,!?;:]/g, '');
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id);
    // Initialize mouse position from the drag start event
    if (event.activatorEvent instanceof MouseEvent) {
      setMousePosition({ 
        x: event.activatorEvent.clientX, 
        y: event.activatorEvent.clientY 
      });
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    // Optional: Add visual feedback during drag over
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (over && active.id !== over.id) {
      setWordItems((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleSubmit = useCallback(() => {
    if (submitted || disabled) return;
    
    const userSentence = wordItems.map(item => item.word).join(' ');
    const correct = normalizeText(userSentence) === normalizeText(exercise.correctSentence);
    
    setIsCorrect(correct);
    setSubmitted(true);
    onComplete(correct);
  }, [wordItems, exercise.correctSentence, submitted, disabled, onComplete]);

  const handleReset = () => {
    if (submitted || disabled) return;
    
    const reshuffled = [...wordItems]
      .sort(() => Math.random() - 0.5)
      .map((item, index) => ({
        ...item,
        id: `word-${index}-${Date.now()}`
      }));
    setWordItems(reshuffled);
  };

  const activeWord = activeId ? wordItems.find(item => item.id === activeId)?.word : null;

  return (
    <div className="space-y-6">
      <DndContext
        sensors={sensors}
        collisionDetection={rectIntersection}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        {/* Instructions */}
        <Card className="border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/20">
          <CardContent className="p-3 sm:p-4">
            <Label className="text-xs sm:text-sm font-medium text-purple-700 dark:text-purple-300 mb-1 sm:mb-2 block">
              Instructions:
            </Label>
            <p className="text-purple-800 dark:text-purple-200 text-sm sm:text-base">
              Drag and drop the words to form the correct sentence.
            </p>
          </CardContent>
        </Card>

        {/* Hint Section */}
        {exercise.hint && (
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowHint(!showHint)}
              className="text-blue-600 dark:text-blue-400 p-0 h-auto"
              disabled={disabled}
            >
              <Lightbulb className="h-4 w-4 mr-1" />
              {showHint ? 'Hide' : 'Show'} Hint
            </Button>
            
            <AnimatePresence>
              {showHint && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <Card className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
                    <CardContent className="p-3">
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        💡 {exercise.hint}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Sentence Construction Area */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">
            Arrange the words to form the correct sentence:
          </Label>
          
          <Card className="min-h-[80px] sm:min-h-[100px] border-dashed border-2 border-muted-foreground/30 relative">
            <CardContent className="p-4 sm:p-6">
              <SortableContext items={wordItems.map(item => item.id)} strategy={horizontalListSortingStrategy}>
                <div className="flex flex-wrap gap-2 sm:gap-3 min-h-[50px] sm:min-h-[60px] items-center justify-center">
                  {wordItems.length > 0 ? (
                    wordItems.map((item) => (
                      <SortableWordChip
                        key={item.id}
                        id={item.id}
                        word={item.word}
                      />
                    ))
                  ) : (
                    <span className="text-muted-foreground text-sm">
                      Drag words here to build your sentence
                    </span>
                  )}
                </div>
              </SortableContext>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 sm:gap-3">
          <Button
            onClick={handleSubmit}
            disabled={wordItems.length === 0 || submitted || disabled}
            className="flex-1 text-sm sm:text-base"
            size="sm"
          >
            Check Sentence
          </Button>
          
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={submitted || disabled}
            className="px-3 sm:px-4"
            size="sm"
          >
            <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Button>
        </div>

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
                  {isCorrect ? "Perfect!" : "Not quite right"}
                </span>
              </div>
              
              <div className="space-y-2">
                <p className="text-sm">
                  <strong>Your sentence:</strong> {wordItems.map(item => item.word).join(' ')}
                </p>
                {!isCorrect && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    <strong>Correct sentence:</strong> {exercise.correctSentence}
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Custom Drag Overlay that follows mouse */}
        {activeId && activeWord && typeof document !== 'undefined' && createPortal(
          <div
            style={{
              position: 'fixed',
              left: mousePosition.x - 50, // Offset to center the word under cursor
              top: mousePosition.y - 20,
              zIndex: 10000,
              pointerEvents: 'none',
              transform: 'rotate(3deg)',
            }}
          >
            <Button
              variant="outline"
              size="sm"
              className="h-8 sm:h-10 px-3 sm:px-4 text-sm sm:text-base font-medium bg-background border-2 shadow-2xl ring-2 ring-primary/50 scale-105 cursor-grabbing"
              tabIndex={-1}
            >
              {activeWord}
            </Button>
          </div>,
          document.body
        )}
      </DndContext>
    </div>
  );
}
