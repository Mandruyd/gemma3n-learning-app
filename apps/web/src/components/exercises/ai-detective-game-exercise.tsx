'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, User, MessageSquare, CheckCircle, Volume2, Lightbulb, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { aiExerciseClient } from '@/lib/ai-exercise-client';
import { useSettingsStore } from '@/store/settings';
import { getLanguageDisplayName } from '@/lib/language-utils';
import { useSavedContent } from '@/hooks/use-saved-content-query';
import { useDetectiveSaver } from '@/hooks/use-exercise-content-saver';
import { CONTENT_TYPES } from '@/types/saved-content';
import { toast } from 'sonner';
import { LanguageCode } from '@/lib/languages';

interface Suspect {
  id: string;
  name: string;
  role: string;
  description: string;
  interviewed: boolean;
  suspicionLevel: number; // 0-100
}

interface Evidence {
  id: string;
  description: string;
  translation?: string;
  relevance: 'low' | 'medium' | 'high';
  discovered: boolean;
}

interface Conversation {
  question: string;
  answer: string;
  translation?: string;
  suspectId: string;
  timestamp: number;
}

interface AIDetectiveGameExerciseProps {
  exercise: {
    id: string;
    type: 'aiDetectiveGame';
    question: string;
    targetLanguage: LanguageCode;
    mysteryTheme: string;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    minInterviews: number;
  };
  onComplete: (correct: boolean) => void;
  onSkip: () => void;
}

