"use client"

import { Check, X, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { Exercise, MultipleChoiceExercise, TranslationExercise, SentenceTranslationExercise, FillInBlanksExercise } from "@/lib/types"

interface LessonFooterProps {
  selectedAnswer: string | null
  isCorrect: boolean | null
  lives: number
  exercise: Exercise | undefined
  showExplanation: boolean
  explanation: string
  isLoadingExplanation: boolean
  onContinue: () => void
  onGetExplanation: () => void
  renderHighlightedExplanation: (text: string) => React.ReactNode
}

export function LessonFooter({
  selectedAnswer,
  isCorrect,
  lives,
  exercise,
  showExplanation,
  explanation,
  isLoadingExplanation,
  onContinue,
  onGetExplanation,
  renderHighlightedExplanation
}: LessonFooterProps) {
  if (selectedAnswer === null) return null;

  return (
    <AnimatePresence>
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
              <div className="flex items-center justify-between">
                <div className={cn(
                  "font-bold flex items-center", 
                  isCorrect ? "text-green-600 dark:text-green-400" : "text-destructive"
                )}>
                  <motion.div 
                    initial={{ scale: 0 }} 
                    animate={{ scale: 1 }} 
                    transition={{ type: "spring", stiffness: 300, damping: 10 }}
                  >
                    {isCorrect ? <Check className="h-5 w-5 mr-2" /> : <X className="h-5 w-5 mr-2" />}
                  </motion.div>
                  {isCorrect ? "Correct!" : "Incorrect"}
                  {/* Show correct answer for incorrect responses */}
                  {isCorrect === false && exercise && (exercise.type === 'multipleChoice' || exercise.type === 'translation' || exercise.type === 'sentenceTranslation' || exercise.type === 'fillInBlanks') && (
                    <span className="ml-4 text-sm font-normal text-muted-foreground">
                      Correct answer: {
                        exercise.type === 'multipleChoice' || exercise.type === 'translation' ? (exercise as MultipleChoiceExercise | TranslationExercise).correctAnswer :
                        exercise.type === 'sentenceTranslation' ? (exercise as SentenceTranslationExercise).correctAnswer :
                        exercise.type === 'fillInBlanks' ? (exercise as FillInBlanksExercise).correctBlanks.join(' ') :
                        ''
                      }
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {/* AI Explain Button */}
                  {exercise && (exercise.type === 'multipleChoice' || exercise.type === 'translation' || exercise.type === 'sentenceTranslation' || exercise.type === 'fillInBlanks' || exercise.type === 'matching') && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={onGetExplanation}
                      disabled={isLoadingExplanation}
                      className="gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {isLoadingExplanation ? 'Loading...' : 'Explain'}
                    </Button>
                  )}
                  <Button onClick={onContinue} disabled={lives <= 0}>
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
    </AnimatePresence>
  )
}
