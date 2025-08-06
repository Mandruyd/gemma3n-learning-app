'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, ChevronRight, RotateCcw, Star, Volume2, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettingsStore } from '@/store/settings';
import { useSavedContent } from '@/hooks/use-saved-content-query';
import { CONTENT_TYPES } from '@/types/saved-content';
import { toast } from 'sonner';
import { useStoryAdventure } from '@/hooks/use-ai-exercise-query';
import { LanguageCode } from '@/lib/languages';

interface StoryChoice {
  id: string;
  text: string;
  difficulty: 'easy' | 'medium' | 'hard';
  contentId?: string;
}

interface StorySegment {
  id: string;
  text: string;
  translation?: string;
  choices: StoryChoice[];
  isEnding?: boolean;
  contentId?: string;
}

interface AIStoryAdventureExerciseProps {
  exercise: {
    id: string;
    type: 'aiStoryAdventure';
    question: string;
    targetLanguage: LanguageCode;
    theme: string;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    minChoices: number;
  };
  onComplete: (correct: boolean) => void;
  onSkip: () => void;
}

export default function AIStoryAdventureExercise({
  exercise,
  onComplete,
  onSkip
}: AIStoryAdventureExerciseProps) {
  const [currentStory, setCurrentStory] = useState<StorySegment | null>(null);
  const [storyHistory, setStoryHistory] = useState<StorySegment[]>([]);
  const [choicesMade, setChoicesMade] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [gameComplete, setGameComplete] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [startTime, setStartTime] = useState<number>(Date.now());

  const { 
    aiProvider,
    selectedModel,
    speechProvider, 
    openaiVoice, 
    lmntVoice, 
    elevenLabsVoice 
  } = useSettingsStore();

  const { saveContent, isSaving } = useSavedContent();
  const { initializeStory, continueStory, isLoading } = useStoryAdventure();

  // Initialize the story
  useEffect(() => {
    setStartTime(Date.now());
    generateInitialStory();
  }, []);

  const handleSaveStory = async () => {
    if (isSaved || !gameComplete) return;

    try {
      const completionTime = Math.floor((Date.now() - startTime) / 1000); // in seconds
      
      // Generate a title from the theme and first segment
      const title = `${exercise.theme} Adventure - ${new Date().toLocaleDateString()}`;
      
      const content = {
        title,
        theme: exercise.theme,
        storyHistory,
        choicesMade,
        finalScore,
        completionTime
      };
      
      const metadata = {
        language: exercise.targetLanguage,
        difficulty: exercise.difficulty,
        theme: exercise.theme,
        choicesMade,
        finalScore
      };
      
      await saveContent({
        contentType: CONTENT_TYPES.STORY_ADVENTURE,
        title,
        content,
        metadata,
        tags: [exercise.theme, exercise.difficulty, 'adventure']
      });
      
      setIsSaved(true);
      toast.success('Adventure saved to your library!');
    } catch (error) {
      console.error('Failed to save story adventure:', error);
      toast.error('Failed to save adventure');
    }
  };

  const generateInitialStory = async () => {
    initializeStory(
      {
        theme: exercise.theme,
        difficulty: exercise.difficulty,
        language: exercise.targetLanguage,
        provider: aiProvider
      },
      {
        onSuccess: (storyData) => {
          const initialSegment: StorySegment = {
            id: 'start',
            text: storyData.storyText,
            translation: storyData.translation,
            choices: storyData.choices,
            contentId: storyData.contentId
          };
          
          setCurrentStory(initialSegment);
          setStoryHistory([initialSegment]);
        },
        onError: (error) => {
          console.error('Error generating initial story:', error);
          // Generic fallback story
          setCurrentStory({
            id: 'start',
            text: 'You find yourself at the beginning of an adventure...',
            translation: 'You find yourself at the beginning of an adventure...',
            choices: [
              { id: 'explore', text: 'Explore', difficulty: 'easy' as const },
              { id: 'investigate', text: 'Investigate', difficulty: 'medium' as const },
              { id: 'challenge', text: 'Take on a challenge', difficulty: 'hard' as const }
            ]
          });
        }
      }
    );
  };

  const makeChoice = async (choice: StoryChoice) => {
    if (isLoading || gameComplete) return;

    setChoicesMade(prev => prev + 1);

    // Build story context from history
    const storyContext = storyHistory
      .map(segment => segment.text)
      .join(' ');

    const isNearEnd = choicesMade >= exercise.minChoices - 1;

    continueStory(
      {
        storyContext,
        choice: choice.text,
        choiceDifficulty: choice.difficulty,
        theme: exercise.theme,
        language: exercise.targetLanguage,
        isNearEnd,
        provider: aiProvider
      },
      {
        onSuccess: (storyData) => {
          const nextSegment: StorySegment = {
            id: `segment-${choicesMade}`,
            text: storyData.storyText,
            translation: storyData.translation,
            choices: storyData.choices || [],
            isEnding: storyData.isEnding || false,
            contentId: storyData.contentId
          };
          
          setCurrentStory(nextSegment);
          setStoryHistory(prev => [...prev, nextSegment]);

          if (nextSegment.isEnding) {
            setGameComplete(true);
            // Calculate score based on choices made and difficulty
            const score = Math.min(100, (choicesMade * 20) + (choice.difficulty === 'hard' ? 20 : choice.difficulty === 'medium' ? 10 : 5));
            setFinalScore(score);
          }
        },
        onError: (error) => {
          console.error('Error continuing story:', error);
          // Generic fallback ending
          setCurrentStory({
            id: 'end',
            text: 'The End',
            translation: 'Your adventure ends here. Well done!',
            choices: [],
            isEnding: true
          });
          setGameComplete(true);
          setFinalScore(75);
        }
      }
    );
  };

  const playStoryAudio = async () => {
    if (!currentStory || playingAudio) return;
    
    // Check if we have a content ID
    if (!currentStory.contentId) {
      console.error('No content ID available for TTS');
      return;
    }
    
    setPlayingAudio(true);
    try {
      await speechService.generateAndPlaySpeech(currentStory.contentId, {
        provider: speechProvider,
        voice: speechProvider === 'openai' ? openaiVoice : 
               speechProvider === 'lmnt' ? lmntVoice : 
               elevenLabsVoice
      });
    } catch (error) {
      console.error('Failed to play story audio:', error);
    } finally {
      setPlayingAudio(false);
    }
  };

  const restartStory = () => {
    setCurrentStory(null);
    setStoryHistory([]);
    setChoicesMade(0);
    setGameComplete(false);
    setFinalScore(0);
    setShowTranslation(false);
    setIsSaved(false);
    setStartTime(Date.now());
    generateInitialStory();
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-500/20 text-green-700 dark:text-green-400';
      case 'medium': return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-400';
      case 'hard': return 'bg-red-500/20 text-red-700 dark:text-red-400';
      default: return 'bg-gray-500/20 text-gray-700 dark:text-gray-400';
    }
  };

  if (!currentStory) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center space-y-4">
              <motion.div
                animate={{ 
                  rotateY: [0, 360],
                  scale: [1, 1.1, 1]
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <BookOpen className="h-12 w-12 mx-auto text-primary" />
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <p className="text-lg font-medium">Creating your story adventure...</p>
                <motion.div className="flex justify-center gap-1 mt-2">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="w-2 h-2 bg-primary rounded-full"
                      animate={{ y: [0, -10, 0] }}
                      transition={{
                        duration: 0.6,
                        repeat: Infinity,
                        delay: i * 0.1,
                      }}
                    />
                  ))}
                </motion.div>
              </motion.div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">{exercise.question}</h3>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <Badge variant="outline">{exercise.theme}</Badge>
          <Badge variant="secondary">{exercise.difficulty}</Badge>
          <Badge variant="outline">Choices: {choicesMade}/{exercise.minChoices}</Badge>
        </div>

        {/* Story Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStory.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-muted/50 rounded-lg p-4 mb-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className="text-sm leading-relaxed mb-3">
                  {currentStory.text}
                </p>
                
                {currentStory.translation && (
                  <div>
                    <button
                      onClick={() => setShowTranslation(!showTranslation)}
                      className="text-xs text-muted-foreground hover:text-foreground mb-2"
                    >
                      {showTranslation ? 'Hide' : 'Show'} translation
                    </button>
                    {showTranslation && (
                      <p className="text-xs text-muted-foreground italic">
                        {currentStory.translation}
                      </p>
                    )}
                  </div>
                )}
              </div>
              
              <Button
                variant="ghost"
                size="icon"
                onClick={playStoryAudio}
                disabled={playingAudio || !currentStory.contentId}
                className="h-8 w-8"
                title={!currentStory.contentId ? 'Audio not available' : 'Play audio'}
              >
                <Volume2 className={`h-4 w-4 ${playingAudio ? 'animate-pulse' : ''}`} />
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Choices or Completion */}
        {gameComplete ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6"
          >
            <div className="flex justify-center mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-6 w-6 ${
                    finalScore >= star * 20 
                      ? 'text-yellow-500 fill-current' 
                      : 'text-gray-300'
                  }`}
                />
              ))}
            </div>
            <h4 className="text-lg font-semibold mb-2">Adventure Complete!</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Score: {finalScore}/100 • Choices made: {choicesMade}
            </p>
            <div className="flex gap-2 justify-center">
              <Button onClick={restartStory} variant="outline">
                <RotateCcw className="h-4 w-4 mr-2" />
                Play Again
              </Button>
              <Button 
                onClick={handleSaveStory} 
                variant="outline"
                disabled={isSaving || isSaved}
              >
                <Save className="h-4 w-4 mr-2" />
                {isSaved ? 'Saved!' : 'Save Adventure'}
              </Button>
              <Button onClick={() => onComplete(true)}>
                Continue
              </Button>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground mb-3">
              What do you choose?
            </p>
            {currentStory.choices.map((choice, index) => (
              <motion.button
                key={choice.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => makeChoice(choice)}
                disabled={isLoading}
                className="w-full text-left p-3 rounded-lg border-2 border-border hover:border-primary transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm">{choice.text}</span>
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${getDifficultyColor(choice.difficulty)}`}
                    >
                      {choice.difficulty}
                    </Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex justify-between mt-6">
          <Button onClick={onSkip} variant="ghost">
            Skip
          </Button>
          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
              Creating next chapter...
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
