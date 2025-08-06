"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { ArrowLeft, Heart, VolumeIcon as VolumeUp, Check, X, Clock, Lightbulb, LightbulbOff, Forward, Gem, PlusCircle, Sparkles } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { useRouter, useSearchParams, useParams } from "next/navigation"
import { Lesson, Exercise, MultipleChoiceExercise, TranslationExercise, MatchingExercise, MatchingPair, SentenceTranslationExercise, FillInBlanksExercise, ErrorCorrectionExercise, VerbConjugationExercise, SentenceScrambleExercise, ContextCluesExercise, CulturalQuizExercise, TimedWordAssociationExercise } from "@/lib/types";
import { getNextLessonId } from "@/lib/lessons";
import { useLesson, usePrefetchLesson } from "@/lib/services/lesson-api";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import useSound from 'use-sound'
import { useUserProgressStore } from "@/store/user-progress";
import { v4 as uuidv4 } from 'uuid';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isLessonAccessible } from "./dev-mode-check";
import { renderAIExercise } from './ai-exercises-handler';
import { aiServiceClient } from '@/lib/ai-service-client';

// Import new exercise components
import { ErrorCorrectionExerciseComponent } from '@/components/exercises/error-correction-exercise';
import { VerbConjugationExerciseComponent } from '@/components/exercises/verb-conjugation-exercise';
import { SentenceScrambleExerciseComponent } from '@/components/exercises/sentence-scramble-exercise';
import { ContextCluesExerciseComponent } from '@/components/exercises/context-clues-exercise';
import { CulturalQuizExerciseComponent } from '@/components/exercises/cultural-quiz-exercise';
import { TimedWordAssociationExerciseComponent } from '@/components/exercises/timed-word-association-exercise';

// --- DND Kit Imports ---
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
    DragStartEvent,
    DragOverlay,
    UniqueIdentifier,
    useDroppable
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    rectSortingStrategy // Use rectangular strategy for grid-like layouts
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Helper to shuffle array
function shuffleArray<T>(array: T[]): T[] {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// --- Types --- H
// Removed old WordBankItem type

// New type for draggable items (can be in bank or sentence)
interface DraggableWord {
    id: UniqueIdentifier; // Use UniqueIdentifier from dnd-kit
    word: string;
}

const normalizeString = (str: string): string => {
    return str.trim().toLowerCase();
};

const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
};

// --- Buy Time Config --- (Could be moved)
const TIME_EXTENSION_SECONDS = 30;
const TIME_EXTENSION_COST = 5; // Gems
// ---------------------

