'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, Trophy, Sparkles, Clock, Target, Award, Zap, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useUserProgressStore } from '@/store/user-progress';
import { aiServiceClient } from '@/lib/ai-service-client';
import { getLanguageDisplayName } from '@/lib/language-utils';

interface Challenge {
  id: string;
  type: 'vocabulary' | 'grammar' | 'listening' | 'speaking' | 'writing';
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  xpReward: number;
  timeLimit: number; // in minutes
  completed: boolean;
  task: string;
  hint?: string;
}

interface DailyChallenges {
  date: string;
  challenges: Challenge[];
  bonusChallenge?: Challenge;
  completionBonus: number;
}

export default function DailyChallengesPage() {
  const { selectedLanguage, totalXP, completedLessons_it, completedLessons_es } = useUserProgressStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [dailyChallenges, setDailyChallenges] = useState<DailyChallenges | null>(null);
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [feedback, setFeedback] = useState('');
  
  const targetLang = getLanguageDisplayName(selectedLanguage);
  const completedLessons = selectedLanguage === 'it' ? completedLessons_it : completedLessons_es;

  const generateDailyChallenges = async () => {
    setIsGenerating(true);
    
    try {
      const prompt = `Generate personalized daily ${targetLang} challenges for a learner with:
- ${totalXP} XP
- ${completedLessons.length} completed lessons

Create 4 regular challenges and 1 bonus challenge that are:
1. Tailored to their level
2. Varied in type (vocabulary, grammar, listening, speaking, writing)
3. Progressively challenging
4. Completable in 5-15 minutes each

Format as JSON:
{
  "date": "${new Date().toLocaleDateString()}",
  "challenges": [
    {
      "id": "1",
      "type": "vocabulary|grammar|listening|speaking|writing",
      "title": "challenge title",
      "description": "what to do",
      "difficulty": "easy|medium|hard",
      "xpReward": 10,
      "timeLimit": 10,
      "completed": false,
      "task": "specific task/question",
      "hint": "optional hint"
    }
  ],
  "bonusChallenge": {
    "id": "bonus",
    "type": "writing",
    "title": "bonus challenge",
    "description": "special challenge",
    "difficulty": "hard",
    "xpReward": 50,
    "timeLimit": 20,
    "completed": false,
    "task": "challenging task"
  },
  "completionBonus": 100
}`;

      const response = await aiServiceClient.generate(prompt, {
        temperature: 0.6,
        max_tokens: 700
      });

      try {
        const challenges = JSON.parse(response);
        setDailyChallenges(challenges);
      } catch {
        // Fallback challenges
        setDailyChallenges({
          date: new Date().toLocaleDateString(),
          challenges: [
            {
              id: '1',
              type: 'vocabulary',
              title: 'Word of the Day',
              description: 'Learn and use today\'s word in context',
              difficulty: 'easy',
              xpReward: 10,
              timeLimit: 5,
              completed: false,
              task: 'Use the word "meraviglioso" (wonderful) in a sentence',
              hint: 'Think about describing something beautiful'
            },
            {
              id: '2',
              type: 'grammar',
              title: 'Quick Grammar Fix',
              description: 'Correct the grammar mistake',
              difficulty: 'medium',
              xpReward: 15,
              timeLimit: 10,
              completed: false,
              task: 'Fix: "Io sono andare al mercato ieri"',
              hint: 'Check the past participle'
            },
            {
              id: '3',
              type: 'listening',
              title: 'Sound Recognition',
              description: 'Identify the correct pronunciation',
              difficulty: 'medium',
              xpReward: 20,
              timeLimit: 10,
              completed: false,
              task: 'Which syllable is stressed in "telefono"?',
              hint: 'Italian usually stresses the second-to-last syllable'
            },
            {
              id: '4',
              type: 'speaking',
              title: 'Pronunciation Practice',
              description: 'Record yourself saying this phrase',
              difficulty: 'easy',
              xpReward: 15,
              timeLimit: 5,
              completed: false,
              task: 'Say: "Che bella giornata!"'
            }
          ],
          bonusChallenge: {
            id: 'bonus',
            type: 'writing',
            title: 'Story Starter',
            description: 'Write a short paragraph',
            difficulty: 'hard',
            xpReward: 50,
            timeLimit: 20,
            completed: false,
            task: 'Write 5 sentences about your ideal vacation in Italy'
          },
          completionBonus: 100
        });
      }
    } catch (error) {
      console.error('Error generating challenges:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    generateDailyChallenges();
  }, []);

  const checkAnswer = async () => {
    if (!selectedChallenge || !userAnswer.trim()) return;
    
    setIsChecking(true);
    setFeedback('');
    
    try {
      const prompt = `Check this ${targetLang} challenge answer:
Challenge: "${selectedChallenge.task}"
User answer: "${userAnswer}"

Provide:
1. Whether it's correct (yes/no)
2. Specific feedback
3. The correct answer if wrong
4. Encouragement

Keep response concise and supportive.`;

      const response = await aiServiceClient.generate(prompt, {
        temperature: 0.3,
        max_tokens: 200
      });

      setFeedback(response);
      
      // Mark as completed if correct
      if (response.toLowerCase().includes('correct') || response.toLowerCase().includes('yes')) {
        if (dailyChallenges) {
          const updatedChallenges = { ...dailyChallenges };
          const challenge = selectedChallenge.id === 'bonus' 
            ? updatedChallenges.bonusChallenge 
            : updatedChallenges.challenges.find(c => c.id === selectedChallenge.id);
          
          if (challenge) {
            challenge.completed = true;
          }
          
          setDailyChallenges(updatedChallenges);
        }
      }
    } catch (error) {
      console.error('Error checking answer:', error);
      setFeedback('Unable to check answer at this time.');
    } finally {
      setIsChecking(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'vocabulary': return '📚';
      case 'grammar': return '📝';
      case 'listening': return '👂';
      case 'speaking': return '🗣️';
      case 'writing': return '✍️';
      default: return '📖';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-accent-green bg-accent-green/10';
      case 'medium': return 'text-yellow-600 bg-yellow-600/10';
      case 'hard': return 'text-red-600 bg-red-600/10';
      default: return '';
    }
  };

  const completedCount = dailyChallenges 
    ? dailyChallenges.challenges.filter(c => c.completed).length + 
      (dailyChallenges.bonusChallenge?.completed ? 1 : 0)
    : 0;

  const totalCount = dailyChallenges 
    ? dailyChallenges.challenges.length + (dailyChallenges.bonusChallenge ? 1 : 0)
    : 0;

  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/practice">
              <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:h-9 sm:w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Daily AI Challenges</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                Personalized {targetLang} challenges
              </p>
            </div>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
            <Trophy className="h-3 w-3" />
            {completedCount}/{totalCount} Complete
          </Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-6xl">
        <AnimatePresence mode="wait">
          {isGenerating ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center py-20"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-accent-teal/10 mx-auto">
                  <Sparkles className="h-8 w-8 text-accent-teal animate-pulse" />
                </div>
                <p className="text-muted-foreground">Generating your daily challenges...</p>
              </div>
            </motion.div>
          ) : dailyChallenges && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Challenges List */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Progress Card */}
                  <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl">Today's Progress</CardTitle>
                          <CardDescription>
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                          </CardDescription>
                        </div>
                        <div className="h-10 w-10 rounded-xl bg-accent-teal/10 flex items-center justify-center">
                          <Trophy className="h-5 w-5 text-accent-teal" />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Progress value={progressPercent} className="h-3" />
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-muted-foreground">
                          Complete all challenges to earn {dailyChallenges.completionBonus} bonus XP!
                        </p>
                        {progressPercent === 100 && (
                          <Badge variant="secondary" className="rounded-full px-3 py-1 bg-accent-green/10 text-accent-green border-accent-green/20">
                            <Award className="h-3 w-3 mr-1" />
                            All Done!
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Regular Challenges */}
                  <div>
                    <h2 className="text-lg font-semibold mb-4">Today's Challenges</h2>
                    <div className="space-y-3">
                      {dailyChallenges.challenges.map((challenge) => (
                        <motion.div
                          key={challenge.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <Card 
                            hover
                            className={cn(
                              'cursor-pointer transition-all',
                              selectedChallenge?.id === challenge.id && 'border-accent-teal shadow-lg',
                              challenge.completed && 'bg-accent-green/5 border-accent-green/20'
                            )}
                            onClick={() => !challenge.completed && setSelectedChallenge(challenge)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="flex items-start gap-3 flex-1">
                                  <span className="text-2xl">{getTypeIcon(challenge.type)}</span>
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <h3 className="font-medium">{challenge.title}</h3>
                                      {challenge.completed && (
                                        <CheckCircle2 className="h-4 w-4 text-accent-green" />
                                      )}
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                      {challenge.description}
                                    </p>
                                    <div className="flex items-center gap-3 mt-2">
                                      <Badge className={cn('rounded-full px-2 py-0.5 text-xs', getDifficultyColor(challenge.difficulty))}>
                                        {challenge.difficulty}
                                      </Badge>
                                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Zap className="h-3 w-3" />
                                        {challenge.xpReward} XP
                                      </div>
                                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Clock className="h-3 w-3" />
                                        {challenge.timeLimit} min
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Bonus Challenge */}
                  {dailyChallenges.bonusChallenge && (
                    <div>
                      <h2 className="text-lg font-semibold mb-4">Bonus Challenge</h2>
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Card 
                          hover
                          className={cn(
                            'cursor-pointer transition-all border-accent-teal/30 bg-gradient-to-br from-accent-teal/5 to-accent-teal/10',
                            selectedChallenge?.id === dailyChallenges.bonusChallenge.id && 'border-accent-teal shadow-lg',
                            dailyChallenges.bonusChallenge.completed && 'bg-accent-green/5 border-accent-green/20'
                          )}
                          onClick={() => !dailyChallenges.bonusChallenge?.completed && setSelectedChallenge(dailyChallenges.bonusChallenge!)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <span className="text-2xl">{getTypeIcon(dailyChallenges.bonusChallenge.type)}</span>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-medium">{dailyChallenges.bonusChallenge.title}</h3>
                                  {dailyChallenges.bonusChallenge.completed && (
                                    <CheckCircle2 className="h-4 w-4 text-accent-green" />
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  {dailyChallenges.bonusChallenge.description}
                                </p>
                                <div className="flex items-center gap-3 mt-2">
                                  <Badge className={cn('rounded-full px-2 py-0.5 text-xs', getDifficultyColor(dailyChallenges.bonusChallenge.difficulty))}>
                                    {dailyChallenges.bonusChallenge.difficulty}
                                  </Badge>
                                  <div className="flex items-center gap-1 text-xs font-medium text-accent-teal">
                                    <Sparkles className="h-3 w-3" />
                                    {dailyChallenges.bonusChallenge.xpReward} XP
                                  </div>
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    {dailyChallenges.bonusChallenge.timeLimit} min
                                  </div>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    </div>
                  )}
                </div>

                {/* Right Column - Challenge Details */}
                <div>
                  <AnimatePresence mode="wait">
                    {selectedChallenge && !selectedChallenge.completed && (
                      <motion.div
                        key={selectedChallenge.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                      >
                        <Card hover className="sticky top-24">
                          <CardHeader>
                            <CardTitle className="text-lg">Challenge Task</CardTitle>
                            <CardDescription>Complete this challenge to earn XP</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div className="p-4 bg-secondary/50 rounded-xl flex items-start gap-3">
                              <div className="h-8 w-8 rounded-lg bg-accent-teal/10 flex items-center justify-center flex-shrink-0">
                                <Target className="h-5 w-5 text-accent-teal" />
                              </div>
                              <p className="font-medium">{selectedChallenge.task}</p>
                            </div>

                            {selectedChallenge.hint && (
                              <div className="text-sm text-muted-foreground">
                                <p className="font-medium mb-1">💡 Hint:</p>
                                <p>{selectedChallenge.hint}</p>
                              </div>
                            )}

                            <div>
                              <label className="text-sm font-medium mb-2 block">Your Answer</label>
                              <textarea
                                value={userAnswer}
                                onChange={(e) => setUserAnswer(e.target.value)}
                                placeholder="Type your answer here..."
                                className="w-full min-h-[100px] p-3 rounded-xl border bg-background"
                              />
                            </div>

                            <Button
                              onClick={checkAnswer}
                              disabled={!userAnswer.trim() || isChecking}
                              className="w-full"
                              variant="default"
                            >
                              {isChecking ? (
                                <>
                                  <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                  Checking...
                                </>
                              ) : (
                                'Submit Answer'
                              )}
                            </Button>

                            {feedback && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="p-4 bg-secondary/50 rounded-xl text-sm"
                              >
                                <p className="whitespace-pre-wrap">{feedback}</p>
                              </motion.div>
                            )}
                          </CardContent>
                        </Card>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