export default function AIDetectiveGameExercise({
  exercise,
  onComplete,
  onSkip
}: AIDetectiveGameExerciseProps) {
  const [gameState, setGameState] = useState<'setup' | 'investigating' | 'solving' | 'complete'>('setup');
  const [mysteryCase, setMysteryCase] = useState<string>('');
  const [suspects, setSuspects] = useState<Suspect[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentSuspect, setCurrentSuspect] = useState<Suspect | null>(null);
  const [userQuestion, setUserQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hint, setHint] = useState('');
  const [solution, setSolution] = useState('');
  const [userSolution, setUserSolution] = useState('');
  const [playingAudio, setPlayingAudio] = useState(false);
  const [showCaseTranslation, setShowCaseTranslation] = useState(false);
  const [caseTranslation, setCaseTranslation] = useState('');
  const [showConversationTranslations, setShowConversationTranslations] = useState<{ [key: string]: boolean }>({});
  const [solvedCorrectly, setSolvedCorrectly] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);

  const { 
    aiProvider
  } = useSettingsStore();

  const { saveDetectiveGame, isSaved, isSaving } = useDetectiveSaver();

  // Initialize the mystery case
  useEffect(() => {
    if (gameState === 'setup') {
      generateMysteryCase();
    }
  }, [gameState]);

  const handleSaveMystery = async () => {
    if (isSaved || gameState !== 'complete') return;

    await saveDetectiveGame({
      mysteryCase,
      caseTranslation,
      mysteryTheme: exercise.mysteryTheme,
      suspects,
      evidence,
      conversations,
      solution,
      userSolution,
      isCorrect: solvedCorrectly,
      hintsUsed,
      targetLanguage: exercise.targetLanguage,
      difficulty: exercise.difficulty
    });
  };

  const generateMysteryCase = async () => {
    setIsLoading(true);
    try {
      const caseData = await aiExerciseClient.setupDetectiveCase({
        theme: exercise.mysteryTheme,
        difficulty: exercise.difficulty,
        language: exercise.targetLanguage,
        provider: aiProvider
      });
      
      setMysteryCase(caseData.caseDescription);
      setCaseTranslation(caseData.caseTranslation || '');
      setSuspects(caseData.suspects.map((s: any) => ({
        ...s,
        interviewed: false,
        suspicionLevel: 25 // Start with equal suspicion
      })));
      setEvidence(caseData.evidence.map((e: any) => ({
        ...e,
        discovered: false
      })));
      setSolution(caseData.solution);
      setGameState('investigating');
    } catch (error) {
      console.error('Error generating mystery case:', error);
      // Generic fallback case
      setMysteryCase('A valuable painting has disappeared from the museum. Who is the culprit?');
      setSuspects([
        { id: '1', name: 'Guard', role: 'Security', description: 'Works night shift', interviewed: false, suspicionLevel: 25 },
        { id: '2', name: 'Curator', role: 'Art Expert', description: 'Knows all paintings', interviewed: false, suspicionLevel: 25 }
      ]);
      setGameState('investigating');
    } finally {
      setIsLoading(false);
    }
  };

  const startInterview = (suspect: Suspect) => {
    setCurrentSuspect(suspect);
  };

  const askQuestion = async () => {
    if (!userQuestion.trim() || !currentSuspect || isLoading) return;

    setIsLoading(true);
    try {
      const answerData = await aiExerciseClient.interviewSuspect({
        suspect: {
          name: currentSuspect.name,
          role: currentSuspect.role,
          description: currentSuspect.description
        },
        mysteryCase,
        userQuestion,
        language: exercise.targetLanguage,
        provider: aiProvider
      });

      const newConversation: Conversation = {
        question: userQuestion,
        answer: answerData.answer,
        translation: answerData.translation,
        suspectId: currentSuspect.id,
        timestamp: Date.now()
      };

      setConversations(prev => [...prev, newConversation]);
      
      // Mark suspect as interviewed and potentially discover evidence
      setSuspects(prev => prev.map(s => 
        s.id === currentSuspect.id ? { ...s, interviewed: true } : s
      ));

      // Randomly discover evidence based on good questions
      if (Math.random() > 0.6) {
        setEvidence(prev => prev.map((e, index) => 
          index === 0 && !e.discovered ? { ...e, discovered: true } : e
        ));
      }

      setUserQuestion('');
    } catch (error) {
      console.error('Error generating suspect response:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getHint = async () => {
    if (showHint) return;
    
    setIsLoading(true);
    try {
      const interviewedCount = suspects.filter(s => s.interviewed).length;
      const discoveredEvidence = evidence.filter(e => e.discovered);
      
      const generatedHint = await aiExerciseClient.getDetectiveHint({
        mysteryCase,
        interviewedCount,
        totalSuspects: suspects.length,
        evidenceFound: discoveredEvidence.length,
        totalEvidence: evidence.length,
        language: exercise.targetLanguage,
        provider: aiProvider
      });
      
      setHint(generatedHint);
      setShowHint(true);
      setHintsUsed(prev => prev + 1);
    } catch (error) {
      console.error('Error generating hint:', error);
      setHint('Ask more questions to the suspects to find clues.');
      setShowHint(true);
      setHintsUsed(prev => prev + 1);
    } finally {
      setIsLoading(false);
    }
  };

  const submitSolution = async () => {
    if (!userSolution.trim()) return;

    setIsLoading(true);
    try {
      const result = await aiExerciseClient.evaluateDetectiveSolution({
        mysteryCase,
        correctSolution: solution,
        userSolution,
        language: exercise.targetLanguage,
        provider: aiProvider
      });
      
      setSolvedCorrectly(result.isCorrect);
      setGameState('complete');
      // Show feedback and complete
      setTimeout(() => {
        onComplete(result.isCorrect);
      }, 2000);
    } catch (error) {
      console.error('Error evaluating solution:', error);
      setSolvedCorrectly(true); // Give benefit of doubt
      setGameState('complete');
      onComplete(true); // Give benefit of doubt
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = async (text: string) => {
    // Audio functionality disabled during refactoring
    console.log('Audio play requested for:', text);
  };

  const canSolve = () => {
    const interviewedCount = suspects.filter(s => s.interviewed).length;
    return interviewedCount >= exercise.minInterviews;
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
                    rotate: 360,
                  }}
                  transition={{ 
                    duration: 3,
                    repeat: Infinity,
                    ease: "linear"
                  }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <div className="h-16 w-16 rounded-full border-2 border-primary border-t-transparent" />
                </motion.div>
                <motion.div
                  animate={{ 
                    scale: [1, 1.2, 1],
                  }}
                  transition={{ 
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="relative z-10"
                >
                  <Search className="h-12 w-12 mx-auto text-primary" />
                </motion.div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <p className="text-lg font-medium">Preparing your mystery case...</p>
                <motion.p 
                  className="text-sm text-muted-foreground mt-2"
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  Gathering clues and suspects
                </motion.p>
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
          <Search className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">{exercise.question}</h3>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <Badge variant="outline">{exercise.mysteryTheme}</Badge>
          <Badge variant="secondary">{exercise.difficulty}</Badge>
          <Badge variant="outline">
            Interviews: {suspects.filter(s => s.interviewed).length}/{exercise.minInterviews}
          </Badge>
        </div>

        {/* Case Description */}
        <div className="bg-muted/50 rounded-lg p-4 mb-4">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h4 className="font-medium mb-2">The Case</h4>
              <p className="text-sm mb-3">{mysteryCase}</p>
              
              {caseTranslation && (
                <div>
                  <button
                    onClick={() => setShowCaseTranslation(!showCaseTranslation)}
                    className="text-xs text-muted-foreground hover:text-foreground mb-2"
                  >
                    {showCaseTranslation ? 'Hide' : 'Show'} translation
                  </button>
                  {showCaseTranslation && (
                    <p className="text-xs text-muted-foreground italic">
                      {caseTranslation}
                    </p>
                  )}
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => playAudio(mysteryCase)}
              disabled={playingAudio}
              className="h-8 w-8"
            >
              <Volume2 className={`h-4 w-4 ${playingAudio ? 'animate-pulse' : ''}`} />
            </Button>
          </div>
        </div>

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

        {/* Current Interview */}
        {currentSuspect && gameState === 'investigating' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="border rounded-lg p-4 mb-4"
          >
            <div className="flex items-center gap-2 mb-3">
              <User className="h-4 w-4" />
              <h4 className="font-medium">Interviewing: {currentSuspect.name}</h4>
              <Badge variant="outline" className="text-xs">{currentSuspect.role}</Badge>
            </div>
            
            <p className="text-sm text-muted-foreground mb-4">{currentSuspect.description}</p>

            {/* Conversation History */}
            <div className="space-y-2 mb-4 max-h-32 overflow-y-auto">
              {conversations
                .filter(c => c.suspectId === currentSuspect.id)
                .map((conv, index) => (
                  <div key={index} className="space-y-1">
                    <div className="text-xs text-muted-foreground">You: {conv.question}</div>
                    <div className="text-sm bg-muted/50 rounded p-2">
                      <p>{conv.answer}</p>
                      {conv.translation && (
                        <div className="mt-1">
                          <button
                            onClick={() => setShowConversationTranslations(prev => ({
                              ...prev,
                              [`conv-${index}`]: !prev[`conv-${index}`]
                            }))}
                            className="text-xs text-muted-foreground hover:text-foreground"
                          >
                            {showConversationTranslations[`conv-${index}`] ? 'Hide' : 'Show'} translation
                          </button>
                          {showConversationTranslations[`conv-${index}`] && (
                            <p className="text-xs text-muted-foreground italic mt-1">
                              {conv.translation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>

            {/* Question Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={userQuestion}
                onChange={(e) => setUserQuestion(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && askQuestion()}
                placeholder={`Ask a question in ${getLanguageDisplayName(exercise.targetLanguage)}...`}
                className="flex-1 px-3 py-2 border rounded-md bg-background text-sm"
                disabled={isLoading}
              />
              <Button onClick={askQuestion} disabled={!userQuestion.trim() || isLoading} size="sm">
                <MessageSquare className="h-4 w-4" />
              </Button>
            </div>
            
            <Button 
              onClick={() => setCurrentSuspect(null)} 
              variant="outline" 
              size="sm" 
              className="mt-2"
            >
              End Interview
            </Button>
          </motion.div>
        )}

        {/* Suspects List */}
        {!currentSuspect && gameState === 'investigating' && (
          <div className="space-y-3 mb-4">
            <h4 className="font-medium">Suspects</h4>
            {suspects.map((suspect) => (
              <motion.div
                key={suspect.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{suspect.name}</span>
                    <Badge variant="outline" className="text-xs">{suspect.role}</Badge>
                    {suspect.interviewed && (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{suspect.description}</p>
                </div>
                <Button 
                  onClick={() => startInterview(suspect)}
                  variant="outline" 
                  size="sm"
                >
                  Interview
                </Button>
              </motion.div>
            ))}
          </div>
        )}

        {/* Evidence */}
        {evidence.some(e => e.discovered) && (
          <div className="mb-4">
            <h4 className="font-medium mb-2">Evidence Found</h4>
            <div className="space-y-2">
              {evidence.filter(e => e.discovered).map((item, index) => (
                <div key={item.id} className="p-2 bg-muted/50 rounded">
                  <div className="flex items-start gap-2">
                    <Badge variant="outline" className={`text-xs ${
                      item.relevance === 'high' ? 'border-red-500 text-red-600' :
                      item.relevance === 'medium' ? 'border-yellow-500 text-yellow-600' :
                      'border-green-500 text-green-600'
                    }`}>
                      {item.relevance}
                    </Badge>
                    <div className="flex-1">
                      <p className="text-sm">{item.description}</p>
                      {item.translation && (
                        <div className="mt-1">
                          <button
                            onClick={() => setShowConversationTranslations(prev => ({
                              ...prev,
                              [`evidence-${index}`]: !prev[`evidence-${index}`]
                            }))}
                            className="text-xs text-muted-foreground hover:text-foreground"
                          >
                            {showConversationTranslations[`evidence-${index}`] ? 'Hide' : 'Show'} translation
                          </button>
                          {showConversationTranslations[`evidence-${index}`] && (
                            <p className="text-xs text-muted-foreground italic mt-1">
                              {item.translation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Solution Input */}
        {canSolve() && gameState === 'investigating' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-2 border-primary/20 rounded-lg p-4 mb-4"
          >
            <h4 className="font-medium mb-2">Ready to Solve?</h4>
            <p className="text-sm text-muted-foreground mb-3">
              Who do you think is the culprit and why?
            </p>
            <textarea
              value={userSolution}
              onChange={(e) => setUserSolution(e.target.value)}
              placeholder={`Write your solution in ${getLanguageDisplayName(exercise.targetLanguage)}...`}
              className="w-full px-3 py-2 border rounded-md bg-background text-sm h-20 resize-none"
              disabled={isLoading}
            />
            <Button 
              onClick={submitSolution} 
              disabled={!userSolution.trim() || isLoading}
              className="mt-2"
            >
              Submit Solution
            </Button>
          </motion.div>
        )}

        {/* Game Complete */}
        {gameState === 'complete' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6"
          >
            <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
            <h4 className="text-lg font-semibold mb-2">Case Closed!</h4>
            <p className="text-sm text-muted-foreground mb-4">
              You've completed the investigation. Great detective work!
            </p>
            <div className="space-y-2 mb-4">
              <p className="text-sm">
                Interviews conducted: {suspects.filter(s => s.interviewed).length}
              </p>
              <p className="text-sm">
                Evidence found: {evidence.filter(e => e.discovered).length}
              </p>
              {hintsUsed > 0 && (
                <p className="text-sm text-muted-foreground">
                  Hints used: {hintsUsed}
                </p>
              )}
            </div>
            <Button 
              onClick={handleSaveMystery} 
              variant="outline"
              disabled={isSaving || isSaved}
            >
              <Save className="h-4 w-4 mr-2" />
              {isSaved ? 'Saved!' : 'Save Mystery'}
            </Button>
          </motion.div>
        )}

        {/* Action buttons */}
        <div className="flex justify-between mt-6">
          <div className="flex gap-2">
            <Button onClick={onSkip} variant="ghost">
              Skip
            </Button>
            {!showHint && gameState === 'investigating' && (
              <Button onClick={getHint} variant="outline" disabled={isLoading}>
                <Lightbulb className="h-4 w-4 mr-2" />
                Get Hint
              </Button>
            )}
          </div>
          {gameState === 'complete' && (
            <Button onClick={() => onComplete(true)}>
              Continue
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