export default function LessonPage() {
  const router = useRouter()
    const searchParams = useSearchParams()
    const params = useParams<{ id: string }>();
    const isReviewSession = searchParams.get('review') === 'true'
    
    // Get language from query params
    const lang = (searchParams.get('lang') as 'it' | 'es') || 'it';
    
    // Use TanStack Query to fetch lesson data
    const { data: lessonData, isLoading, error: queryError } = useLesson(params.id, lang);
    const prefetchLesson = usePrefetchLesson();

    // --- Zustand Store Access ---
    const addXP = useUserProgressStore((state) => state.addXP);
    const addGems = useUserProgressStore((state) => state.addGems);
    const updateDailyProgress = useUserProgressStore((state) => state.updateDailyProgress);
    const checkAndManageStreak = useUserProgressStore((state) => state.checkAndManageStreak);
    const completeLessonToday = useUserProgressStore((state) => state.completeLessonToday);
    const recordLastLessonResult = useUserProgressStore((state) => state.recordLastLessonResult);
    const isWordBankEnabled = useUserProgressStore((state) => state.isWordBankEnabled);
    const toggleWordBank = useUserProgressStore((state) => state.toggleWordBank);
    const availableSkips = useUserProgressStore((state) => state.availableSkips);
    const useSkip = useUserProgressStore((state) => state.useSkip);
    const gems = useUserProgressStore((state) => state.gems);
    const spendGems = useUserProgressStore((state) => state.spendGems);
    const { markLessonCompleted, unlockLesson } = useUserProgressStore();
    const { completedLessons_it, unlockedLessons_it, completedLessons_es, unlockedLessons_es, user, devMode } = useUserProgressStore();

    // --- Component State Definitions ---
    const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
    const [lives, setLives] = useState(3);
    const [timer, setTimer] = useState(0);
    const [lessonTimer, setLessonTimer] = useState<number | null>(null);
    const [isTimerActive, setIsTimerActive] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // MC/Translation Specific
    const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);

    // Matching Specific
    const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
    const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
    const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
    const [shuffledAnswers, setShuffledAnswers] = useState<MatchingPair[]>([]);

    // Sentence Translation Specific (DnD + Input)
    const [typedAnswer, setTypedAnswer] = useState<string>("");
    const [sentenceAnswerItems, setSentenceAnswerItems] = useState<DraggableWord[]>([]);
    const [availableBankItems, setAvailableBankItems] = useState<DraggableWord[]>([]);
    const [originalWordBank, setOriginalWordBank] = useState<DraggableWord[]>([]);
    const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
    const [typingBuffer, setTypingBuffer] = useState<string>(""); // State for type-to-select buffer

    // Fill in the Blanks Specific
    const [filledBlanks, setFilledBlanks] = useState<Array<string | null>>([]);
    const [fillBlanksOptions, setFillBlanksOptions] = useState<string[]>([]);
    const [nextBlankIndex, setNextBlankIndex] = useState<number | null>(null);
    const [fillBlanksTypingBuffer, setFillBlanksTypingBuffer] = useState<string>("");
    
    // AI Explanation State
    const [showExplanation, setShowExplanation] = useState(false);
    const [explanation, setExplanation] = useState<string>('');
    const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);

    // --- Sound Effects ---
    const [playCorrectSound] = useSound('/sounds/correct.mp3');
    const [playIncorrectSound] = useSound('/sounds/incorrect.mp3');
    const [playFailSound] = useSound('/sounds/fail.mp3');

    // --- Derived State (Current Exercise) ---
    const exercise = lessonData?.exercises[currentExerciseIndex] as Exercise | undefined;

    // --- Core Handlers --- H
    const handleIncorrectAnswer = useCallback(() => {
        if (lessonData && exercise) {
          const mistake = { lessonId: lessonData.id, exerciseId: exercise.id };
          try {
            const currentMistakes = JSON.parse(localStorage.getItem('mistakes') || '[]');
            if (!currentMistakes.some((m: any) => m.lessonId === mistake.lessonId && m.exerciseId === mistake.exerciseId)) {
              const newMistakes = [...currentMistakes, mistake];
              localStorage.setItem('mistakes', JSON.stringify(newMistakes));
              console.log('Mistake added:', mistake);
            }
          } catch (err) {
            console.error("Failed to save mistake:", err);
          }
        }
        setLives(prev => {
          const newLives = Math.max(0, prev - 1);
          if (prev > 0 && newLives <= 0) {
            playFailSound();
            console.log("Game Over - Lives");
            setError("Out of lives!");
            setIsTimerActive(false);
          }
          return newLives;
        });
    }, [lessonData, exercise, playFailSound, setError]);

    const handleAnswerSelect = useCallback((answer: string, currentExercise: MultipleChoiceExercise | TranslationExercise) => {
       if (selectedAnswer) return;
       setSelectedAnswer(answer);
       const correct = answer === currentExercise.correctAnswer;
       setIsCorrect(correct);
       if (lessonData?.challengeType === 'timed') {
           setIsTimerActive(false);
       }
    if (!correct) {
         playIncorrectSound();
         handleIncorrectAnswer();
       } else {
         playCorrectSound();
       }
    }, [selectedAnswer, handleIncorrectAnswer, playCorrectSound, playIncorrectSound, lessonData]);

    // Define handleContinue first as handleSkipExercise depends on it
    const handleContinue = useCallback(() => {
        if (!lessonData) return;

        // Check if it's the last exercise
        const isLastExercise = currentExerciseIndex >= lessonData.exercises.length - 1;

        if (!isLastExercise) {
            setCurrentExerciseIndex(currentExerciseIndex + 1);
            if (lessonData.challengeType === 'timed' && error === null) {
                setIsTimerActive(true);
            }
        } else {
            // Lesson complete!
            console.log("Lesson Complete!");

            // Get language from query for next lesson logic
            const lang = (searchParams.get('lang') as 'it' | 'es') || 'it';

            // Calculate XP based on whether it's a review session
            const baseXP = lessonData.xpReward || 10;
            const awardedXP = isReviewSession ? Math.max(1, Math.floor(baseXP / 2)) : baseXP; // Half XP for review (min 1)
            const awardedGems = isReviewSession ? 0 : lessonData.gemRewardOnCompletion || 0; // No gems for review

            console.log(`Awarding Base XP: ${awardedXP}, Gems: ${awardedGems} (Review: ${isReviewSession})`);

            // Record result BEFORE adding XP/Gems to capture the raw values
            recordLastLessonResult({ lessonId: lessonData.id, baseXpEarned: awardedXP, gemsEarned: awardedGems });

            // Add XP (boosts will be applied inside this action)
            addXP(awardedXP, 'lesson');

            // Add Gems if applicable
            if (awardedGems > 0) {
                addGems(awardedGems);
            }

            // Update daily goal progress (using base XP)
            updateDailyProgress(awardedXP);
            checkAndManageStreak(new Date());
            completeLessonToday();

            // Mark lesson as complete (only if not already completed or if it's a normal session)
            // If it's a review, it's already marked complete, so no need to update this.
            if (!isReviewSession) {
                markLessonCompleted(lessonData.id, lang);

                // Unlock next lesson only on first completion
                getNextLessonId(lessonData.id, lang).then(nextLessonId => {
                    if (nextLessonId) {
                        unlockLesson(nextLessonId, lang);
                    }
                }); // End of getNextLessonId.then()
            }

            // Redirect to completion summary page
            router.push("/lesson/completed");
        }
    }, [
        lessonData,
        currentExerciseIndex,
        router,
        addXP,
        addGems,
        updateDailyProgress,
        checkAndManageStreak,
        completeLessonToday,
        recordLastLessonResult,
        isReviewSession,
        error,
        searchParams,
        markLessonCompleted,
        unlockLesson
    ]);

    // --- Handle Skip Exercise ---
    const handleSkipExercise = useCallback(() => {
        if (selectedAnswer !== null) return; // Don't allow skipping after answering
        if (useSkip()) { // Try to use a skip token
            console.log("Exercise skipped using a token.");
            if (lessonData?.challengeType === 'timed') {
                setIsTimerActive(false);
            }
            handleContinue();
      } else {
            // Handle case where skip fails (e.g., show message - though button should be disabled)
            console.warn("Attempted to skip without available tokens.");
        }
    }, [useSkip, handleContinue, selectedAnswer, lessonData]);

    // --- Sentence Submit (Modified for DnD State) ---
    const handleSentenceSubmit = useCallback((currentExercise: SentenceTranslationExercise) => {
        if (selectedAnswer) return;
        if (lessonData?.challengeType === 'timed') setIsTimerActive(false);
        // Check answer based on whether word bank is enabled
        const submittedAnswer = isWordBankEnabled
            ? sentenceAnswerItems.map(item => item.word).join(' ')
            : typedAnswer;

        const isAnsCorrect = normalizeString(submittedAnswer) === normalizeString(currentExercise.correctAnswer);
        setIsCorrect(isAnsCorrect);
        setSelectedAnswer(submittedAnswer); // Store the submitted string
        if (!isAnsCorrect) {
            playIncorrectSound();
            handleIncorrectAnswer();
        } else {
            playCorrectSound();
        }
    }, [selectedAnswer, sentenceAnswerItems, typedAnswer, isWordBankEnabled, handleIncorrectAnswer, playCorrectSound, playIncorrectSound, lessonData]);

    // --- Matching Handlers --- H
    const handleMatchingSelect = useCallback((id: string, type: 'prompt' | 'answer', currentExercise: MatchingExercise) => {
        if (matchedPairIds.includes(id)) return;
        let newSelectedPromptId = selectedPromptId;
        let newSelectedAnswerId = selectedAnswerId;
        if (type === 'prompt') {
          if (selectedPromptId === id) {
            setSelectedPromptId(null);
            return;
          }
          newSelectedPromptId = id;
          setSelectedPromptId(id);
        } else {
          if (selectedAnswerId === id) {
            setSelectedAnswerId(null);
            return;
          }
          newSelectedAnswerId = id;
          setSelectedAnswerId(id);
        }
        if (newSelectedPromptId && newSelectedAnswerId) {
          const prompt = currentExercise.pairs.find((p: { prompt: MatchingPair; answer: MatchingPair }) => p.prompt.id === newSelectedPromptId)?.prompt;
          const answer = currentExercise.pairs.find((p: { prompt: MatchingPair; answer: MatchingPair }) => p.answer.id === newSelectedAnswerId)?.answer;
          if (prompt && answer && prompt.matchId === answer.id && answer.matchId === prompt.id) {
            playCorrectSound();
            setMatchedPairIds(prev => [...prev, newSelectedPromptId!, newSelectedAnswerId!]);
            setSelectedPromptId(null);
            setSelectedAnswerId(null);
            if (matchedPairIds.length + 2 === currentExercise.pairs.length * 2) {
              setIsCorrect(true);
              setSelectedAnswer("complete");
              if (lessonData?.challengeType === 'timed') setIsTimerActive(false);
            }
          } else {
            playIncorrectSound();
            setIsCorrect(false);
            handleIncorrectAnswer();
            if (lessonData?.challengeType === 'timed') setIsTimerActive(false);
            setTimeout(() => {
              setSelectedPromptId(null);
              setSelectedAnswerId(null);
              setIsCorrect(null);
            }, 800);
          }
        }
    }, [selectedAnswerId, selectedPromptId, matchedPairIds, playCorrectSound, playIncorrectSound, handleIncorrectAnswer, lessonData]);

    // --- New Handler for FillBlanks Submit (Moved Earlier) --- H
    const handleFillBlanksSubmit = useCallback((currentExercise: FillInBlanksExercise) => {
        if (selectedAnswer || !filledBlanks.every(b => b !== null)) return; // Don't submit if already answered or not all blanks are filled
        if (lessonData?.challengeType === 'timed') setIsTimerActive(false);

        const isAnswerCorrect = filledBlanks.join(' ') === currentExercise.correctBlanks.join(' ');
        setIsCorrect(isAnswerCorrect);
        setSelectedAnswer(filledBlanks.join(' ')); // Store the submitted string

        if (isAnswerCorrect) {
            playCorrectSound();
        } else {
            playIncorrectSound();
            handleIncorrectAnswer();
        }
    }, [selectedAnswer, filledBlanks, lessonData, playCorrectSound, playIncorrectSound, handleIncorrectAnswer]);

    const isItemMatched = useCallback((id: string) => {
        return matchedPairIds.includes(id);
    }, [matchedPairIds]);

    // --- Fill in the Blanks Handlers --- H
    const handleFillBlankOptionClick = useCallback((option: string, optionIndex: number) => {
        if (nextBlankIndex === null || filledBlanks[nextBlankIndex] !== null) return;
        const newFilledBlanks = [...filledBlanks];
        newFilledBlanks[nextBlankIndex] = option;
        setFilledBlanks(newFilledBlanks);
        setFillBlanksOptions(prev => prev.filter((_, i) => i !== optionIndex)); // Note: OptionIndex might be unstable if list mutates heavily, uuid might be better if issues arise
        const nextEmpty = newFilledBlanks.findIndex((val, idx) => val === null && idx > nextBlankIndex);
        setNextBlankIndex(nextEmpty !== -1 ? nextEmpty : newFilledBlanks.findIndex(val => val === null));
        if (newFilledBlanks.every(b => b !== null)) {
          if (!exercise || exercise.type !== 'fillInBlanks') return;
          const isAnswerCorrect = newFilledBlanks.join(' ') === (exercise as FillInBlanksExercise).correctBlanks.join(' ');
          setIsCorrect(isAnswerCorrect);
          setSelectedAnswer(newFilledBlanks.join(' '));
          if (isAnswerCorrect) {
            playCorrectSound();
    } else {
            playIncorrectSound();
            handleIncorrectAnswer();
          }
          if (lessonData?.challengeType === 'timed') setIsTimerActive(false);
        }
    }, [nextBlankIndex, filledBlanks, exercise, playCorrectSound, playIncorrectSound, handleIncorrectAnswer, lessonData]);

    const handleRemoveFromBlank = useCallback((blankIndex: number) => {
         const wordToRemove = filledBlanks[blankIndex];
        if (!wordToRemove || selectedAnswer !== null) return;
        const newFilledBlanks = [...filledBlanks];
        newFilledBlanks[blankIndex] = null;
        setFilledBlanks(newFilledBlanks);
        setFillBlanksOptions(prev => shuffleArray([...prev, wordToRemove]));
        setNextBlankIndex(blankIndex);
    }, [filledBlanks, selectedAnswer]);

    // --- Helper to render sentence with blanks (for FillBlanks exercise) --- H
    const renderSentenceWithBlanks = useCallback((template: string, blanks: Array<string | null>) => {
        const parts = template.split("__BLANK__");
        const elements: React.ReactNode[] = [];
        let blankCounter = 0;
        parts.forEach((part, index) => {
          elements.push(<span key={`part-${index}`}>{part}</span>);
          if (index < parts.length - 1) {
            const currentBlankIndex = blankCounter++;
            const filledWord = blanks[currentBlankIndex];
            const currentFillBlanksExercise = exercise as FillInBlanksExercise | undefined;
            elements.push(
              <Button
                key={`blank-${currentBlankIndex}`}
                variant="outline"
                className={cn(
                  "inline-block h-auto min-h-[36px] min-w-[80px] p-1 mx-1 align-baseline text-base font-semibold",
                  filledWord ? "border-primary text-primary" : "border-dashed border-muted-foreground text-muted-foreground",
                  nextBlankIndex === currentBlankIndex && !filledWord && "animate-pulse border-foreground",
                  selectedAnswer && currentFillBlanksExercise && filledWord === currentFillBlanksExercise.correctBlanks[currentBlankIndex] && "border-green-500 text-green-600",
                  selectedAnswer && currentFillBlanksExercise && filledWord !== currentFillBlanksExercise.correctBlanks[currentBlankIndex] && "border-destructive text-destructive"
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
    }, [exercise, filledBlanks, nextBlankIndex, selectedAnswer, handleRemoveFromBlank]);

    // --- DnD Word Bank Click Handler --- H
    const handleBankItemClick = useCallback((itemId: UniqueIdentifier) => {
        if (selectedAnswer !== null) return; // Don't allow moves after answer submission

        const itemToMove = availableBankItems.find(item => item.id === itemId);
        if (!itemToMove) return;

        setAvailableBankItems(prev => prev.filter(item => item.id !== itemId));
        setSentenceAnswerItems(prev => [...prev, itemToMove]);
        setTypingBuffer(""); // Clear buffer on click
    }, [availableBankItems, selectedAnswer]);

    // --- Memoized Keyboard Handler (Adapt for DnD) ---
    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        if (!exercise) return;

        if (selectedAnswer !== null && event.key === 'Enter' && lives > 0) {
            handleContinue();
            return;
        }
        if (selectedAnswer !== null) return;

        switch (exercise.type) {
            case 'multipleChoice':
            case 'translation':
                const num = parseInt(event.key);
                if (!isNaN(num) && num >= 1 && num <= shuffledOptions.length) {
                    const selectedOption = shuffledOptions[num - 1];
                    handleAnswerSelect(selectedOption, exercise as MultipleChoiceExercise | TranslationExercise);
                }
                break;

            case 'sentenceTranslation':
                if (isWordBankEnabled) {
                    // Enter key to submit DnD sentence --- H
                    if (event.key === 'Enter' && sentenceAnswerItems.length > 0 && selectedAnswer === null) {
                        event.preventDefault();
                        handleSentenceSubmit(exercise as SentenceTranslationExercise);
                        setTypingBuffer(""); // Clear buffer on submit
                        return; // Prevent further processing
                    }
                    // Backspace for DnD sentence area
                    if (event.key === 'Backspace' && sentenceAnswerItems.length > 0) {
                        event.preventDefault();
                        setTypingBuffer(""); // Clear buffer on backspace
                    }
                     // Type-to-select logic
                    else if (event.key.length === 1 && /[a-zA-Z]/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
                         event.preventDefault();
                         const newBuffer = (typingBuffer + event.key).toLowerCase();
                         setTypingBuffer(newBuffer);

                         const potentialMatches = availableBankItems.filter(item =>
                             item.word.toLowerCase().startsWith(newBuffer)
                         );

                         if (potentialMatches.length === 1) {
                             // Unique match found, move it immediately
                             const itemToMove = potentialMatches[0];
                             setAvailableBankItems(prev => prev.filter(item => item.id !== itemToMove.id));
                             setSentenceAnswerItems(prev => [...prev, itemToMove]);
                             setTypingBuffer(""); // Reset buffer after move
                         } else if (potentialMatches.length === 0) {
                              // No words start with this buffer, clear it (or provide feedback)
                              setTypingBuffer("");
                              // Optionally play a subtle error sound/visual cue
                         }
                         // If multiple matches, just keep the buffer for the next keypress
                    }
                     // Clear buffer on Space or Enter if needed (might interfere with other inputs)
                    // else if ([' ', 'Enter'].includes(event.key)) {
                    //     setTypingBuffer("");
                    // }
                } else {
                    // Normal Input Logic
                     if (event.key === 'Backspace') { return; }
                    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) { return; }
                }
                break;

            case 'fillInBlanks':
                // Type-to-select logic for fill-in-blanks
                if (event.key.length === 1 && /[a-zA-Z]/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
                    event.preventDefault();
                    const newBuffer = (fillBlanksTypingBuffer + event.key).toLowerCase();
                    setFillBlanksTypingBuffer(newBuffer);

                    const potentialMatches = fillBlanksOptions.filter(option =>
                        option.toLowerCase().startsWith(newBuffer)
                    );

                    if (potentialMatches.length === 1) {
                        // Unique match found, select it immediately
                        const matchedOption = potentialMatches[0];
                        const optionIndex = fillBlanksOptions.indexOf(matchedOption);
                        handleFillBlankOptionClick(matchedOption, optionIndex);
                        setFillBlanksTypingBuffer(""); // Reset buffer after selection
                    } else if (potentialMatches.length === 0) {
                        // No words start with this buffer, clear it
                        setFillBlanksTypingBuffer("");
                    }
                    // If multiple matches, keep the buffer for the next keypress
                }
                // Clear buffer on backspace
                else if (event.key === 'Backspace') {
                    event.preventDefault();
                    setFillBlanksTypingBuffer("");
                }
                // Enter key to submit FillBlanks
                else if (event.key === 'Enter' && filledBlanks.every(b => b !== null) && selectedAnswer === null) {
                    event.preventDefault();
                    handleFillBlanksSubmit(exercise as FillInBlanksExercise);
                    setFillBlanksTypingBuffer(""); // Clear buffer on submit
                }
                break;

            case 'matching':
                // Number keys to select matching pairs --- H
                const matchNum = parseInt(event.key);
                const matchExercise = exercise as MatchingExercise;
                if (!isNaN(matchNum) && matchNum >= 1 && matchNum <= matchExercise.pairs.length) {
                    event.preventDefault();
                    const targetIndex = matchNum - 1;

                    if (selectedPromptId === null && selectedAnswerId === null) {
                        // Select Prompt
                        const promptToSelect = matchExercise.pairs[targetIndex]?.prompt;
                        if (promptToSelect && !isItemMatched(promptToSelect.id)) {
                            handleMatchingSelect(promptToSelect.id, 'prompt', matchExercise);
                        }
                    } else if (selectedPromptId !== null) {
                        // Select Answer (needs shuffled order)
                        const answerToSelect = shuffledAnswers[targetIndex];
                        if (answerToSelect && !isItemMatched(answerToSelect.id)) {
                            handleMatchingSelect(answerToSelect.id, 'answer', matchExercise);
                        }
                    } else if (selectedAnswerId !== null) {
                        // Select Prompt
                        const promptToSelect = matchExercise.pairs[targetIndex]?.prompt;
                        if (promptToSelect && !isItemMatched(promptToSelect.id)) {
                            handleMatchingSelect(promptToSelect.id, 'prompt', matchExercise);
                        }
                    }
                }
                break;
        }
    }, [
        selectedAnswer,
        exercise,
        shuffledOptions,
        lives,
        handleAnswerSelect,
        handleContinue,
        sentenceAnswerItems,
        isWordBankEnabled,
        availableBankItems, // Needed for type-to-select check
        typingBuffer,       // Needed for type-to-select logic
        filledBlanks, // Needed for FillBlanks Enter check --- H
        fillBlanksOptions, // Needed for FillBlanks type-to-select
        fillBlanksTypingBuffer, // Needed for FillBlanks type-to-select
        handleFillBlankOptionClick, // Needed for FillBlanks type-to-select
        handleFillBlanksSubmit, // Needed for FillBlanks Enter check --- H
        // Implicit: setSentenceAnswerItems, setAvailableBankItems, setTypingBuffer
        shuffledAnswers, // Needed for Matching number select --- H
        selectedPromptId, // Needed for Matching number select --- H
        selectedAnswerId, // Needed for Matching number select --- H
        isItemMatched, // Needed for Matching number select --- H
        handleMatchingSelect // Needed for Matching number select --- H
    ]);

    // --- useEffect Hooks ---
    // Handle lesson data when it loads from TanStack Query
    useEffect(() => {
        if (lessonData) {
            // Reset timers when lesson loads
            setTimer(0);
            setLessonTimer(null);
            setIsTimerActive(false);
            
            // Check if lesson is accessible
            const storeState = useUserProgressStore.getState();
            const relevantUnlockedLessons = lang === 'it' ? storeState.unlockedLessons_it : storeState.unlockedLessons_es;

            console.log('Dev mode check:', {
                lessonId: lessonData.id,
                devMode: storeState.devMode,
                unlockedLessons: relevantUnlockedLessons,
                isAccessible: isLessonAccessible(lessonData.id, relevantUnlockedLessons, storeState.devMode)
            });

            if (isLessonAccessible(lessonData.id, relevantUnlockedLessons, storeState.devMode)) {
                // Set up timed challenge if applicable
                if (lessonData.challengeType === 'timed' && lessonData.timeLimitSeconds) {
                    console.log(`Setting up timed challenge: ${lessonData.timeLimitSeconds}s`);
                    setLessonTimer(lessonData.timeLimitSeconds);
                    setIsTimerActive(true);
                }
            } else {
                setError("Lesson is locked. Complete previous lessons first.");
            }
        } else if (queryError) {
            setError("Could not load lesson data.");
        }
    }, [lessonData, queryError, lang]);

    // Regular Timer (only runs if NOT a timed challenge)
    useEffect(() => {
        // --- DEBUG LOGGING ---
        console.log("Regular timer effect check:", {
            isLoading,
            hasLessonData: !!lessonData,
            challengeType: lessonData?.challengeType,
            shouldStart: !isLoading && lessonData && lessonData.challengeType !== 'timed'
        });
        // --- END DEBUG LOGGING ---

        let interval: NodeJS.Timeout | null = null;
        if (!isLoading && lessonData && !lessonData.challengeType) {
             console.log("--- Starting REGULAR timer interval ---"); // Log start
            interval = setInterval(() => {
                setTimer((prev) => prev + 1);
            }, 1000);
        } else {
             console.log("--- NOT starting regular timer interval ---"); // Log skip
        }
        return () => {
             if (interval) {
                 console.log("--- Clearing REGULAR timer interval ---"); // Log clear
                 clearInterval(interval);
             }
        };
    }, [isLoading, lessonData]);

    // Lesson Countdown Timer
    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        if (isTimerActive && lessonTimer !== null && lessonTimer > 0) {
            interval = setInterval(() => {
                setLessonTimer((prev) => {
                    const newTime = prev !== null ? prev - 1 : 0;
                    if (newTime <= 0) {
                        console.log("Time's Up!");
                        playFailSound();
                        setError("Time's Up!");
                        setIsTimerActive(false);
                        if (interval) clearInterval(interval); // Clear interval immediately
                        return 0;
                    }
                    return newTime;
                });
            }, 1000);
        } else if (interval) {
             clearInterval(interval); // Clear if timer becomes inactive or null
        }

        return () => { if (interval) clearInterval(interval); };
    }, [isTimerActive, lessonTimer, playFailSound]);

    // Attach/Detach Keyboard Listener
    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleKeyDown]);

    // Prepare exercise data when index or lesson changes
    useEffect(() => {
        if (!lessonData || !exercise) return;

        console.log(`Preparing exercise ${currentExerciseIndex + 1}, type: ${exercise.type}`); // Log exercise prep start

        // Reset common state for ALL exercise types first
        setSelectedAnswer(null);
        setSentenceAnswerItems([]); setAvailableBankItems([]); setOriginalWordBank([]); // Resets for sentence translation
        setFilledBlanks([]); setFillBlanksOptions([]); setNextBlankIndex(null); setFillBlanksTypingBuffer(""); // Resets for fillBlanks
        setSelectedPromptId(null); setSelectedAnswerId(null); setMatchedPairIds([]); setShuffledAnswers([]); // Resets for Matching
        setShowExplanation(false); setExplanation(''); // Reset explanation state

        // Setup based on CURRENT exercise type
        if (exercise.type === "matching") {
            console.log("[EFFECT] Setting up Matching.");
            const matchingExercise = exercise as MatchingExercise;
            if (matchingExercise.pairs && Array.isArray(matchingExercise.pairs) && matchingExercise.pairs.length > 0) {
                const prompts = matchingExercise.pairs.map((pair: { prompt: MatchingPair; answer: MatchingPair }) => pair.prompt);
                const answers = matchingExercise.pairs.map((pair: { prompt: MatchingPair; answer: MatchingPair }) => pair.answer);
                const shuffled = shuffleArray(answers);
                console.log("[EFFECT] Matching Data:", { prompts, answers });
                console.log("[EFFECT] Matching Setting State:", { shuffledAnswers: shuffled });
                // We only shuffle answers, prompts maintain their order from the data
                setShuffledAnswers(shuffled);
            } else {
                 console.error("[EFFECT] Matching exercise missing valid pairs array:", exercise);
                 setShuffledAnswers([]); // Ensure empty if invalid
            }
        } else if (exercise.type === "multipleChoice" || exercise.type === "translation") {
            const mcExercise = exercise as MultipleChoiceExercise | TranslationExercise;
            const currentOptions = mcExercise.options;
            if (currentOptions && Array.isArray(currentOptions)) {
                console.log("[EFFECT] Setting shuffled options for MC/Translation. Base options:", currentOptions); // Log before setting
                setShuffledOptions(shuffleArray([...currentOptions]));
            } else {
                 console.error("[EFFECT] MC/Translation exercise has no valid options array:", exercise);
                 setShuffledOptions([]); // Ensure it's empty if invalid
            }
        } else if (exercise.type === "sentenceTranslation") {
            const sentenceExercise = exercise as SentenceTranslationExercise;
            if (sentenceExercise.correctAnswer) {
                console.log("[EFFECT] Setting up SentenceTranslation. Correct answer:", sentenceExercise.correctAnswer);
                const words = sentenceExercise.correctAnswer.split(' ').filter(Boolean);
                if (words.length === 0) {
                     console.error("[EFFECT] SentenceTranslation correctAnswer resulted in zero words:", sentenceExercise.correctAnswer);
                     setAvailableBankItems([]); // Ensure bank is empty
                } else {
                    const initialBank = words.map(word => ({ id: uuidv4(), word }));
                    const shuffledBank = shuffleArray(initialBank);
                    console.log("[EFFECT] SentenceTranslation Bank Created. Setting availableBankItems:", shuffledBank);
                    setOriginalWordBank(shuffledBank);
                    setAvailableBankItems(shuffledBank); // This is the crucial state for display
                    setSentenceAnswerItems([]); // Ensure sentence area is empty
                }
            } else {
                 console.error("[EFFECT] SentenceTranslation exercise missing correctAnswer:", exercise);
                 setAvailableBankItems([]); // Ensure bank is empty
            }
        } else if (exercise.type === "fillInBlanks") {
            console.log("[EFFECT] Setting up FillInBlanks.");
            const blanksExercise = exercise as FillInBlanksExercise;
            if (blanksExercise.correctBlanks && blanksExercise.bankOptions) {
                console.log("[EFFECT] FillInBlanks Data:", { blanks: blanksExercise.correctBlanks, bank: blanksExercise.bankOptions });
                const numberOfBlanks = blanksExercise.correctBlanks.length;
                const initialFilled = Array(numberOfBlanks).fill(null);
                const shuffledBank = shuffleArray([...blanksExercise.bankOptions]);
                console.log("[EFFECT] FillInBlanks Setting State:", { initialFilled, nextBlank: 0, bankOptions: shuffledBank });
                setFilledBlanks(initialFilled);
                setNextBlankIndex(0);
                setFillBlanksOptions(shuffledBank);
            } else {
                 console.error("[EFFECT] FillInBlanks exercise missing data:", exercise);
                 setFilledBlanks([]);
                 setNextBlankIndex(null);
                 setFillBlanksOptions([]);
            }
        }
    }, [currentExerciseIndex, lessonData, exercise]);

    // --- Render Functions for Exercise Types (MC/Translation) --- H
    const renderMultipleChoiceExercise = useCallback((props: { exercise: MultipleChoiceExercise; shuffledOptions: string[]; selectedAnswer: string | null; isCorrect: boolean | null; handleAnswerSelect: (answer: string, exercise: MultipleChoiceExercise) => void; lives: number; }) => {
        const { exercise, shuffledOptions, selectedAnswer, isCorrect, handleAnswerSelect, lives } = props;
        if (!exercise.options) return <p>Error: Options missing for multiple choice.</p>;
  return (
            <div className="grid gap-3">
                {shuffledOptions.map((option: string, index: number) => (
                    <motion.div key={option + index} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }}>
                        <Button
                            className={cn(
                                "relative justify-start text-left h-auto p-4 pl-10 w-full",
                                selectedAnswer === option && isCorrect === true && "border-green-500 bg-green-500/10 text-green-700",
                                selectedAnswer === option && isCorrect === false && "border-destructive bg-destructive/10 text-destructive",
                                selectedAnswer && option === exercise.correctAnswer && "border-green-500 bg-green-500/10",
                                selectedAnswer && selectedAnswer !== option && "opacity-60"
                            )}
                            onClick={() => handleAnswerSelect(option, exercise)}
                            disabled={selectedAnswer !== null || lives <= 0}
                        >
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{index + 1}</span>
                            {option}
              </Button>
                    </motion.div>
                ))}
            </div>
        );
    }, []);

    const renderTranslationExercise = useCallback((props: { exercise: TranslationExercise; shuffledOptions: string[]; selectedAnswer: string | null; isCorrect: boolean | null; handleAnswerSelect: (answer: string, exercise: TranslationExercise) => void; lives: number; }) => {
        const { exercise, shuffledOptions, selectedAnswer, isCorrect, handleAnswerSelect, lives } = props;
        if (!exercise.options) return <p>Error: Options missing for translation.</p>;
        return (
            <div className="grid gap-3">
                {shuffledOptions.map((option: string, index: number) => (
                    <motion.div key={option + index} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }}>
                        <Button
                            className={cn(
                                "relative justify-start text-left h-auto p-4 pl-10 w-full",
                                selectedAnswer === option && isCorrect === true && "border-green-500 bg-green-500/10 text-green-700",
                                selectedAnswer === option && isCorrect === false && "border-destructive bg-destructive/10 text-destructive",
                                selectedAnswer && option === exercise.correctAnswer && "border-green-500 bg-green-500/10",
                                selectedAnswer && selectedAnswer !== option && "opacity-60"
                            )}
                            onClick={() => handleAnswerSelect(option, exercise)}
                            disabled={selectedAnswer !== null || lives <= 0}
                        >
                             <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{index + 1}</span>
                            {option}
                        </Button>
            </motion.div>
                ))}
            </div>
        );
    }, []);

     // --- DND Kit Sensors --- H
     const sensors = useSensors(
        useSensor(PointerSensor, {
            // Require the mouse to move by 5 pixels before activating
            // Or wait 100ms like touch
            activationConstraint: {
                //distance: 5,
                delay: 80,
                tolerance: 3, // Torelance doesn't apply to delay
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // --- DND Kit Drag Handlers --- H
    function handleDragStart(event: DragStartEvent) {
        setActiveId(event.active.id);
    }

     function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;
        setActiveId(null);

        if (!over) return; // Dropped outside drop zones

        const activeId = active.id;
        const overId = over.id;

        // Determine source and destination containers and item
        const sourceContainer = sentenceAnswerItems.some(item => item.id === activeId) ? 'sentence' : 'bank';
        const destinationContainer = overId === 'sentence-droppable' || sentenceAnswerItems.some(item => item.id === overId) ? 'sentence' : 'bank';

        const activeItem = sourceContainer === 'sentence' ? sentenceAnswerItems.find(item => item.id === activeId) : availableBankItems.find(item => item.id === activeId);
        if (!activeItem) return; // Should not happen

        if (sourceContainer === destinationContainer) {
            // Reordering within the same container
            if (sourceContainer === 'sentence') {
                const oldIndex = sentenceAnswerItems.findIndex(item => item.id === activeId);
                const newIndex = sentenceAnswerItems.findIndex(item => item.id === overId);
                if (oldIndex !== newIndex && newIndex !== -1) {
                    setSentenceAnswerItems((items) => arrayMove(items, oldIndex, newIndex));
                }
            } else { // Reordering within bank
                const oldIndex = availableBankItems.findIndex(item => item.id === activeId);
                const newIndex = availableBankItems.findIndex(item => item.id === overId);
                 if (oldIndex !== newIndex && newIndex !== -1) {
                    setAvailableBankItems((items) => arrayMove(items, oldIndex, newIndex));
                }
            }
        } else {
            // Moving between containers
            if (sourceContainer === 'sentence') {
                // Sentence -> Bank
                setSentenceAnswerItems((prev) => prev.filter(item => item.id !== activeId));
                setAvailableBankItems((prev) => {
                    const overIndex = prev.findIndex(item => item.id === overId);
                    const insertIndex = overIndex !== -1 ? overIndex : prev.length; // Insert at index or end
                    return [...prev.slice(0, insertIndex), activeItem, ...prev.slice(insertIndex)];
                });
            } else {
                // Bank -> Sentence
                setAvailableBankItems((prev) => prev.filter(item => item.id !== activeId));
                setSentenceAnswerItems((prev) => {
                     const overIndex = prev.findIndex(item => item.id === overId);
                     const insertIndex = overIndex !== -1 ? overIndex : prev.length;
                     return [...prev.slice(0, insertIndex), activeItem, ...prev.slice(insertIndex)];
                });
            }
        }
    }

    // Helper function to find word by ID for DragOverlay
    // Needs to be inside the component to access state
    const findWordById = (id: UniqueIdentifier): string | undefined => {
        const itemInSentence = sentenceAnswerItems.find(item => item.id === id);
        if (itemInSentence) return itemInSentence.word;
        const itemInBank = availableBankItems.find(item => item.id === id);
        if (itemInBank) return itemInBank.word;
        return undefined;
    }

    // --- Add Time Handler ---
    const handleAddTime = useCallback(() => {
        if (spendGems(TIME_EXTENSION_COST)) {
            setLessonTimer(prev => (prev !== null ? prev + TIME_EXTENSION_SECONDS : TIME_EXTENSION_SECONDS));
            setError(null); // Clear the "Time's Up!" error
            setIsTimerActive(true); // Resume the timer
            console.log(`Bought ${TIME_EXTENSION_SECONDS}s for ${TIME_EXTENSION_COST} gems.`);
        } else {
            console.log("Not enough gems to buy time.");
            // Optionally show a more prominent message to the user
        }
    }, [spendGems]);
    
    // --- Get AI Explanation ---
    const getAIExplanation = useCallback(async () => {
        if (!exercise || isLoadingExplanation) return;
        
        setIsLoadingExplanation(true);
        try {
            let prompt = '';
            const lang = searchParams.get('lang') as 'it' | 'es' || 'it';
            const targetLang = lang === 'it' ? 'Italian' : 'Spanish';
            
            switch (exercise.type) {
                case 'multipleChoice':
                case 'translation':
                    const mcExercise = exercise as MultipleChoiceExercise | TranslationExercise;
                    prompt = `Explain why "${mcExercise.correctAnswer}" is the correct answer to the question "${exercise.question}" in a ${targetLang} learning context. ${selectedAnswer !== mcExercise.correctAnswer ? `Also explain why "${selectedAnswer}" is incorrect.` : ''} Keep it brief and educational (2-3 sentences).`;
                    break;
                    
                case 'sentenceTranslation':
                    const stExercise = exercise as SentenceTranslationExercise;
                    prompt = `Explain the correct ${targetLang} translation: "${stExercise.correctAnswer}" for the sentence "${stExercise.promptSentence}". ${selectedAnswer !== stExercise.correctAnswer ? `Explain what's wrong with "${selectedAnswer}".` : ''} Focus on grammar and vocabulary. Keep it brief (2-3 sentences).`;
                    break;
                    
                case 'fillInBlanks':
                    const fibExercise = exercise as FillInBlanksExercise;
                    prompt = `Explain why the correct blanks are "${fibExercise.correctBlanks.join(', ')}" in this ${targetLang} sentence context. ${selectedAnswer !== fibExercise.correctBlanks.join(' ') ? `Explain what's wrong with "${selectedAnswer}".` : ''} Keep it brief (2-3 sentences).`;
                    break;
                    
                case 'matching':
                    prompt = `Explain the correct matching pairs in this ${targetLang} exercise: "${exercise.question}". Focus on why these specific items match. Keep it brief (2-3 sentences).`;
                    break;
            }
            
            if (prompt) {
                const response = await aiServiceClient.generate(prompt, {
                    temperature: 0.3,
                    max_tokens: 150
                });
                setExplanation(response);
                setShowExplanation(true);
            }
        } catch (error) {
            console.error('Error getting AI explanation:', error);
            setExplanation('Sorry, I couldn\'t generate an explanation at this time.');
            setShowExplanation(true);
        } finally {
            setIsLoadingExplanation(false);
        }
    }, [exercise, selectedAnswer, isLoadingExplanation, searchParams]);

    // --- Render highlighted explanation ---
    const renderHighlightedExplanation = useCallback((text: string) => {
        // Enhanced patterns for better highlighting
        const parts = text.split(/(".*?"|'.*?'|\b\w+\b)/g);
        
        return parts.map((part, index) => {
            // Check if this part is quoted
            if ((part.startsWith('"') && part.endsWith('"')) || (part.startsWith("'") && part.endsWith("'"))) {
                // Remove quotes and highlight with background
                const content = part.slice(1, -1);
                return (
                    <span key={index} className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-1 rounded">
                        "{content}"
                    </span>
                );
            }
            
            // Keywords that indicate correctness/incorrectness
            const correctKeywords = ['correct', 'right', 'accurate', 'proper', 'yes'];
            const incorrectKeywords = ['incorrect', 'wrong', 'mistake', 'error', 'no'];
            const explanationKeywords = ['means', 'translates', 'because', 'since', 'refers', 'indicates'];
            
            // Common Italian words (expanded list)
            const italianWords = ['il', 'la', 'lo', 'gli', 'le', 'un', 'una', 'è', 'sono', 'di', 'da', 'per', 'con', 
                                  'che', 'non', 'si', 'come', 'quando', 'dove', 'perché', 'questo', 'quello',
                                  'menù', 'cameriere', 'ristorante', 'cibo', 'acqua', 'vino', 'pane', 'pasta'];
            
            // Common Spanish words (expanded list)
            const spanishWords = ['el', 'la', 'los', 'las', 'un', 'una', 'es', 'son', 'de', 'por', 'para', 'con',
                                  'que', 'no', 'se', 'como', 'cuando', 'donde', 'porque', 'este', 'ese',
                                  'menú', 'camarero', 'restaurante', 'comida', 'agua', 'vino', 'pan', 'paella'];
            
            const lowerWord = part.toLowerCase().trim();
            
            // Apply different styles based on word type
            if (correctKeywords.includes(lowerWord)) {
                return <span key={index} className="font-bold text-green-600 dark:text-green-400">{part}</span>;
            } else if (incorrectKeywords.includes(lowerWord)) {
                return <span key={index} className="font-bold text-red-600 dark:text-red-400">{part}</span>;
            } else if (explanationKeywords.includes(lowerWord)) {
                return <span key={index} className="font-semibold text-purple-600 dark:text-purple-400">{part}</span>;
            } else if (italianWords.includes(lowerWord) || spanishWords.includes(lowerWord)) {
                // Language words with subtle background
                return (
                    <span key={index} className="font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20 px-0.5 rounded">
                        {part}
                    </span>
                );
            }
            
            // Also check if the word contains Italian/Spanish special characters
            if (/[àèéìòùáéíóúñ]/i.test(part)) {
                return (
                    <span key={index} className="font-medium text-indigo-600 dark:text-indigo-400">
                        {part}
                    </span>
                );
            }
            
            return <span key={index}>{part}</span>;
        });
    }, []);

    // --- Render Logic --- H
    if (isLoading) { return <div className="flex justify-center items-center min-h-screen">Loading...</div>; }
    if (error) {
        if (error === "Time's Up!") {
            return <TimedFailureScreen currentGems={gems} onAddTime={handleAddTime} />; // Pass handleAddTime here
        }
        // Default error screen (e.g., Out of Lives, Locked Lesson)
        return (
            <div className="flex flex-col justify-center items-center min-h-screen text-destructive">
                <p className="text-2xl font-bold mb-4">{error}</p>
                <Link href="/"><Button variant="outline" className="mt-4">Go Back Home</Button></Link>
             </div>
        );
    }
    if (!lessonData || !exercise) { /* ... no data display ... */ return <div className="flex justify-center items-center min-h-screen">Lesson data could not be loaded.</div>; }

    const progress = ((currentExerciseIndex + 1) / lessonData.exercises.length) * 100;
    const isTimedChallenge = lessonData.challengeType === 'timed';

    console.log(`[RENDER] Exercise ${currentExerciseIndex + 1}. Type: ${exercise?.type}.`);
    if (exercise?.type === 'matching') {
        // Log specific state for matching
        console.log(`[RENDER] Matching state: shuffledAnswers=`, shuffledAnswers, `selectedPromptId=`, selectedPromptId, `selectedAnswerId=`, selectedAnswerId, `matchedPairIds=`, matchedPairIds);
    } else if (exercise?.type === 'fillInBlanks') {
        console.log(`[RENDER] FillInBlanks state: filled=`, filledBlanks, `options=`, fillBlanksOptions, `nextIndex=`, nextBlankIndex);
    } else if (exercise?.type === 'sentenceTranslation') {
        console.log(`[RENDER] SentenceTranslation state: isWordBankEnabled=${isWordBankEnabled} availableBankItems=`, availableBankItems);
    } else if (exercise?.type === 'multipleChoice' || exercise?.type === 'translation') {
        console.log(`[RENDER] MC/Translation state: shuffledOptions=`, shuffledOptions);
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="min-h-screen bg-background text-foreground">
                 <header className="bg-background/50 backdrop-blur-md border-b border-border/50 sticky top-0 z-50">
                    <div className="container mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center">
                        <div className="flex items-center justify-between gap-3 sm:gap-4 w-full">
                            <Link href="/">
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="rounded-lg h-8 w-8 sm:h-9 sm:w-9 hover:bg-foreground/5"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                </Button>
                            </Link>
                            
                            <div className="flex-1 mx-3 sm:mx-6">
                                <Progress value={progress} className="h-1.5 sm:h-2" />
                            </div>
                            
                            <div className="flex items-center gap-2 sm:gap-4">
                                {/* Timer with refined styling */}
                                <div className={cn(
                                    "flex items-center gap-1.5 text-xs sm:text-sm font-medium px-2 py-1 rounded-md",
                                    isTimedChallenge 
                                        ? "bg-red-500/10 text-red-600 dark:text-red-400" 
                                        : "text-muted-foreground"
                                )}>
                                    <Clock className="h-3.5 w-3.5" />
                                    <span className="font-mono">
                                        {isTimedChallenge ? formatTime(lessonTimer ?? 0) : formatTime(timer)}
                                    </span>
                                </div>
                                
                                {/* Lives with better spacing */}
                                <div className="flex items-center gap-0.5">
                                    {[...Array(lives)].map((_, i) => (
                                        <motion.div 
                                            key={i} 
                                            initial={{ scale: 0 }} 
                                            animate={{ scale: 1 }} 
                                            transition={{ delay: i * 0.05 }}
                                        >
                                            <Heart className="h-4 w-4 sm:h-5 sm:w-5 text-red-500 fill-red-500" />
                                        </motion.div>
                                    ))}
                                    {[...Array(Math.max(0, 3 - lives))].map((_, i) => (
                                        <Heart 
                                            key={i + lives} 
                                            className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground/30" 
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                 <main className="container mx-auto p-3 sm:p-4 max-w-3xl flex-grow flex flex-col relative">
                     {/* Skip Button - Positioned Top Right */}
                     {availableSkips > 0 && selectedAnswer === null && (
                        <TooltipProvider delayDuration={100}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={handleSkipExercise}
                                        className="absolute top-4 right-4 z-20 rounded-full h-8 w-8 text-muted-foreground hover:bg-accent hover:text-foreground"
                                    >
                                        <Forward className="h-4 w-4" />
                                        <span className="sr-only">Skip Exercise ({availableSkips} left)</span>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom">
                                    <p>Skip Exercise ({availableSkips} left)</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                     )}

        <AnimatePresence mode="wait">
          <motion.div
                             key={currentExerciseIndex}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
                            <Card className="mb-auto border-border/50 bg-card/50 backdrop-blur">
                                 <CardHeader className="p-6 sm:p-8 pb-4 sm:pb-6">
                                     <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                                        <span>{lessonData.title}</span>
                                        <span>•</span>
                                        <span>Exercise {currentExerciseIndex + 1} of {lessonData.exercises.length}</span>
                                    </div>
                                    <h1 className="text-xl sm:text-2xl font-semibold">{exercise?.question}</h1>
                                 </CardHeader>

                                 <CardContent className="p-6 sm:p-8 pt-2 sm:pt-4 flex-grow flex flex-col justify-center">
                                     {/* --- Multiple Choice --- */}
                                     {exercise?.type === "multipleChoice" && renderMultipleChoiceExercise({
                                         exercise: exercise as MultipleChoiceExercise, shuffledOptions, selectedAnswer, isCorrect, handleAnswerSelect: handleAnswerSelect as any, lives
                                     })}

                                     {/* --- Translation --- */}
                                     {exercise?.type === "translation" && renderTranslationExercise({
                                         exercise: exercise as TranslationExercise, shuffledOptions, selectedAnswer, isCorrect, handleAnswerSelect: handleAnswerSelect as any, lives
                                     })}

                                     {/* --- Matching --- */}
                                     {exercise?.type === "matching" && (() => {
                                        const matchExercise = exercise as MatchingExercise;
                                        if (!matchExercise.pairs || matchExercise.pairs.length === 0 || shuffledAnswers.length === 0) {
                                            console.error("Matching Render Error: Missing pairs or shuffledAnswers empty", { pairs: matchExercise.pairs, shuffledAnswers });
                                            return <p>Error: Matching data incomplete.</p>;
                                        }
                                        return (
                                            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6">
                                                {/* Prompts Column */}
                                                <div className="space-y-2 sm:space-y-3">
                                                    <h3 className="font-medium text-muted-foreground text-sm sm:text-base">Prompts</h3>
                                                    {matchExercise.pairs.map(({ prompt }, index) => (
                                                        <motion.div key={prompt.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }}>
                                                            <Button 
                                                                variant="outline" 
                                                                className={cn(
                                                                    "relative justify-start text-left h-auto p-2 sm:p-3 md:p-4 pl-7 sm:pl-8 md:pl-10 w-full text-xs sm:text-sm md:text-base",
                                                                    isItemMatched(prompt.id) && "border-green-500 bg-green-500/10 !opacity-100 cursor-default",
                                                                    selectedPromptId === prompt.id && "border-blue-500 bg-blue-500/10",
                                                                    isItemMatched(prompt.id) && "pointer-events-none",
                                                                    (selectedAnswerId || selectedPromptId) && !selectedPromptId && !isItemMatched(prompt.id) && "opacity-60"
                                                                )} 
                                                                onClick={() => handleMatchingSelect(prompt.id, 'prompt', matchExercise)} 
                                                                disabled={isItemMatched(prompt.id) || !!selectedPromptId || lives <= 0}
                                                            >
                                                                <span className="absolute left-2 sm:left-2.5 md:left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-semibold text-muted-foreground">{index + 1}</span>
                                                                <div className="flex items-center justify-between w-full gap-1">
                                                                    <span className="truncate pr-1">{prompt.content}</span>
                                                                    {isItemMatched(prompt.id) && <Check className="h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-green-500 flex-shrink-0" />}
                                                                </div>
                                                            </Button>
                                                        </motion.div>
                                                    ))}
                                                </div>
                                                {/* Answers Column */}
                                                <div className="space-y-2 sm:space-y-3">
                                                    <h3 className="font-medium text-muted-foreground text-sm sm:text-base">Answers</h3>
                                                    {shuffledAnswers.map((answer, index) => (
                                                        <motion.div key={answer.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }}>
                                                            <Button 
                                                                variant="outline" 
                                                                className={cn(
                                                                    "relative justify-start text-left h-auto p-2 sm:p-3 md:p-4 pl-7 sm:pl-8 md:pl-10 w-full text-xs sm:text-sm md:text-base",
                                                                    isItemMatched(answer.id) && "border-green-500 bg-green-500/10 !opacity-100 cursor-default",
                                                                    selectedAnswerId === answer.id && "border-blue-500 bg-blue-500/10",
                                                                    isItemMatched(answer.id) && "pointer-events-none",
                                                                    (selectedPromptId || selectedAnswerId) && !selectedAnswerId && !isItemMatched(answer.id) && "opacity-60"
                                                                )} 
                                                                onClick={() => handleMatchingSelect(answer.id, 'answer', matchExercise)} 
                                                                disabled={isItemMatched(answer.id) || !!selectedAnswerId || lives <= 0}
                                                            >
                                                                <span className="absolute left-2 sm:left-2.5 md:left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-semibold text-muted-foreground">{index + 1}</span>
                                                                <div className="flex items-center justify-between w-full gap-1">
                                                                    <span className="truncate pr-1">{answer.content}</span>
                                                                    {isItemMatched(answer.id) && <Check className="h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-green-500 flex-shrink-0" />}
                                                                </div>
                                                            </Button>
                                                        </motion.div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                     {/* --- Sentence Translation --- */}
                                     {exercise?.type === 'sentenceTranslation' && (() => {
                                         const stExercise = exercise as SentenceTranslationExercise;
                                         const words = stExercise.promptSentence.split(/(\s+)/);
                                         const labelText = stExercise.direction === 'en-it' ? 'Translate into Italian:' : 'Translate into English:';

                                         return (
                                             <div className="flex flex-col gap-4 sm:gap-6 items-center">
                                                 {/* Toggle Word Bank Button */}
                                                 <div className="w-full flex justify-end px-4 -mt-2 mb-2">
                                                     <Button variant="ghost" size="sm" onClick={toggleWordBank} className="text-muted-foreground">
                                                         {isWordBankEnabled ? <LightbulbOff className="h-4 w-4 mr-1" /> : <Lightbulb className="h-4 w-4 mr-1" />}
                                                         {isWordBankEnabled ? 'Hide' : 'Show'} Word Bank
                                                     </Button>
                                                 </div>

                                                  {/* Prompt Sentence with Tooltips */}
                                                 <div className="text-lg font-medium text-center my-4 px-2 leading-relaxed">
                                                     <TooltipProvider delayDuration={100}>
                                                        {words.map((word, index) => {
                                                            const cleanWord = word.replace(/[.,!?;:]$/, "");
                                                            const translation = stExercise.wordTranslations?.[cleanWord];
                                                            const directionKey = stExercise.direction === 'en-es' ? 'spanish' : 'english'; // Use direction for correct property
                                                            // For tooltips, assume we want the *target* language translation
                                                            const tooltipTranslation = stExercise.wordTranslations?.[cleanWord]; // Assuming wordTranslations holds target lang

                                                            if (/^\s+$/.test(word)) { return <span key={index}>{word}</span>; }
                                                            if (translation) {
                                                                return (
                                                                    <Tooltip key={index}>
                                                                        <TooltipTrigger asChild><span className="underline decoration-dashed decoration-sky-500 cursor-help">{word}</span></TooltipTrigger>
                                                                        <TooltipContent><p>{tooltipTranslation || 'No translation available'}</p></TooltipContent>
                                                                    </Tooltip>
                                                                );
                                                            } else { return <span key={index}>{word}</span>; }
                                                        })}
                                                    </TooltipProvider>
                                                 </div>

                                                 {/* Conditional Rendering: DnD vs Input */}
                                                 {isWordBankEnabled ? (
                                                     <> {/* DnD View */}
                                                         {/* Sentence Construction Area */}
                                                         <DroppableArea id="sentence-droppable">
                                                             <div className="w-full max-w-xl mx-auto border border-dashed rounded-lg p-3 sm:p-4 min-h-[70px] sm:min-h-[80px] bg-muted/50 flex flex-wrap gap-2 items-center justify-center">
                                                                 <SortableContext items={sentenceAnswerItems.map(item => item.id)} strategy={rectSortingStrategy}>
                                                                     {sentenceAnswerItems.map(item => (
                                                                         <SortableWordItem key={item.id} id={item.id} word={item.word} />
                                                                     ))}
                                                                 </SortableContext>
                                                                {sentenceAnswerItems.length === 0 && (
                                                                     <span className="text-muted-foreground text-sm">Drag words here to form the sentence</span>
                                                                )}
                                                             </div>
                                                         </DroppableArea>

                                                          {/* Word Bank Area */}
                                                         <DroppableArea id="bank-droppable">
                                                             <div className="mt-4 sm:mt-6 p-3 sm:p-4 border-t w-full">
                                                                 <p className="text-sm font-medium text-muted-foreground mb-2 sm:mb-3 text-center">Word Bank</p>
                                                                 <div className="flex flex-wrap justify-center gap-2 min-h-[40px] sm:min-h-[50px]">
                                                                     <SortableContext items={availableBankItems.map(item => item.id)} strategy={rectSortingStrategy}>
                                                                         {availableBankItems.map(item => {
                                                                            // Determine highlight length based on typing buffer
                                                                            const lowerWord = item.word.toLowerCase();
                                                                            const lowerBuffer = typingBuffer.toLowerCase();
                                                                            const shouldHighlight = lowerBuffer.length > 0 && lowerWord.startsWith(lowerBuffer);
                                                                            const highlightLen = shouldHighlight ? lowerBuffer.length : 0;

                                                                             return (
                                                                                 <SortableWordItem
                                                                                    key={item.id}
                                                                                    id={item.id}
                                                                                    word={item.word}
                                                                                    onClick={() => handleBankItemClick(item.id)}
                                                                                   highlightLength={highlightLen} // Pass calculated length
                                                                                />
                                                                             );
                                                                         })}
                                                                     </SortableContext>
                                                                 </div>
                                                             </div>
                                                         </DroppableArea>
                                                     </>
                                                 ) : (
                                                      <> {/* Input View */}
                                                          <div className="w-full max-w-md">
                                                              <Label htmlFor="sentence-input" className="mb-2 block text-sm font-medium text-muted-foreground">
                                                                  {labelText}
                                                              </Label>
                                                              <Input
                                                                  id="sentence-input"
                                                                  ref={(input) => { if (input && selectedAnswer === null) { input.focus(); }}}
                                                                  type="text"
                                                                  placeholder="Type your translation here..."
                                                                  value={typedAnswer}
                                                                  onChange={(e) => setTypedAnswer(e.target.value)} // Basic onChange
                                                                  onKeyDown={(e) => { // Handle Enter within Input
                                                                    if (e.key === 'Enter' && typedAnswer.trim() !== '' && selectedAnswer === null) {
                                                                        e.preventDefault();
                                                                        handleSentenceSubmit(stExercise);
                                                                    }
                                                                    // Let global handleKeyDown manage other keys
                                                                  }}
                                                                  autoComplete="off"
                                                                  disabled={selectedAnswer !== null || lives <= 0}
                          className={cn(
                                                                    "text-base",
                                                                    selectedAnswer && isCorrect === true && "border-green-500 focus-visible:ring-green-500",
                                                                    selectedAnswer && isCorrect === false && "border-destructive focus-visible:ring-destructive"
                                                                  )}
                                                              />
                  </div>
                                                      </>
                                                 )}

                                                  {/* Check Answer Button (Common) */}
                          <Button
                                                      onClick={() => handleSentenceSubmit(stExercise)}
                                                      disabled={selectedAnswer !== null || lives <= 0 || (isWordBankEnabled ? sentenceAnswerItems.length === 0 : typedAnswer.trim() === '')}
                                                      className="mt-4"
                                                  >
                                                      Check Answer
                          </Button>
                    </div>
                                         );
                                     })()} {/* End Sentence Translation */}

                                      {/* --- Fill in the Blanks --- */}
                                      {exercise?.type === 'fillInBlanks' && (() => {
                                            const fibExercise = exercise as FillInBlanksExercise;
                                            // Determine template key based on language --- H
                                            const lang = (searchParams.get('lang') as 'it' | 'es') || 'it';
                                            const templateKey = lang === 'it' ? 'italianTemplate' : 'spanishTemplate';
                                            const template = (fibExercise as any)[templateKey]; // Access template dynamically

                                            if (!template || !fibExercise.correctBlanks || !fibExercise.bankOptions) {
                                                console.error("FillInBlanks Render Error: Missing essential data", fibExercise);
                                                return <p>Error: Fill-in-blanks data missing.</p>;
                                            }
                                             return (
                                                <div className="flex flex-col items-center gap-4 sm:gap-6">
                                                    <p className="text-muted-foreground text-center">{fibExercise.promptEnglish}</p>
                                                    <div className="text-lg md:text-xl text-center leading-loose p-4 border rounded-md bg-card">
                                                        {renderSentenceWithBlanks(template, filledBlanks)}
                            </div>
                                                    <div className="mt-4 sm:mt-6 p-3 sm:p-4 border-t w-full max-w-2xl">
                                                        <p className="text-sm font-medium text-muted-foreground mb-2 text-center">Word Bank (Type to select)</p>
                                                        <div className="flex flex-wrap justify-center gap-2 sm:gap-3 min-h-[40px]">
                                                            <AnimatePresence>
                                                                {fillBlanksOptions.map((option, index) => {
                                                                    const originalOptions = fibExercise.bankOptions || [];
                                                                    const originalIndex = originalOptions.findIndex(obo => obo === option);
                                                                    const stableKey = `${option}-${originalIndex}`;
                                                                    
                                                                    // Determine highlight for type-to-select
                                                                    const lowerOption = option.toLowerCase();
                                                                    const lowerBuffer = fillBlanksTypingBuffer.toLowerCase();
                                                                    const shouldHighlight = lowerBuffer.length > 0 && lowerOption.startsWith(lowerBuffer);
                                                                    const highlightLen = shouldHighlight ? lowerBuffer.length : 0;
                                                                    
                                                                    return (
                                                                        <motion.div key={stableKey} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.2 }} layout>
                                                                            <Button 
                                                                                variant="outline" 
                                                                                size="sm" 
                                                                                className="shadow-sm bg-background hover:bg-accent" 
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
                                                            {fillBlanksOptions.length === 0 && selectedAnswer === null && (<p className="text-muted-foreground text-sm">No options left.</p>)}
                                                        </div>
                                                    </div>
                                                    {/* Check Answer Button for FillBlanks --- H */}
                                                    <Button
                                                        onClick={() => handleFillBlanksSubmit(fibExercise)}
                                                        disabled={selectedAnswer !== null || lives <= 0 || !filledBlanks.every(b => b !== null)}
                                                        className="mt-4"
                                                    >
                                                        Check Answer
                                                    </Button>
                                                </div>
                                            );
                                        })()} {/* End Fill in Blanks */}

                                     {/* --- New Exercise Types --- */}
                                     {exercise?.type === 'errorCorrection' && (
                                         <ErrorCorrectionExerciseComponent
                                             exercise={exercise as ErrorCorrectionExercise}
                                             onComplete={(correct: boolean) => {
                                                 setIsCorrect(correct);
                                                 setSelectedAnswer("completed");
                                                 if (correct) {
                                                     playCorrectSound();
                                                 } else {
                                                     playIncorrectSound();
                                                     handleIncorrectAnswer();
                                                 }
                                             }}
                                             disabled={lives <= 0}
                                         />
                                     )}

                                     {exercise?.type === 'verbConjugation' && (
                                         <VerbConjugationExerciseComponent
                                             exercise={exercise as VerbConjugationExercise}
                                             onComplete={(correct: boolean) => {
                                                 setIsCorrect(correct);
                                                 setSelectedAnswer("completed");
                                                 if (correct) {
                                                     playCorrectSound();
                                                 } else {
                                                     playIncorrectSound();
                                                     handleIncorrectAnswer();
                                                 }
                                             }}
                                             disabled={lives <= 0}
                                         />
                                     )}

                                     {exercise?.type === 'sentenceScramble' && (
                                         <SentenceScrambleExerciseComponent
                                             exercise={exercise as SentenceScrambleExercise}
                                             onComplete={(correct: boolean) => {
                                                 setIsCorrect(correct);
                                                 setSelectedAnswer("completed");
                                                 if (correct) {
                                                     playCorrectSound();
                                                 } else {
                                                     playIncorrectSound();
                                                     handleIncorrectAnswer();
                                                 }
                                             }}
                                             disabled={lives <= 0}
                                         />
                                     )}

                                     {exercise?.type === 'contextClues' && (
                                         <ContextCluesExerciseComponent
                                             exercise={exercise as ContextCluesExercise}
                                             onComplete={(correct: boolean) => {
                                                 setIsCorrect(correct);
                                                 setSelectedAnswer("completed");
                                                 if (correct) {
                                                     playCorrectSound();
                                                 } else {
                                                     playIncorrectSound();
                                                     handleIncorrectAnswer();
                                                 }
                                             }}
                                             disabled={lives <= 0}
                                         />
                                     )}

                                     {exercise?.type === 'culturalQuiz' && (
                                         <CulturalQuizExerciseComponent
                                             exercise={exercise as CulturalQuizExercise}
                                             onComplete={(correct: boolean) => {
                                                 setIsCorrect(correct);
                                                 setSelectedAnswer("completed");
                                                 if (correct) {
                                                     playCorrectSound();
                                                 } else {
                                                     playIncorrectSound();
                                                     handleIncorrectAnswer();
                                                 }
                                             }}
                                             disabled={lives <= 0}
                                         />
                                     )}

                                     {exercise?.type === 'timedWordAssociation' && (
                                         <TimedWordAssociationExerciseComponent
                                             exercise={exercise as TimedWordAssociationExercise}
                                             onComplete={(correct: boolean) => {
                                                 setIsCorrect(correct);
                                                 setSelectedAnswer("completed");
                                                 if (correct) {
                                                     playCorrectSound();
                                                 } else {
                                                     playIncorrectSound();
                                                     handleIncorrectAnswer();
                                                 }
                                             }}
                                             disabled={lives <= 0}
                                         />
                                     )}

                                     {/* --- AI Exercises --- */}
                                     {(exercise?.type === 'aiConversation' || exercise?.type === 'aiGrammarCheck' || exercise?.type === 'aiPronunciation') &&
                                         renderAIExercise({
                                             exercise: exercise as any,
                                             onComplete: (correct: boolean) => {
                                                 setIsCorrect(correct);
                                                 setSelectedAnswer("completed");
                                                 if (correct) {
                                                     playCorrectSound();
                                                 } else {
                                                     playIncorrectSound();
                                                     handleIncorrectAnswer();
                                                 }
                                             },
                                             onSkip: handleSkipExercise,
                                             isWordBankEnabled
                                         })
                                     }
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

                     {/* --- Footer / Continue Button --- */}
        <AnimatePresence>
                        {selectedAnswer !== null && (
            <motion.div
                                className={cn("fixed bottom-0 left-0 right-0 p-4 border-t border-border", isCorrect === true ? "bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700" : "", isCorrect === false ? "bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700" : "", !isCorrect && "bg-background/80 backdrop-blur-md")}
                                initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}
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
                                                        {exercise && (exercise.type === 'multipleChoice' || exercise.type === 'translation' || exercise.type === 'sentenceTranslation' || exercise.type === 'fillInBlanks' || exercise.type === 'matching') && (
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
                                                        <p className="text-sm font-medium">
                                                            {
                                                                exercise.type === 'multipleChoice' || exercise.type === 'translation' ? (exercise as MultipleChoiceExercise | TranslationExercise).correctAnswer :
                                                                exercise.type === 'sentenceTranslation' ? (exercise as SentenceTranslationExercise).correctAnswer :
                                                                exercise.type === 'fillInBlanks' ? (exercise as FillInBlanksExercise).correctBlanks.join(' ') :
                                                                ''
                                                            }
                                                        </p>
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
                                                            Correct answer: {
                                                                exercise.type === 'multipleChoice' || exercise.type === 'translation' ? (exercise as MultipleChoiceExercise | TranslationExercise).correctAnswer :
                                                                exercise.type === 'sentenceTranslation' ? (exercise as SentenceTranslationExercise).correctAnswer :
                                                                exercise.type === 'fillInBlanks' ? (exercise as FillInBlanksExercise).correctBlanks.join(' ') :
                                                                ''
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {/* AI Explain Button */}
                                                    {exercise && (exercise.type === 'multipleChoice' || exercise.type === 'translation' || exercise.type === 'sentenceTranslation' || exercise.type === 'fillInBlanks' || exercise.type === 'matching') && (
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
                        )}
                    </AnimatePresence>
                 </main>

                 {/* --- Drag Overlay --- */}
                 <DragOverlay>
                    {activeId ? (
                        <WordItem id={activeId} word={findWordById(activeId)} isDragging />
                    ) : null}
                </DragOverlay>
                    </div>
         </DndContext>
     )
 }

 // --- Helper Components for DnD --- H

 // New DroppableArea component
 function DroppableArea({ id, children }: { id: string, children: React.ReactNode }) {
    const { setNodeRef } = useDroppable({ id });

    return (
        <div ref={setNodeRef} className="w-full">
            {children}
                  </div>
    );
 }

 // Simple component to render the word chip
 function WordItem({ id, word, isDragging, onClick, highlightLength }: {
     id: UniqueIdentifier,
     word: string | undefined,
     isDragging?: boolean,
     onClick?: () => void,
     highlightLength?: number
 }) {
     if (!word) return null;

     const highlightStyle = "text-cyan-600"; // Cyan color, removed font-bold

     return (
         <Button
             variant="outline"
             size="sm"
             className={cn(
                 "shadow-sm bg-background cursor-grab touch-none",
                 "h-9 min-w-[60px] px-3 text-sm", // Explicit size for touch target consistency
                 isDragging && "shadow-lg scale-105 z-50 opacity-90",
                 onClick && !isDragging && "cursor-pointer hover:bg-accent"
             )}
             onClick={onClick}
             disabled={isDragging}
             // style={{ paddingLeft: '0.5rem', paddingRight: '0.5rem' }} // Remove specific padding if using h/min-w/px
         >
             {highlightLength && highlightLength > 0 ? (
                <>
                    <span className={highlightStyle}>{word.substring(0, highlightLength)}</span>
                    <span>{word.substring(highlightLength)}</span>
                </>
            ) : (
                <span>{word}</span>
            )}
         </Button>
     );
 }

 // Sortable wrapper for the word chip
 function SortableWordItem({ id, word, onClick, highlightLength }: {
    id: UniqueIdentifier,
    word: string,
    onClick?: () => void,
    highlightLength?: number
 }) {
     const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

     const style = {
         transform: CSS.Transform.toString(transform),
         transition,
         opacity: isDragging ? 0.5 : 1,
         zIndex: isDragging ? 50 : undefined,
     };

     return (
         <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <WordItem id={id} word={word} isDragging={isDragging} onClick={onClick} highlightLength={highlightLength} />
              </div>
     );
 }

 // --- Timed Failure Screen Component ---
 function TimedFailureScreen({ currentGems, onAddTime }: {
    currentGems: number;
    onAddTime: () => void;
 }) {
    const canAfford = currentGems >= TIME_EXTENSION_COST;

    return (
        <div className="flex flex-col justify-center items-center min-h-screen text-destructive p-4">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
            >
                <Clock className="h-16 w-16 mb-4" />
            </motion.div>
            <motion.p
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
                className="text-3xl font-bold mb-6 text-center"
            >Time's Up!</motion.p>

            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }}>
                <Button onClick={onAddTime} disabled={!canAfford} size="lg" className="mb-4 bg-primary hover:bg-primary/90 text-primary-foreground">
                    <PlusCircle className="h-5 w-5 mr-2" />
                    Add {TIME_EXTENSION_SECONDS}s (Cost: {TIME_EXTENSION_COST} <Gem className="inline-block h-4 w-4 ml-1" />)
                </Button>
                {!canAfford && (
                    <p className="text-sm text-center text-muted-foreground mb-4">Not enough gems (Need {TIME_EXTENSION_COST})</p>
                )}
    </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                <Link href="/">
                    <Button variant="outline">Go Back Home</Button>
                </Link>
            </motion.div>
        </div>
    );
}
