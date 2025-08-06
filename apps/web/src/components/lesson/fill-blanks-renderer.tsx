'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { FillInBlanksExercise } from "@/lib/types";

interface FillBlanksRendererProps {
  exercise: FillInBlanksExercise;
  filledBlanks: Array<string | null>;
  fillBlanksOptions: string[];
  nextBlankIndex: number | null;
  selectedAnswer: string | null;
  handleFillBlankOptionClick: (option: string, optionIndex: number) => void;
  handleRemoveFromBlank: (blankIndex: number) => void;
  handleFillBlanksSubmit: (exercise: FillInBlanksExercise) => void;
  lives: number;
  fillBlanksTypingBuffer: string;
  lang: string; // Language parameter for potential future use
}

export const FillBlanksRenderer = React.memo((props: FillBlanksRendererProps) => {
  const {
    exercise,
    filledBlanks,
    fillBlanksOptions,
    nextBlankIndex,
    selectedAnswer,
    handleFillBlankOptionClick,
    handleRemoveFromBlank,
    handleFillBlanksSubmit,
    lives,
    fillBlanksTypingBuffer,
    lang
  } = props;

  // All languages should use a single 'template' field
  // TODO: Migrate data to use 'template' instead of language-specific fields
  const template = (exercise as any).template || 
                   (exercise as any).italianTemplate || 
                   (exercise as any).spanishTemplate;

  if (!template || !exercise.correctBlanks || !exercise.bankOptions) {
    console.error("FillInBlanks Render Error: Missing essential data", exercise);
    return <p>Error: Fill-in-blanks data missing.</p>;
  }

  // Helper to render sentence with blanks
  const renderSentenceWithBlanks = (template: string, blanks: Array<string | null>) => {
    const parts = template.split("__BLANK__");
    const elements: React.ReactNode[] = [];
    let blankCounter = 0;

    parts.forEach((part, index) => {
      elements.push(<span key={`part-${index}`}>{part}</span>);
      if (index < parts.length - 1) {
        const currentBlankIndex = blankCounter++;
        const filledWord = blanks[currentBlankIndex];
        
        elements.push(
          <Button
            key={`blank-${currentBlankIndex}`}
            variant="outline"
            className={cn(
              "inline-block h-auto min-h-[32px] sm:min-h-[36px] min-w-[60px] sm:min-w-[80px] p-1 mx-1 align-baseline text-sm sm:text-base font-semibold",
              "transition-all duration-200 border-2 bg-card/50",
              filledWord ? "border-accent-teal text-foreground hover:scale-105 hover:shadow-accent-teal/20 hover:shadow-md" : "border-dashed border-accent-teal/30 text-muted-foreground",
              nextBlankIndex === currentBlankIndex && !filledWord && "animate-pulse border-accent-teal shadow-accent-teal/20 shadow-sm",
              selectedAnswer && filledWord === exercise.correctBlanks[currentBlankIndex] && "border-accent-green text-accent-green bg-accent-green/10 shadow-accent-green/20 shadow-md",
              selectedAnswer && filledWord !== exercise.correctBlanks[currentBlankIndex] && "border-destructive text-destructive bg-destructive/10 animate-shake",
              !selectedAnswer && filledWord && "hover:border-destructive/50 cursor-pointer"
            )}
            onClick={() => handleRemoveFromBlank(currentBlankIndex)}
            disabled={selectedAnswer !== null}
          >
            {filledWord || "____"}
          </Button>
        );
      }
    });
    
    return elements;
  };

  return (
    <div className="flex flex-col items-center gap-4 sm:gap-6">
      <p className="text-muted-foreground text-center text-sm sm:text-base px-2">
        {exercise.promptEnglish}
      </p>
      
      <div className="text-base sm:text-lg md:text-xl text-center leading-loose p-3 sm:p-4 border-2 rounded-lg bg-card/50 backdrop-blur w-full max-w-2xl shadow-sm">
        {renderSentenceWithBlanks(template, filledBlanks)}
      </div>
      
      <div className="mt-3 sm:mt-6 p-3 sm:p-4 border-t w-full max-w-2xl">
        <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-2 text-center">
          Word Bank (Type to select)
        </p>
        <div className="flex flex-wrap justify-center gap-2 sm:gap-3 min-h-[35px] sm:min-h-[40px]">
          <AnimatePresence>
            {fillBlanksOptions.map((option, index) => {
              const originalOptions = exercise.bankOptions || [];
              const originalIndex = originalOptions.findIndex(obo => obo === option);
              const stableKey = `${option}-${originalIndex}`;
              
              // Determine highlight for type-to-select
              const lowerOption = option.toLowerCase();
              const lowerBuffer = fillBlanksTypingBuffer.toLowerCase();
              const shouldHighlight = lowerBuffer.length > 0 && lowerOption.startsWith(lowerBuffer);
              const highlightLen = shouldHighlight ? lowerBuffer.length : 0;
              
              return (
                <motion.div 
                  key={stableKey} 
                  initial={{ opacity: 0, scale: 0.8 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0, scale: 0.8 }} 
                  transition={{ duration: 0.2 }} 
                  layout
                >
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className={cn(
                      "shadow-sm bg-card/50 text-xs sm:text-sm h-8 sm:h-9 text-foreground",
                      "transition-all duration-200 hover:scale-105 border-2",
                      "border-accent-teal/30 hover:border-accent-teal/50 hover:bg-accent-teal/5 hover:shadow-accent-teal/20 hover:shadow-md",
                      highlightLen > 0 && "border-accent-teal bg-accent-teal/10"
                    )}
                    onClick={() => handleFillBlankOptionClick(option, index)} 
                    disabled={selectedAnswer !== null || lives <= 0 || nextBlankIndex === null}
                  >
                    {highlightLen > 0 ? (
                      <>
                        <span className="text-cyan-600">{option.substring(0, highlightLen)}</span>
                        <span>{option.substring(highlightLen)}</span>
                      </>
                    ) : (
                      <span>{option}</span>
                    )}
                  </Button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {fillBlanksOptions.length === 0 && selectedAnswer === null && (
            <p className="text-muted-foreground text-xs sm:text-sm">No options left.</p>
          )}
        </div>
      </div>
      
      {/* Check Answer Button */}
      <Button
        onClick={() => handleFillBlanksSubmit(exercise)}
        disabled={selectedAnswer !== null || lives <= 0 || !filledBlanks.every(b => b !== null)}
        className="mt-3 sm:mt-4"
        size="sm"
      >
        Check Answer
      </Button>
    </div>
  );
});

FillBlanksRenderer.displayName = 'FillBlanksRenderer';
