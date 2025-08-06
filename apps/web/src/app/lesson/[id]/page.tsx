"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter, useSearchParams, useParams } from "next/navigation"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { useLesson, usePrefetchLesson } from "@/lib/services/lesson-api"
import { useUserProgressStore } from "@/store/user-progress"
import { v4 as uuidv4 } from 'uuid'
import { isLessonAccessible } from "./dev-mode-check"
import { renderAIExercise } from './ai-exercises-handler'
import { UniqueIdentifier } from '@dnd-kit/core'
import Link from "next/link"
import { Button } from "@/components/ui/button"

// Import all lesson components
import {
  LessonHeader,
  AnswerFeedback,
  MultipleChoiceRenderer,
  TranslationRenderer,
  MatchingRenderer,
  SentenceTranslationRenderer,
  FillBlanksRenderer,
  TimedFailureScreen,
  useLessonSounds,
  useLessonTimer,
  useLessonCompletion,
  useMistakeTracking,
  useAIExplanation,
  shuffleArray,
  normalizeString,
  createDraggableWords,
  renderHighlightedExplanation,
  TIME_EXTENSION_SECONDS,
  TIME_EXTENSION_COST,
  DraggableWord
} from '@/components/lesson'

// Import exercise components
import { ErrorCorrectionExerciseComponent } from '@/components/exercises/error-correction-exercise'
import { VerbConjugationExerciseComponent } from '@/components/exercises/verb-conjugation-exercise'
import { SentenceScrambleExerciseComponent } from '@/components/exercises/sentence-scramble-exercise'
import { ContextCluesExerciseComponent } from '@/components/exercises/context-clues-exercise'
import { CulturalQuizExerciseComponent } from '@/components/exercises/cultural-quiz-exercise'
import { TimedWordAssociationExerciseComponent } from '@/components/exercises/timed-word-association-exercise'

import { 
  Exercise, 
  MultipleChoiceExercise, 
  TranslationExercise, 
  MatchingExercise, 
  MatchingPair,
  SentenceTranslationExercise,
  FillInBlanksExercise
} from "@/lib/types"

