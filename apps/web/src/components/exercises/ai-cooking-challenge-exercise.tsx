'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChefHat, Clock, CheckCircle, XCircle, Lightbulb, Trophy, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { aiExerciseClient } from '@/lib/ai-exercise-client';
import { useSettingsStore } from '@/store/settings';
import { useSavedContent } from '@/hooks/use-saved-content-query';
import { useCookingSaver } from '@/hooks/use-exercise-content-saver';
import { CONTENT_TYPES } from '@/types/saved-content';
import { toast } from 'sonner';
import { LanguageCode, getLanguageName } from '@/lib/languages';
import { formatTime } from '@repo/utils';

interface CookingStep {
  id: string;
  instruction: string;
  translation?: string;
  expectedActions: string[];
  completed: boolean;
  timeLimit?: number; // seconds
}

interface Ingredient {
  name: string;
  amount: string;
  used: boolean;
}

interface AICookingChallengeExerciseProps {
  exercise: {
    id: string;
    type: 'aiCookingChallenge';
    question: string;
    targetLanguage: LanguageCode;
    dishName: string;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    timeLimit: number; // total time in minutes
  };
  onComplete: (correct: boolean) => void;
  onSkip: () => void;
}

export default function AICookingChallengeExercise({
  exercise,
  onComplete,
  onSkip
}: AICookingChallengeExerciseProps) {
  const [gameState, setGameState] = useState<'setup' | 'cooking' | 'complete'>('setup');
  const [recipe, setRecipe] = useState<{
    ingredients: Ingredient[];
    steps: CookingStep[];
    description: string;
  } | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [userAction, setUserAction] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hint, setHint] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [stepTimeRemaining, setStepTimeRemaining] = useState(0);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [startTime, setStartTime] = useState<number>(Date.now());

  const { 
    aiProvider 
  } = useSettingsStore();

  const { saveCookingChallenge, isSaved, isSaving } = useCookingSaver();

  // Initialize the recipe
  useEffect(() => {
    if (gameState === 'setup') {
      setStartTime(Date.now());
      generateRecipe();
    }
  }, [gameState]);

  const handleSaveRecipe = async () => {
    if (isSaved || gameState !== 'complete' || !recipe) return;

    const completionTime = Math.floor((Date.now() - startTime) / 1000); // in seconds
    
    await saveCookingChallenge({
      dishName: exercise.dishName,
      recipe,
      performance: {
        finalScore: calculateFinalScore(),
        mistakes,
        stepsCompleted: recipe.steps.filter(s => s.completed).length,
        totalSteps: recipe.steps.length,
        completionTime
      },
      targetLanguage: exercise.targetLanguage,
      difficulty: exercise.difficulty
    });
  };

  // Timer effects
  useEffect(() => {
    if (gameState === 'cooking' && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            setGameState('complete');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameState, timeRemaining]);

  useEffect(() => {
    if (gameState === 'cooking' && stepTimeRemaining > 0) {
      const timer = setInterval(() => {
        setStepTimeRemaining(prev => {
          if (prev <= 1) {
            // Auto-advance step if time runs out
            handleStepTimeout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameState, stepTimeRemaining]);

  const generateRecipe = async () => {
    setIsLoading(true);
    try {
      const recipeData = await aiExerciseClient.generateRecipe({
        dishName: exercise.dishName,
        difficulty: exercise.difficulty,
        language: exercise.targetLanguage,
        provider: aiProvider
      });
      
      setRecipe({
        description: recipeData.description,
        ingredients: recipeData.ingredients.map((ing: any) => ({ ...ing, used: false })),
        steps: recipeData.steps.map((step: any, index: number) => ({
          id: `step-${index}`,
          instruction: step.instruction,
          translation: step.translation,
          expectedActions: step.expectedActions,
          completed: false,
          timeLimit: step.timeLimit || 60
        }))
      });
      
      setTimeRemaining(exercise.timeLimit * 60); // Convert minutes to seconds
      setGameState('cooking');
      
      // Set initial step timer
      if (recipeData.steps.length > 0) {
        setStepTimeRemaining(recipeData.steps[0].timeLimit || 60);
      }
    } catch (error) {
      console.error('Error generating recipe:', error);
      // Generic fallback recipe
      setRecipe({
        description: 'A simple pasta dish',
        ingredients: [
          { name: 'pasta', amount: '200g', used: false },
          { name: 'tomatoes', amount: '400g', used: false }
        ],
        steps: [
          {
            id: 'step-1',
            instruction: 'Put water to boil',
            translation: 'Put water to boil',
            expectedActions: ['boil', 'water'],
            completed: false,
            timeLimit: 60
          }
        ]
      });
      setTimeRemaining(exercise.timeLimit * 60);
      setGameState('cooking');
      setStepTimeRemaining(60);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStepTimeout = () => {
    setMistakes(prev => prev + 1);
    nextStep();
  };

  const submitAction = async () => {
    if (!userAction.trim() || !recipe || isLoading) return;

    setIsLoading(true);
    try {
      const currentStep = recipe.steps[currentStepIndex];
      
      const result = await aiExerciseClient.evaluateCookingAction({
        instruction: currentStep.instruction,
        expectedActions: currentStep.expectedActions,
        userAction,
        language: exercise.targetLanguage,
        provider: aiProvider
      });
      
      if (result.isCorrect) {
        setScore(prev => prev + 10);
        // Mark ingredients as used if mentioned
        setRecipe(prev => prev ? {
          ...prev,
          ingredients: prev.ingredients.map(ing => 
            userAction.toLowerCase().includes(ing.name.toLowerCase()) 
              ? { ...ing, used: true } 
              : ing
          )
        } : null);
        nextStep();
      } else {
        setMistakes(prev => prev + 1);
        // Show feedback but don't advance
      }
      
      setUserAction('');
    } catch (error) {
      console.error('Error evaluating action:', error);
      // Give benefit of doubt
      setScore(prev => prev + 5);
      nextStep();
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    if (!recipe) return;
    
    // Mark current step as completed
    setRecipe(prev => prev ? {
      ...prev,
      steps: prev.steps.map((step, index) => 
        index === currentStepIndex ? { ...step, completed: true } : step
      )
    } : null);

    if (currentStepIndex < recipe.steps.length - 1) {
      const nextIndex = currentStepIndex + 1;
      setCurrentStepIndex(nextIndex);
      setStepTimeRemaining(recipe.steps[nextIndex].timeLimit || 60);
      setShowHint(false);
    } else {
      // Recipe complete
      setGameState('complete');
    }
  };

  const getHint = async () => {
    if (showHint || !recipe) return;
    
    setIsLoading(true);
    try {
      const currentStep = recipe.steps[currentStepIndex];
      
      const generatedHint = await aiExerciseClient.getCookingHint({
        instruction: currentStep.instruction,
        expectedActions: currentStep.expectedActions,
        language: exercise.targetLanguage,
        provider: aiProvider
      });
      
      setHint(generatedHint);
      setShowHint(true);
    } catch (error) {
      console.error('Error generating hint:', error);
      setHint('Think about what you need to do in the kitchen.');
      setShowHint(true);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateFinalScore = () => {
    const baseScore = score;
    const timeBonus = Math.max(0, timeRemaining * 0.1);
    const mistakePenalty = mistakes * 5;
    return Math.max(0, Math.round(baseScore + timeBonus - mistakePenalty));
  };

  if (gameState === 'setup') {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center space-y-4">
              <motion.div className="relative">
                <motion.div
                  animate={{ 
                    rotate: [0, 10, -10, 0],
                  }}
                  transition={{ 
                    duration: 1,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="relative"
                >
                  <ChefHat className="h-12 w-12 mx-auto text-primary" />
                </motion.div>
                <motion.div
                  className="absolute -bottom-2 left-1/2 transform -translate-x-1/2"
                  animate={{ 
                    scale: [0, 1, 0],
                    opacity: [0, 1, 0]
                  }}
                  transition={{ 
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeOut"
                  }}
                >
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-orange-400 rounded-full" />
                    <div className="w-1 h-1 bg-red-400 rounded-full" />
                    <div className="w-1 h-1 bg-yellow-400 rounded-full" />
                  </div>
                </motion.div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <p className="text-lg font-medium">Preparing your cooking challenge...</p>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <motion.span
                    className="text-sm text-muted-foreground"
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay: 0 }}
                  >
                    🥘
                  </motion.span>
                  <motion.span
                    className="text-sm text-muted-foreground"
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
                  >
                    👨‍🍳
                  </motion.span>
                  <motion.span
                    className="text-sm text-muted-foreground"
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay: 1 }}
                  >
                    🍝
                  </motion.span>
                </div>
              </motion.div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!recipe) return null;

  const currentStep = recipe.steps[currentStepIndex];

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-4">
          <ChefHat className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">{exercise.question}</h3>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <Badge variant="outline">{exercise.dishName}</Badge>
          <Badge variant="secondary">{exercise.difficulty}</Badge>
          <Badge variant="outline" className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTime(timeRemaining)}
          </Badge>
        </div>

        {/* Recipe Description */}
        <div className="bg-muted/50 rounded-lg p-4 mb-4">
          <h4 className="font-medium mb-2">Today's Dish</h4>
          <p className="text-sm">{recipe.description}</p>
        </div>

        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Progress</span>
            <span className="text-sm text-muted-foreground">
              Step {currentStepIndex + 1} of {recipe.steps.length}
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentStepIndex + 1) / recipe.steps.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Ingredients */}
        <div className="mb-4">
          <h4 className="font-medium mb-2">Ingredients</h4>
          <div className="grid grid-cols-2 gap-2">
            {recipe.ingredients.map((ingredient, index) => (
              <div 
                key={index} 
                className={`p-2 rounded text-sm border ${
                  ingredient.used 
                    ? 'bg-green-500/10 border-green-500/20 text-green-700 dark:text-green-400' 
                    : 'bg-muted/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  {ingredient.used && <CheckCircle className="h-3 w-3 text-green-500" />}
                  <span className={ingredient.used ? 'line-through' : ''}>
                    {ingredient.amount} {ingredient.name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {gameState === 'cooking' && currentStep && (
          <>
            {/* Current Step */}
            <motion.div
              key={currentStepIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="border rounded-lg p-4 mb-4"
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium">Step {currentStepIndex + 1}</h4>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTime(stepTimeRemaining)}
                  </Badge>
                </div>
              </div>
              
              <p className="text-sm mb-3">{currentStep.instruction}</p>
              
              {currentStep.translation && (
                <div>
                  <button
                    onClick={() => setShowTranslation(!showTranslation)}
                    className="text-xs text-muted-foreground hover:text-foreground mb-2"
                  >
                    {showTranslation ? 'Hide' : 'Show'} translation
                  </button>
                  {showTranslation && (
                    <p className="text-xs text-muted-foreground italic">
                      {currentStep.translation}
                    </p>
                  )}
                </div>
              )}
            </motion.div>

            {/* Hint */}
            {showHint && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mb-4"
              >
                <div className="flex items-start gap-2">
                  <Lightbulb className="h-4 w-4 text-blue-500 mt-0.5" />
                  <p className="text-sm">{hint}</p>
                </div>
              </motion.div>
            )}

            {/* Action Input */}
            <div className="mb-4">
              <p className="text-sm font-medium mb-2">What do you do?</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={userAction}
                  onChange={(e) => setUserAction(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && submitAction()}
                  placeholder={`Describe your action in ${getLanguageName(exercise.targetLanguage)}...`}
                  className="flex-1 px-3 py-2 border rounded-md bg-background text-sm"
                  disabled={isLoading}
                />
                <Button 
                  onClick={submitAction} 
                  disabled={!userAction.trim() || isLoading}
                  size="sm"
                >
                  Cook!
                </Button>
              </div>
            </div>
          </>
        )}

        {/* Game Complete */}
        {gameState === 'complete' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6"
          >
            <Trophy className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
            <h4 className="text-lg font-semibold mb-2">Cooking Complete!</h4>
            <div className="space-y-2 mb-4">
              <p className="text-sm">Final Score: {calculateFinalScore()}</p>
              <p className="text-sm text-muted-foreground">
                Steps completed: {recipe.steps.filter(s => s.completed).length}/{recipe.steps.length}
              </p>
              <p className="text-sm text-muted-foreground">
                Mistakes: {mistakes}
              </p>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Congratulations! You've cooked a delicious dish!
            </p>
            <Button 
              onClick={handleSaveRecipe} 
              variant="outline"
              disabled={isSaving || isSaved}
            >
              <Save className="h-4 w-4 mr-2" />
              {isSaved ? 'Saved!' : 'Save Recipe'}
            </Button>
          </motion.div>
        )}

        {/* Action buttons */}
        <div className="flex justify-between mt-6">
          <div className="flex gap-2">
            <Button onClick={onSkip} variant="ghost">
              Skip
            </Button>
            {!showHint && gameState === 'cooking' && (
              <Button onClick={getHint} variant="outline" disabled={isLoading}>
                <Lightbulb className="h-4 w-4 mr-2" />
                Get Hint
              </Button>
            )}
          </div>
          <div className="flex items-center gap-4">
            {gameState === 'cooking' && (
              <div className="text-sm text-muted-foreground">
                Score: {score} | Mistakes: {mistakes}
              </div>
            )}
            {gameState === 'complete' && (
              <Button onClick={() => onComplete(true)}>
                Continue
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