export default function LessonPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useParams<{ id: string }>()
  const isReviewSession = searchParams.get('review') === 'true'
  const lang = (searchParams.get('lang') as 'it' | 'es' | 'ro') || 'it'
  
  // Fetch lesson data
  const { data: lessonData, isLoading, error: queryError } = useLesson(params.id, lang)
  const prefetchLesson = usePrefetchLesson()

  // Store access
  const { 
    isWordBankEnabled, 
    toggleWordBank, 
    availableSkips, 
    useSkip, 
    gems, 
    spendGems,
    devMode,
    isLoading: isStoreLoading
  } = useUserProgressStore()

  // State
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)
  const [lives, setLives] = useState(3)
  const [error, setError] = useState<string | null>(null)

  // Exercise-specific state
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([])
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null)
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null)
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([])
  const [shuffledAnswers, setShuffledAnswers] = useState<MatchingPair[]>([])
  const [typedAnswer, setTypedAnswer] = useState<string>("")
  const [sentenceAnswerItems, setSentenceAnswerItems] = useState<DraggableWord[]>([])
  const [availableBankItems, setAvailableBankItems] = useState<DraggableWord[]>([])
  const [typingBuffer, setTypingBuffer] = useState<string>("")
  const [filledBlanks, setFilledBlanks] = useState<Array<string | null>>([])
  const [fillBlanksOptions, setFillBlanksOptions] = useState<string[]>([])
  const [nextBlankIndex, setNextBlankIndex] = useState<number | null>(null)
  const [fillBlanksTypingBuffer, setFillBlanksTypingBuffer] = useState<string>("")
  const [lastWordPlacedTime, setLastWordPlacedTime] = useState<number>(0)

  // Get current exercise
  const exercise = lessonData?.exercises[currentExerciseIndex] as Exercise | undefined

  // Custom hooks
  const { playCorrectSound, playIncorrectSound, playFailSound } = useLessonSounds()
  const { timer, lessonTimer, isTimerActive, setLessonTimer, setIsTimerActive } = useLessonTimer(
    lessonData,
    isLoading,
    setError
  )
  const { handleLessonComplete } = useLessonCompletion(lessonData, isReviewSession, searchParams)
  const { trackMistake } = useMistakeTracking()
  const { 
    showExplanation, 
    explanation, 
    isLoadingExplanation, 
    getAIExplanation,
    setShowExplanation,
    setExplanation
  } = useAIExplanation(exercise, selectedAnswer, searchParams)

  // Handlers
  const handleIncorrectAnswer = useCallback(() => {
    if (lessonData && exercise) {
      trackMistake(lessonData.id, exercise.id)
    }
    setLives(prev => {
      const newLives = Math.max(0, prev - 1)
      if (prev > 0 && newLives <= 0) {
        playFailSound()
        setError("Out of lives!")
        setIsTimerActive(false)
      }
      return newLives
    })
  }, [lessonData, exercise, trackMistake, playFailSound])

  const handleAnswerSelect = useCallback((answer: string, currentExercise: MultipleChoiceExercise | TranslationExercise) => {
    if (selectedAnswer) return
    setSelectedAnswer(answer)
    const correct = answer === currentExercise.correctAnswer
    setIsCorrect(correct)
    if (lessonData?.challengeType === 'timed') {
      setIsTimerActive(false)
    }
    if (!correct) {
      playIncorrectSound()
      handleIncorrectAnswer()
    } else {
      playCorrectSound()
    }
  }, [selectedAnswer, handleIncorrectAnswer, playCorrectSound, playIncorrectSound, lessonData])

  const handleContinue = useCallback(() => {
    if (!lessonData) return

    const isLastExercise = currentExerciseIndex >= lessonData.exercises.length - 1

    if (!isLastExercise) {
      setCurrentExerciseIndex(currentExerciseIndex + 1)
      if (lessonData.challengeType === 'timed' && error === null) {
        setIsTimerActive(true)
      }
    } else {
      handleLessonComplete()
    }
  }, [lessonData, currentExerciseIndex, error, handleLessonComplete])

  const handleSkipExercise = useCallback(() => {
    if (selectedAnswer !== null) return
    if (useSkip()) {
      if (lessonData?.challengeType === 'timed') {
        setIsTimerActive(false)
      }
      handleContinue()
    }
  }, [useSkip, handleContinue, selectedAnswer, lessonData])

  const handleSentenceSubmit = useCallback((currentExercise: SentenceTranslationExercise) => {
    if (selectedAnswer) return
    if (lessonData?.challengeType === 'timed') setIsTimerActive(false)
    
    const submittedAnswer = isWordBankEnabled
      ? sentenceAnswerItems.map(item => item.word).join(' ')
      : typedAnswer

    const isAnsCorrect = normalizeString(submittedAnswer) === normalizeString(currentExercise.correctAnswer)
    setIsCorrect(isAnsCorrect)
    setSelectedAnswer(submittedAnswer)
    
    if (!isAnsCorrect) {
      playIncorrectSound()
      handleIncorrectAnswer()
    } else {
      playCorrectSound()
    }
  }, [selectedAnswer, sentenceAnswerItems, typedAnswer, isWordBankEnabled, handleIncorrectAnswer, playCorrectSound, playIncorrectSound, lessonData])

  const handleMatchingSelect = useCallback((id: string, type: 'prompt' | 'answer', currentExercise: MatchingExercise) => {
    if (matchedPairIds.includes(id)) return
    
    let newSelectedPromptId = selectedPromptId
    let newSelectedAnswerId = selectedAnswerId
    
    if (type === 'prompt') {
      if (selectedPromptId === id) {
        setSelectedPromptId(null)
        return
      }
      newSelectedPromptId = id
      setSelectedPromptId(id)
    } else {
      if (selectedAnswerId === id) {
        setSelectedAnswerId(null)
        return
      }
      newSelectedAnswerId = id
      setSelectedAnswerId(id)
    }
    
    if (newSelectedPromptId && newSelectedAnswerId) {
      const prompt = currentExercise.pairs.find(p => p.prompt.id === newSelectedPromptId)?.prompt
      const answer = currentExercise.pairs.find(p => p.answer.id === newSelectedAnswerId)?.answer
      
      if (prompt && answer && prompt.matchId === answer.id && answer.matchId === prompt.id) {
        playCorrectSound()
        setMatchedPairIds(prev => [...prev, newSelectedPromptId!, newSelectedAnswerId!])
        setSelectedPromptId(null)
        setSelectedAnswerId(null)
        
        if (matchedPairIds.length + 2 === currentExercise.pairs.length * 2) {
          setIsCorrect(true)
          setSelectedAnswer("complete")
          if (lessonData?.challengeType === 'timed') setIsTimerActive(false)
        }
      } else {
        playIncorrectSound()
        setIsCorrect(false)
        handleIncorrectAnswer()
        if (lessonData?.challengeType === 'timed') setIsTimerActive(false)
        setTimeout(() => {
          setSelectedPromptId(null)
          setSelectedAnswerId(null)
          setIsCorrect(null)
        }, 800)
      }
    }
  }, [selectedAnswerId, selectedPromptId, matchedPairIds, playCorrectSound, playIncorrectSound, handleIncorrectAnswer, lessonData])

  const handleFillBlanksSubmit = useCallback((currentExercise: FillInBlanksExercise) => {
    if (selectedAnswer || !filledBlanks.every(b => b !== null)) return
    if (lessonData?.challengeType === 'timed') setIsTimerActive(false)

    // Compare each blank individually instead of joining with spaces
    const isAnswerCorrect = filledBlanks.every((blank, index) => {
      // Normalize both strings for comparison (case-insensitive, trim whitespace)
      const userAnswer = blank?.trim().toLowerCase() || ''
      const correctAnswer = currentExercise.correctBlanks[index]?.trim().toLowerCase() || ''
      return userAnswer === correctAnswer
    })
    
    setIsCorrect(isAnswerCorrect)
    // For display purposes, join without spaces between blanks
    setSelectedAnswer(filledBlanks.join(''))

    if (isAnswerCorrect) {
      playCorrectSound()
    } else {
      playIncorrectSound()
      handleIncorrectAnswer()
    }
  }, [selectedAnswer, filledBlanks, lessonData, playCorrectSound, playIncorrectSound, handleIncorrectAnswer])

  const isItemMatched = useCallback((id: string) => matchedPairIds.includes(id), [matchedPairIds])

  const handleFillBlankOptionClick = useCallback((option: string, optionIndex: number) => {
    if (nextBlankIndex === null || filledBlanks[nextBlankIndex] !== null) return
    
    const newFilledBlanks = [...filledBlanks]
    newFilledBlanks[nextBlankIndex] = option
    setFilledBlanks(newFilledBlanks)
    setFillBlanksOptions(prev => prev.filter((_, i) => i !== optionIndex))
    
    const nextEmpty = newFilledBlanks.findIndex((val, idx) => val === null && idx > nextBlankIndex)
    setNextBlankIndex(nextEmpty !== -1 ? nextEmpty : newFilledBlanks.findIndex(val => val === null))
    
    // Don't auto-submit when all blanks are filled - user should click Check Answer
  }, [nextBlankIndex, filledBlanks, exercise, playCorrectSound, playIncorrectSound, handleIncorrectAnswer, lessonData])

  const handleRemoveFromBlank = useCallback((blankIndex: number) => {
    const wordToRemove = filledBlanks[blankIndex]
    if (!wordToRemove || selectedAnswer !== null) return
    
    const newFilledBlanks = [...filledBlanks]
    newFilledBlanks[blankIndex] = null
    setFilledBlanks(newFilledBlanks)
    setFillBlanksOptions(prev => shuffleArray([...prev, wordToRemove]))
    setNextBlankIndex(blankIndex)
  }, [filledBlanks, selectedAnswer])

  const handleBankItemClick = useCallback((itemId: UniqueIdentifier) => {
    if (selectedAnswer !== null) return
    
    const itemToMove = availableBankItems.find(item => item.id === itemId)
    if (!itemToMove) return
    
    setAvailableBankItems(prev => prev.filter(item => item.id !== itemId))
    setSentenceAnswerItems(prev => [...prev, itemToMove])
    setTypingBuffer("")
  }, [availableBankItems, selectedAnswer])

  const handleAddTime = useCallback(() => {
    if (spendGems(TIME_EXTENSION_COST)) {
      setLessonTimer(prev => (prev !== null ? prev + TIME_EXTENSION_SECONDS : TIME_EXTENSION_SECONDS))
      setError(null)
      setIsTimerActive(true)
    }
  }, [spendGems])

  // Keyboard handler
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!exercise) return

      if (selectedAnswer !== null && event.key === 'Enter' && lives > 0) {
        handleContinue()
        return
      }
      if (selectedAnswer !== null) return

      switch (exercise.type) {
        case 'multipleChoice':
        case 'translation':
          const num = parseInt(event.key)
          if (!isNaN(num) && num >= 1 && num <= shuffledOptions.length) {
            const selectedOption = shuffledOptions[num - 1]
            handleAnswerSelect(selectedOption, exercise as MultipleChoiceExercise | TranslationExercise)
          }
          break

        case 'sentenceTranslation':
          if (isWordBankEnabled) {
            if (event.key === 'Enter' && sentenceAnswerItems.length > 0 && selectedAnswer === null) {
              event.preventDefault()
              handleSentenceSubmit(exercise as SentenceTranslationExercise)
              setTypingBuffer("")
              return
            }
            if (event.key === 'Backspace' && sentenceAnswerItems.length > 0) {
              event.preventDefault()
              // If there's a typing buffer, just clear it
              if (typingBuffer.length > 0) {
                setTypingBuffer("")
              } else {
                // Otherwise, remove the last word from the sentence
                const lastItem = sentenceAnswerItems[sentenceAnswerItems.length - 1]
                if (lastItem) {
                  setSentenceAnswerItems(prev => prev.slice(0, -1))
                  setAvailableBankItems(prev => [...prev, lastItem])
                }
              }
            } else if (event.key.length === 1 && /[a-zA-Z]/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
              event.preventDefault()
              
              // Add cooldown check (300ms between word placements)
              const now = Date.now()
              if (now - lastWordPlacedTime < 300) {
                return
              }
              
              const newBuffer = (typingBuffer + event.key).toLowerCase()
              setTypingBuffer(newBuffer)

              const potentialMatches = availableBankItems.filter(item =>
                item.word.toLowerCase().startsWith(newBuffer)
              )

              if (potentialMatches.length === 1) {
                const itemToMove = potentialMatches[0]
                setAvailableBankItems(prev => prev.filter(item => item.id !== itemToMove.id))
                setSentenceAnswerItems(prev => [...prev, itemToMove])
                setTypingBuffer("")
                setLastWordPlacedTime(now)
              } else if (potentialMatches.length > 1) {
                // Check if all matches are the same word
                const firstWord = potentialMatches[0].word.toLowerCase()
                const allSameWord = potentialMatches.every(item => item.word.toLowerCase() === firstWord)
                
                // If the typed buffer exactly matches the word and all matches are the same, select the first one
                if (allSameWord && newBuffer === firstWord) {
                  const itemToMove = potentialMatches[0]
                  setAvailableBankItems(prev => prev.filter(item => item.id !== itemToMove.id))
                  setSentenceAnswerItems(prev => [...prev, itemToMove])
                  setTypingBuffer("")
                  setLastWordPlacedTime(now)
                }
              } else if (potentialMatches.length === 0) {
                setTypingBuffer("")
              }
            }
          }
          break

        case 'fillInBlanks':
          if (event.key.length === 1 && /[a-zA-Z]/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
            event.preventDefault()
            
            // Add cooldown check (300ms between word placements)
            const now = Date.now()
            if (now - lastWordPlacedTime < 300) {
              return
            }
            
            const newBuffer = (fillBlanksTypingBuffer + event.key).toLowerCase()
            setFillBlanksTypingBuffer(newBuffer)

              const potentialMatches = fillBlanksOptions.filter(option =>
                option.toLowerCase().startsWith(newBuffer)
              )

              if (potentialMatches.length === 1) {
                const matchedOption = potentialMatches[0]
                const optionIndex = fillBlanksOptions.indexOf(matchedOption)
                handleFillBlankOptionClick(matchedOption, optionIndex)
                setFillBlanksTypingBuffer("")
                setLastWordPlacedTime(now)
              } else if (potentialMatches.length > 1) {
                // Check if all matches are the same word
                const firstWord = potentialMatches[0].toLowerCase()
                const allSameWord = potentialMatches.every(option => option.toLowerCase() === firstWord)
                
                // If the typed buffer exactly matches the word and all matches are the same, select the first one
                if (allSameWord && newBuffer === firstWord) {
                  const matchedOption = potentialMatches[0]
                  const optionIndex = fillBlanksOptions.indexOf(matchedOption)
                  handleFillBlankOptionClick(matchedOption, optionIndex)
                  setFillBlanksTypingBuffer("")
                  setLastWordPlacedTime(now)
                }
              } else if (potentialMatches.length === 0) {
                setFillBlanksTypingBuffer("")
              }
          } else if (event.key === 'Backspace') {
            event.preventDefault()
            // If there's a typing buffer, just clear it
            if (fillBlanksTypingBuffer.length > 0) {
              setFillBlanksTypingBuffer("")
            } else {
              // Otherwise, remove the last filled blank
              const lastFilledIndex = filledBlanks.map((blank, index) => blank !== null ? index : -1)
                .filter(index => index !== -1)
                .pop()
              
              if (lastFilledIndex !== undefined) {
                handleRemoveFromBlank(lastFilledIndex)
              }
            }
          } else if (event.key === 'Enter' && filledBlanks.every(b => b !== null) && selectedAnswer === null) {
            event.preventDefault()
            handleFillBlanksSubmit(exercise as FillInBlanksExercise)
            setFillBlanksTypingBuffer("")
          }
          break

        case 'matching':
          const matchNum = parseInt(event.key)
          const matchExercise = exercise as MatchingExercise
          if (!isNaN(matchNum) && matchNum >= 1 && matchNum <= matchExercise.pairs.length) {
            event.preventDefault()
            const targetIndex = matchNum - 1

            if (selectedPromptId === null && selectedAnswerId === null) {
              const promptToSelect = matchExercise.pairs[targetIndex]?.prompt
              if (promptToSelect && !isItemMatched(promptToSelect.id)) {
                handleMatchingSelect(promptToSelect.id, 'prompt', matchExercise)
              }
            } else if (selectedPromptId !== null) {
              const answerToSelect = shuffledAnswers[targetIndex]
              if (answerToSelect && !isItemMatched(answerToSelect.id)) {
                handleMatchingSelect(answerToSelect.id, 'answer', matchExercise)
              }
            } else if (selectedAnswerId !== null) {
              const promptToSelect = matchExercise.pairs[targetIndex]?.prompt
              if (promptToSelect && !isItemMatched(promptToSelect.id)) {
                handleMatchingSelect(promptToSelect.id, 'prompt', matchExercise)
              }
            }
          }
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    selectedAnswer, exercise, shuffledOptions, lives, handleAnswerSelect, handleContinue,
    sentenceAnswerItems, isWordBankEnabled, availableBankItems, typingBuffer,
    filledBlanks, fillBlanksOptions, fillBlanksTypingBuffer, handleFillBlankOptionClick,
    handleFillBlanksSubmit, shuffledAnswers, selectedPromptId, selectedAnswerId,
    isItemMatched, handleMatchingSelect, handleSentenceSubmit
  ])

  // Initialize lesson
  useEffect(() => {
    const initializeLesson = async () => {
      if (lessonData) {
        // Refresh store data to ensure we have the latest progress
        const store = useUserProgressStore.getState()
        await store.loadInitialData()
        
        // Get fresh state after refresh
        const freshState = useUserProgressStore.getState()
        const relevantUnlockedLessons = lang === 'it' ? freshState.unlockedLessons_it : 
                                         lang === 'es' ? freshState.unlockedLessons_es : 
                                         freshState.unlockedLessons_ro

        if (isLessonAccessible(lessonData.id, relevantUnlockedLessons, freshState.devMode)) {
          if (lessonData.challengeType === 'timed' && lessonData.timeLimitSeconds) {
            setLessonTimer(lessonData.timeLimitSeconds)
            setIsTimerActive(true)
          }
        } else {
          setError("Lesson is locked. Complete previous lessons first.")
        }
      } else if (queryError) {
        setError("Could not load lesson data.")
      }
    }
    
    initializeLesson()
  }, [lessonData, queryError, lang])

  // Prepare exercise data
  useEffect(() => {
    if (!lessonData || !exercise) return

    // Reset state
    setSelectedAnswer(null)
    setSentenceAnswerItems([])
    setAvailableBankItems([])
    setFilledBlanks([])
    setFillBlanksOptions([])
    setNextBlankIndex(null)
    setFillBlanksTypingBuffer("")
    setSelectedPromptId(null)
    setSelectedAnswerId(null)
    setMatchedPairIds([])
    setShuffledAnswers([])
    setShowExplanation(false)
    setExplanation('')

    // Setup based on exercise type
    if (exercise.type === "matching") {
      const matchingExercise = exercise as MatchingExercise
      if (matchingExercise.pairs && Array.isArray(matchingExercise.pairs) && matchingExercise.pairs.length > 0) {
        const answers = matchingExercise.pairs.map(pair => pair.answer)
        setShuffledAnswers(shuffleArray(answers))
      }
    } else if (exercise.type === "multipleChoice" || exercise.type === "translation") {
      const mcExercise = exercise as MultipleChoiceExercise | TranslationExercise
      if (mcExercise.options && Array.isArray(mcExercise.options)) {
        setShuffledOptions(shuffleArray([...mcExercise.options]))
      }
    } else if (exercise.type === "sentenceTranslation") {
      const sentenceExercise = exercise as SentenceTranslationExercise
      if (sentenceExercise.correctAnswer) {
        const words = sentenceExercise.correctAnswer.split(' ').filter(Boolean)
        
        // Add distractor words based on the language direction
        const distractors: string[] = []
        if (sentenceExercise.direction === 'en-it') {
          // Italian distractors
          distractors.push('il', 'la', 'un', 'molto', 'anche', 'con', 'per', 'ma', 'non')
        } else {
          // English distractors
          distractors.push('the', 'an', 'very', 'also', 'with', 'for', 'but', 'not')
        }
        
        // Filter out distractors that are already in the correct answer
        const filteredDistractors = distractors.filter(d => 
          !words.some(w => w.toLowerCase() === d.toLowerCase())
        )
        
        // Take 2-4 random distractors
        const numDistractors = Math.floor(Math.random() * 3) + 2
        const selectedDistractors = shuffleArray(filteredDistractors).slice(0, numDistractors)
        
        // Combine correct words with distractors
        const allWords = [...words, ...selectedDistractors]
        const initialBank = allWords.map(word => ({ id: uuidv4(), word }))
        
        setAvailableBankItems(shuffleArray(initialBank))
        setSentenceAnswerItems([])
      }
    } else if (exercise.type === "fillInBlanks") {
      const blanksExercise = exercise as FillInBlanksExercise
      if (blanksExercise.correctBlanks && blanksExercise.bankOptions) {
        const numberOfBlanks = blanksExercise.correctBlanks.length
        setFilledBlanks(Array(numberOfBlanks).fill(null))
        setNextBlankIndex(0)
        setFillBlanksOptions(shuffleArray([...blanksExercise.bankOptions]))
      }
    }
  }, [currentExerciseIndex, lessonData, exercise])

  // Render logic
  if (isLoading || isStoreLoading) return <div className="flex justify-center items-center min-h-screen">Loading...</div>
  
  if (error) {
    if (error === "Time's Up!") {
      return (
        <TimedFailureScreen 
          currentGems={gems} 
          onAddTime={handleAddTime}
          timeExtensionSeconds={TIME_EXTENSION_SECONDS}
          timeExtensionCost={TIME_EXTENSION_COST}
        />
      )
    }
    return (
      <div className="flex flex-col justify-center items-center min-h-screen text-destructive">
        <p className="text-2xl font-bold mb-4">{error}</p>
        <Link href="/"><Button variant="outline" className="mt-4">Go Back Home</Button></Link>
      </div>
    )
  }
  
  if (!lessonData || !exercise) {
    return <div className="flex justify-center items-center min-h-screen">Lesson data could not be loaded.</div>
  }

  const progress = ((currentExerciseIndex + 1) / lessonData.exercises.length) * 100
  const isTimedChallenge = lessonData.challengeType === 'timed'

  return (
    <div className="min-h-screen bg-background text-foreground">
      <LessonHeader
        progress={progress}
        lives={lives}
        timer={timer}
        lessonTimer={lessonTimer}
        isTimedChallenge={isTimedChallenge}
        availableSkips={availableSkips}
        selectedAnswer={selectedAnswer}
        onSkipExercise={handleSkipExercise}
      />

      <main className="container mx-auto p-3 sm:p-4 max-w-3xl flex-grow flex flex-col relative">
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
                {/* Multiple Choice */}
                {exercise?.type === "multipleChoice" && (
                  <MultipleChoiceRenderer
                    exercise={exercise as MultipleChoiceExercise}
                    shuffledOptions={shuffledOptions}
                    selectedAnswer={selectedAnswer}
                    isCorrect={isCorrect}
                    handleAnswerSelect={handleAnswerSelect}
                    lives={lives}
                  />
                )}

                {/* Translation */}
                {exercise?.type === "translation" && (
                  <TranslationRenderer
                    exercise={exercise as TranslationExercise}
                    shuffledOptions={shuffledOptions}
                    selectedAnswer={selectedAnswer}
                    isCorrect={isCorrect}
                    handleAnswerSelect={handleAnswerSelect}
                    lives={lives}
                  />
                )}

                {/* Matching */}
                {exercise?.type === "matching" && (
                  <MatchingRenderer
                    exercise={exercise as MatchingExercise}
                    shuffledAnswers={shuffledAnswers}
                    selectedPromptId={selectedPromptId}
                    selectedAnswerId={selectedAnswerId}
                    isItemMatched={isItemMatched}
                    handleMatchingSelect={handleMatchingSelect}
                    lives={lives}
                  />
                )}

                {/* Sentence Translation */}
                {exercise?.type === 'sentenceTranslation' && (
                  <SentenceTranslationRenderer
                    exercise={exercise as SentenceTranslationExercise}
                    isWordBankEnabled={isWordBankEnabled}
                    toggleWordBank={toggleWordBank}
                    sentenceAnswerItems={sentenceAnswerItems}
                    availableBankItems={availableBankItems}
                    typedAnswer={typedAnswer}
                    setTypedAnswer={setTypedAnswer}
                    handleSentenceSubmit={handleSentenceSubmit}
                    handleBankItemClick={handleBankItemClick}
                    selectedAnswer={selectedAnswer}
                    isCorrect={isCorrect}
                    lives={lives}
                    typingBuffer={typingBuffer}
                    setSentenceAnswerItems={setSentenceAnswerItems}
                    setAvailableBankItems={setAvailableBankItems}
                  />
                )}

                {/* Fill in the Blanks */}
                {exercise?.type === 'fillInBlanks' && (
                  <FillBlanksRenderer
                    exercise={exercise as FillInBlanksExercise}
                    filledBlanks={filledBlanks}
                    fillBlanksOptions={fillBlanksOptions}
                    nextBlankIndex={nextBlankIndex}
                    selectedAnswer={selectedAnswer}
                    handleFillBlankOptionClick={handleFillBlankOptionClick}
                    handleRemoveFromBlank={handleRemoveFromBlank}
                    handleFillBlanksSubmit={handleFillBlanksSubmit}
                    lives={lives}
                    fillBlanksTypingBuffer={fillBlanksTypingBuffer}
                    lang={lang}
                  />
                )}

                {/* New Exercise Types */}
                {exercise?.type === 'errorCorrection' && (
                  <ErrorCorrectionExerciseComponent
                    exercise={exercise as any}
                    onComplete={(correct: boolean) => {
                      setIsCorrect(correct)
                      setSelectedAnswer("completed")
                      if (correct) {
                        playCorrectSound()
                      } else {
                        playIncorrectSound()
                        handleIncorrectAnswer()
                      }
                    }}
                    disabled={lives <= 0}
                  />
                )}

                {exercise?.type === 'verbConjugation' && (
                  <VerbConjugationExerciseComponent
                    exercise={exercise as any}
                    onComplete={(correct: boolean) => {
                      setIsCorrect(correct)
                      setSelectedAnswer("completed")
                      if (correct) {
                        playCorrectSound()
                      } else {
                        playIncorrectSound()
                        handleIncorrectAnswer()
                      }
                    }}
                    disabled={lives <= 0}
                  />
                )}

                {exercise?.type === 'sentenceScramble' && (
                  <SentenceScrambleExerciseComponent
                    exercise={exercise as any}
                    onComplete={(correct: boolean) => {
                      setIsCorrect(correct)
                      setSelectedAnswer("completed")
                      if (correct) {
                        playCorrectSound()
                      } else {
                        playIncorrectSound()
                        handleIncorrectAnswer()
                      }
                    }}
                    disabled={lives <= 0}
                  />
                )}

                {exercise?.type === 'contextClues' && (
                  <ContextCluesExerciseComponent
                    exercise={exercise as any}
                    onComplete={(correct: boolean) => {
                      setIsCorrect(correct)
                      setSelectedAnswer("completed")
                      if (correct) {
                        playCorrectSound()
                      } else {
                        playIncorrectSound()
                        handleIncorrectAnswer()
                      }
                    }}
                    disabled={lives <= 0}
                  />
                )}

                {exercise?.type === 'culturalQuiz' && (
                  <CulturalQuizExerciseComponent
                    exercise={exercise as any}
                    onComplete={(correct: boolean) => {
                      setIsCorrect(correct)
                      setSelectedAnswer("completed")
                      if (correct) {
                        playCorrectSound()
                      } else {
                        playIncorrectSound()
                        handleIncorrectAnswer()
                      }
                    }}
                    disabled={lives <= 0}
                  />
                )}

                {exercise?.type === 'timedWordAssociation' && (
                  <TimedWordAssociationExerciseComponent
                    exercise={exercise as any}
                    onComplete={(correct: boolean) => {
                      setIsCorrect(correct)
                      setSelectedAnswer("completed")
                      if (correct) {
                        playCorrectSound()
                      } else {
                        playIncorrectSound()
                        handleIncorrectAnswer()
                      }
                    }}
                    disabled={lives <= 0}
                  />
                )}

                {/* AI Exercises */}
                {(exercise?.type === 'aiConversation' || exercise?.type === 'aiGrammarCheck' || exercise?.type === 'aiPronunciation') &&
                  renderAIExercise({
                    exercise: exercise as any,
                    onComplete: (correct: boolean) => {
                      setIsCorrect(correct)
                      setSelectedAnswer("completed")
                      if (correct) {
                        playCorrectSound()
                      } else {
                        playIncorrectSound()
                        handleIncorrectAnswer()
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

        {/* Answer Feedback */}
        <AnimatePresence>
          {selectedAnswer !== null && (
            <AnswerFeedback
              isCorrect={isCorrect}
              exercise={exercise}
              selectedAnswer={selectedAnswer}
              lives={lives}
              showExplanation={showExplanation}
              explanation={explanation}
              isLoadingExplanation={isLoadingExplanation}
              handleContinue={handleContinue}
              getAIExplanation={getAIExplanation}
              renderHighlightedExplanation={renderHighlightedExplanation}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
