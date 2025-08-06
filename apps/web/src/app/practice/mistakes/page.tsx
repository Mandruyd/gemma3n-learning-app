'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button-el';

// Force dynamic rendering
export const dynamic = 'force-dynamic'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, BarChart3, Sparkles, AlertTriangle, TrendingDown, Target, Brain, GraduationCap, Play, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useUserProgressStore } from '@/store/user-progress';
import { aiServiceClient } from '@/lib/ai-service-client';
import { getLanguageDisplayName, getBasicVocabulary } from '@/lib/language-utils';

interface MistakePattern {
  id: string;
  type: 'grammar' | 'vocabulary' | 'pronunciation' | 'spelling';
  description: string;
  frequency: number;
  examples: string[];
  severity: 'high' | 'medium' | 'low';
}

interface TargetedExercise {
  id: string;
  title: string;
  description: string;
  type: string;
  estimatedTime: number;
  href: string;
}

interface MistakeAnalysis {
  patterns: MistakePattern[];
  targetedExercises: TargetedExercise[];
  improvementTips: string[];
  progressTrend: 'improving' | 'stable' | 'declining';
}

interface CustomLesson {
  question: string;
  correctAnswer: string;
  options?: string[];
  explanation: string;
  type: 'fill-in-blank' | 'multiple-choice' | 'correct-the-error';
}

interface LessonProgress {
  currentQuestion: number;
  totalQuestions: number;
  correctAnswers: number;
  completed: boolean;
}

export default function MistakesAnalysisPage() {
  const { selectedLanguage, totalXP } = useUserProgressStore();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<MistakeAnalysis | null>(null);
  const [selectedPattern, setSelectedPattern] = useState<MistakePattern | null>(null);
  const [showCustomLesson, setShowCustomLesson] = useState(false);
  const [customLessons, setCustomLessons] = useState<CustomLesson[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress>({
    currentQuestion: 0,
    totalQuestions: 0,
    correctAnswers: 0,
    completed: false
  });
  const [isGeneratingLesson, setIsGeneratingLesson] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  
  const targetLang = getLanguageDisplayName(selectedLanguage);

  const analyzeMistakes = async () => {
    setIsAnalyzing(true);
    
    try {
      const prompt = `Analyze common ${targetLang} learning mistakes and create a detailed analysis.
Consider typical mistakes for learners with ${totalXP} XP.

Create a mistake analysis with:
1. 4-5 common mistake patterns with examples
2. 3-4 targeted exercises to address these mistakes
3. 3 improvement tips
4. Overall progress trend

Format as JSON:
{
  "patterns": [
    {
      "id": "1",
      "type": "grammar|vocabulary|pronunciation|spelling",
      "description": "mistake description",
      "frequency": 75,
      "examples": ["example 1", "example 2"],
      "severity": "high|medium|low"
    }
  ],
  "targetedExercises": [
    {
      "id": "1",
      "title": "exercise title",
      "description": "why this helps",
      "type": "practice type",
      "estimatedTime": 15,
      "href": "/practice/path"
    }
  ],
  "improvementTips": ["tip 1", "tip 2", "tip 3"],
  "progressTrend": "improving|stable|declining"
}`;

      const response = await aiServiceClient.generate(prompt, {
        temperature: 0.4,
        max_tokens: 600
      });

      try {
        const analysisData = JSON.parse(response);
        setAnalysis(analysisData);
        if (analysisData.patterns.length > 0) {
          setSelectedPattern(analysisData.patterns[0]);
        }
      } catch {
        // Fallback analysis
        const fallbackAnalysis: MistakeAnalysis = {
          patterns: [
            {
              id: '1',
              type: 'grammar',
              description: 'Incorrect article usage (il/la)',
              frequency: 85,
              examples: ['*il casa* → la casa', '*la libro* → il libro'],
              severity: 'high'
            },
            {
              id: '2',
              type: 'pronunciation',
              description: 'Double consonants not pronounced',
              frequency: 70,
              examples: ['penne (pen-ne)', 'cappuccino (cap-puc-ci-no)'],
              severity: 'medium'
            },
            {
              id: '3',
              type: 'vocabulary',
              description: 'False friends confusion',
              frequency: 60,
              examples: ['eventualmente ≠ eventually', 'attualmente = currently'],
              severity: 'medium'
            }
          ],
          targetedExercises: [
            {
              id: '1',
              title: 'Article Practice Drill',
              description: 'Master il/la usage with interactive exercises',
              type: 'Grammar',
              estimatedTime: 10,
              href: '/practice/grammar-drills'
            },
            {
              id: '2',
              title: 'Pronunciation Coach',
              description: 'Practice double consonants with AI feedback',
              type: 'Speaking',
              estimatedTime: 15,
              href: '/practice/pronunciation'
            }
          ],
          improvementTips: [
            'Practice articles daily with flashcards',
            'Listen to native speakers for pronunciation',
            'Keep a mistake journal to track progress'
          ],
          progressTrend: 'improving'
        };
        setAnalysis(fallbackAnalysis);
        setSelectedPattern(fallbackAnalysis.patterns[0]);
      }
    } catch (error) {
      console.error('Error analyzing mistakes:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    analyzeMistakes();
  }, []);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'grammar': return '📝';
      case 'vocabulary': return '📚';
      case 'pronunciation': return '🗣️';
      case 'spelling': return '✏️';
      default: return '❓';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-red-600 bg-red-600/10';
      case 'medium': return 'text-yellow-600 bg-yellow-600/10';
      case 'low': return 'text-accent-green bg-accent-green/10';
      default: return '';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return '📈';
      case 'stable': return '➡️';
      case 'declining': return '📉';
      default: return '❓';
    }
  };

  const generateCustomLesson = async (pattern: MistakePattern) => {
    setIsGeneratingLesson(true);
    setShowCustomLesson(true);
    setLessonProgress({
      currentQuestion: 0,
      totalQuestions: 5,
      correctAnswers: 0,
      completed: false
    });
    
    try {
      const prompt = `Create 5 targeted ${targetLang} exercises to fix this specific mistake pattern:
Pattern: ${pattern.description}
Type: ${pattern.type}
Examples: ${pattern.examples.join(', ')}

Create varied exercise types (fill-in-blank, multiple-choice, correct-the-error) that directly address this mistake.

Format as JSON array:
[
  {
    "question": "exercise question with ___ for blanks or full sentence",
    "correctAnswer": "correct answer",
    "options": ["option1", "option2", "option3", "option4"] (only for multiple-choice),
    "explanation": "why this is correct and addresses the mistake",
    "type": "fill-in-blank|multiple-choice|correct-the-error"
  }
]`;

      const response = await aiServiceClient.generate(prompt, {
        temperature: 0.5,
        max_tokens: 800
      });

      try {
        let lessons = JSON.parse(response);
        
        // Ensure we have exactly 5 questions
        if (lessons.length < 5) {
          console.warn(`AI only returned ${lessons.length} questions, adding fallback questions`);
          // Build fallback questions based on pattern type
          const fallbackQuestions: CustomLesson[] = [];
          
          if (pattern.type === 'grammar') {
            fallbackQuestions.push(
              {
                question: '___ libro è nuovo.',
                correctAnswer: 'Il',
                options: ['Il', 'La', 'Lo', 'I'],
                explanation: 'Libro is masculine singular, so we use "il"',
                type: 'multiple-choice'
              },
              {
                question: 'Complete: Vorrei ___ pizza margherita.',
                correctAnswer: 'una',
                explanation: 'Pizza is feminine, and we need the indefinite article "una"',
                type: 'fill-in-blank'
              }
            );
          } else if (pattern.type === 'vocabulary') {
            fallbackQuestions.push(
              {
                question: `What is the ${targetLang} word for "book"?`,
                correctAnswer: getBasicVocabulary(selectedLanguage)['book'],
                explanation: 'This is a basic vocabulary word to remember',
                type: 'fill-in-blank'
              },
              {
                question: `How do you say "goodbye" in ${targetLang}?`,
                correctAnswer: getBasicVocabulary(selectedLanguage)['goodbye'],
                options: [
                  getBasicVocabulary(selectedLanguage)['hello'],
                  getBasicVocabulary(selectedLanguage)['goodbye'],
                  getBasicVocabulary(selectedLanguage)['good morning'],
                  getBasicVocabulary(selectedLanguage)['thank you']
                ],
                explanation: 'A polite way to say goodbye',
                type: 'multiple-choice'
              }
            );
          }
          
          lessons = [...lessons, ...fallbackQuestions.slice(0, 5 - lessons.length)];
        }
        
        setCustomLessons(lessons.slice(0, 5)); // Ensure exactly 5 questions
      } catch {
        // Fallback lessons
        const fallbackLessons: CustomLesson[] = [];
        
        if (pattern.type === 'grammar') {
          fallbackLessons.push(
            {
              question: '___ casa è bella.',
              correctAnswer: 'La',
              options: ['Il', 'La', 'Lo', 'Le'],
              explanation: 'Casa is feminine, so we use "la"',
              type: 'multiple-choice'
            },
            {
              question: '___ libro è interessante.',
              correctAnswer: 'Il',
              options: ['Il', 'La', 'Lo', 'Le'],
              explanation: 'Libro is masculine, so we use "il"',
              type: 'multiple-choice'
            },
            {
              question: 'Correct this sentence: Il macchina è rossa.',
              correctAnswer: 'La macchina è rossa.',
              explanation: 'Macchina is feminine, so it should be "la macchina"',
              type: 'correct-the-error'
            },
            {
              question: '___ studente studia molto.',
              correctAnswer: 'Lo',
              options: ['Il', 'La', 'Lo', 'Gli'],
              explanation: 'Before words starting with s+consonant, we use "lo"',
              type: 'multiple-choice'
            },
            {
              question: 'Complete: ___ amica di Maria è simpatica.',
              correctAnswer: "L'",
              explanation: 'Before vowels, we use the contracted form: l\'',
              type: 'fill-in-blank'
            }
          );
        } else if (pattern.type === 'vocabulary') {
          fallbackLessons.push(
            {
              question: `The word for "house" in ${targetLang} is ___.`,
              correctAnswer: getBasicVocabulary(selectedLanguage)['house'],
              explanation: 'Remember this common vocabulary word',
              type: 'fill-in-blank'
            },
            {
              question: `How do you say "friend" in ${targetLang}?`,
              correctAnswer: getBasicVocabulary(selectedLanguage)['friend'],
              options: [
                getBasicVocabulary(selectedLanguage)['friend'],
                getBasicVocabulary(selectedLanguage)['water'],
                getBasicVocabulary(selectedLanguage)['book'],
                getBasicVocabulary(selectedLanguage)['house']
              ],
              explanation: 'A friend is someone close to you',
              type: 'multiple-choice'
            },
            {
              question: `Translate: "Good morning"`,
              correctAnswer: getBasicVocabulary(selectedLanguage)['good morning'],
              explanation: 'A common greeting used in the morning',
              type: 'fill-in-blank'
            },
            {
              question: `What does "${getBasicVocabulary(selectedLanguage)['thank you']}" mean?`,
              correctAnswer: 'thank you',
              options: ['please', 'thank you', 'sorry', 'hello'],
              explanation: 'An important word for showing gratitude',
              type: 'multiple-choice'
            },
            {
              question: `The ${targetLang} word for "water" is ___.`,
              correctAnswer: getBasicVocabulary(selectedLanguage)['water'],
              explanation: 'Essential vocabulary for daily life',
              type: 'fill-in-blank'
            }
          );
        } else {
          // Generic fallback for other types
          fallbackLessons.push(
            {
              question: 'Practice question 1 for ' + pattern.description,
              correctAnswer: 'answer1',
              explanation: 'This addresses the pattern: ' + pattern.description,
              type: 'fill-in-blank'
            },
            {
              question: 'Practice question 2 for ' + pattern.description,
              correctAnswer: 'answer2',
              explanation: 'Keep practicing this pattern',
              type: 'fill-in-blank'
            },
            {
              question: 'Practice question 3 for ' + pattern.description,
              correctAnswer: 'answer3',
              explanation: 'You\'re improving!',
              type: 'fill-in-blank'
            },
            {
              question: 'Practice question 4 for ' + pattern.description,
              correctAnswer: 'answer4',
              explanation: 'Almost there!',
              type: 'fill-in-blank'
            },
            {
              question: 'Practice question 5 for ' + pattern.description,
              correctAnswer: 'answer5',
              explanation: 'Great job practicing!',
              type: 'fill-in-blank'
            }
          );
        }
        setCustomLessons(fallbackLessons);
      }
    } catch (error) {
      console.error('Error generating custom lesson:', error);
    } finally {
      setIsGeneratingLesson(false);
    }
  };

  const handleAnswer = (answer: string) => {
    const currentLesson = customLessons[lessonProgress.currentQuestion];
    const correct = answer.toLowerCase().trim() === currentLesson.correctAnswer.toLowerCase().trim();
    
    setIsCorrect(correct);
    setShowFeedback(true);
    
    if (correct) {
      setLessonProgress(prev => ({
        ...prev,
        correctAnswers: prev.correctAnswers + 1
      }));
    }
  };

  const nextQuestion = () => {
    setUserAnswer('');
    setShowFeedback(false);
    
    if (lessonProgress.currentQuestion < lessonProgress.totalQuestions - 1) {
      setLessonProgress(prev => ({
        ...prev,
        currentQuestion: prev.currentQuestion + 1
      }));
    } else {
      setLessonProgress(prev => ({
        ...prev,
        completed: true
      }));
    }
  };

  const resetLesson = () => {
    setShowCustomLesson(false);
    setCustomLessons([]);
    setUserAnswer('');
    setShowFeedback(false);
  };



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
              <h1 className="text-xl font-semibold tracking-tight">Smart Mistake Analysis</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                Learn from your {targetLang} mistakes
              </p>
            </div>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
            <BarChart3 className="h-3 w-3" />
            Pattern Recognition
          </Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-6xl">
        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center py-20"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-accent-teal/10 mx-auto">
                  <Brain className="h-8 w-8 text-accent-teal animate-pulse" />
                </div>
                <p className="text-muted-foreground">Analyzing your mistake patterns...</p>
              </div>
            </motion.div>
          ) : analysis && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Mistake Patterns */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Overall Progress */}
                  <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl">Your Progress Overview</CardTitle>
                          <CardDescription>
                            {analysis.progressTrend === 'improving' && 'Great job! You\'re making steady progress.'}
                            {analysis.progressTrend === 'stable' && 'You\'re maintaining your level. Time to push forward!'}
                            {analysis.progressTrend === 'declining' && 'Let\'s get back on track with focused practice.'}
                          </CardDescription>
                        </div>
                        <div className="h-12 w-12 rounded-xl bg-accent-teal/10 flex items-center justify-center">
                          <span className="text-2xl">{getTrendIcon(analysis.progressTrend)}</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-lg mb-4">
                        {analysis.progressTrend === 'improving' && 'Great job! You\'re making steady progress.'}
                        {analysis.progressTrend === 'stable' && 'You\'re maintaining your level. Time to push forward!'}
                        {analysis.progressTrend === 'declining' && 'Let\'s get back on track with focused practice.'}
                      </p>
                      <div className="space-y-3">
                        {analysis.improvementTips.map((tip, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm">
                            <Target className="h-4 w-4 text-accent-teal mt-0.5" />
                            <span>{tip}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Mistake Patterns List */}
                  <div>
                    <h2 className="text-lg font-semibold mb-4">Common Mistake Patterns</h2>
                    <div className="space-y-3">
                      {analysis.patterns.map((pattern) => (
                        <motion.div
                          key={pattern.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <Card 
                            hover
                            className={cn(
                              'cursor-pointer transition-all',
                              selectedPattern?.id === pattern.id
                                ? 'border-accent-teal shadow-lg'
                                : ''
                            )}
                            onClick={() => setSelectedPattern(pattern)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-3">
                                  <span className="text-2xl">{getTypeIcon(pattern.type)}</span>
                                  <div>
                                    <h3 className="font-medium">{pattern.description}</h3>
                                    <p className="text-xs text-muted-foreground capitalize">{pattern.type}</p>
                                  </div>
                                </div>
                                <Badge className={cn('rounded-full px-2 py-0.5 text-xs', getSeverityColor(pattern.severity))}>
                                  {pattern.severity}
                                </Badge>
                              </div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <AlertTriangle className="h-4 w-4 text-orange-500" />
                                  <span className="text-sm">Frequency: {pattern.frequency}%</span>
                                </div>
                                <Progress value={pattern.frequency} className="w-24 h-2" />
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Targeted Exercises */}
                  <div>
                    <h2 className="text-lg font-semibold mb-4">Recommended Practice</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {analysis.targetedExercises.map((exercise) => (
                        <Link key={exercise.id} href={exercise.href}>
                          <Card hover className="h-full transition-all">
                            <CardContent className="p-4">
                              <h3 className="font-medium mb-1">{exercise.title}</h3>
                              <p className="text-sm text-muted-foreground mb-3">
                                {exercise.description}
                              </p>
                              <div className="flex items-center gap-3">
                                <Badge variant="outline" className="rounded-full px-2 py-0.5 text-xs">
                                  {exercise.estimatedTime} min
                                </Badge>
                                <Badge variant="secondary" className="rounded-full px-2 py-0.5 text-xs">
                                  {exercise.type}
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column - Pattern Details */}
                <div>
                  <AnimatePresence mode="wait">
                    {selectedPattern && (
                      <motion.div
                        key={selectedPattern.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                      >
                        <Card hover className="sticky top-24">
                          <CardHeader>
                            <CardTitle className="text-lg">Pattern Details</CardTitle>
                            <CardDescription>Focus on this pattern to improve</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div>
                              <h3 className="font-medium mb-2">{selectedPattern.description}</h3>
                              <div className="flex items-center gap-3 text-sm">
                                <Badge className={getSeverityColor(selectedPattern.severity)}>
                                  {selectedPattern.severity} severity
                                </Badge>
                                <span className="text-muted-foreground">
                                  {selectedPattern.frequency}% frequency
                                </span>
                              </div>
                            </div>

                            <div>
                              <h4 className="text-sm font-medium mb-2">Common Examples</h4>
                              <div className="space-y-2">
                                {selectedPattern.examples.map((example, i) => (
                                  <div
                                    key={i}
                                    className="p-2 bg-muted/50 rounded-lg text-sm font-mono"
                                  >
                                    {example}
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="pt-4 border-t space-y-3">
                              <p className="text-sm text-muted-foreground">
                                Focus on this pattern during your practice sessions for faster improvement.
                              </p>
                              <Button
                                onClick={() => generateCustomLesson(selectedPattern)}
                                disabled={isGeneratingLesson}
                                className="w-full"
                                size="sm"
                                variant="default"
                              >
                                <GraduationCap className="h-4 w-4 mr-2" />
                                Practice This Pattern
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Refresh Button */}
              <div className="text-center mt-8">
                <Button
                  variant="outline"
                  onClick={analyzeMistakes}
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Re-analyze Mistakes
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Custom Lesson Modal */}
        <AnimatePresence>
          {showCustomLesson && customLessons.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  resetLesson();
                }
              }}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-2xl"
              >
                <Card className="border-primary/20">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl">
                        Practice: {selectedPattern?.description}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={resetLesson}
                          className="h-8 w-8"
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <Progress 
                      value={(lessonProgress.currentQuestion / lessonProgress.totalQuestions) * 100} 
                      className="h-2 mt-2"
                    />
                    <p className="text-sm text-muted-foreground mt-2">
                      Question {lessonProgress.currentQuestion + 1} of {lessonProgress.totalQuestions}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {isGeneratingLesson ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="text-center space-y-4">
                          <Brain className="h-10 w-10 text-primary mx-auto animate-pulse" />
                          <p className="text-muted-foreground">
                            Creating targeted exercises...
                          </p>
                        </div>
                      </div>
                    ) : lessonProgress.completed ? (
                      // Results Screen
                      <div className="text-center space-y-6">
                        <div className="space-y-2">
                          <h3 className="text-2xl font-bold">
                            Lesson Complete!
                          </h3>
                          <div className="text-5xl font-bold text-primary">
                            {Math.round((lessonProgress.correctAnswers / lessonProgress.totalQuestions) * 100)}%
                          </div>
                          <p className="text-muted-foreground">
                            You got {lessonProgress.correctAnswers} out of {lessonProgress.totalQuestions} correct
                          </p>
                        </div>
                        <div className="space-y-3">
                          <Button
                            onClick={() => generateCustomLesson(selectedPattern!)}
                            className="w-full"
                          >
                            <Play className="h-4 w-4 mr-2" />
                            Practice Again
                          </Button>
                          <Button
                            variant="outline"
                            onClick={resetLesson}
                            className="w-full"
                          >
                            Back to Analysis
                          </Button>
                        </div>
                      </div>
                    ) : customLessons[lessonProgress.currentQuestion] && (
                      // Question Screen
                      <div className="space-y-6">
                        <div>
                          <div className="flex items-start justify-between mb-4">
                            <h3 className="text-lg font-medium">
                              {customLessons[lessonProgress.currentQuestion].question}
                            </h3>
                          </div>
                          
                          {/* Different input types based on question type */}
                          {customLessons[lessonProgress.currentQuestion].type === 'multiple-choice' && 
                           customLessons[lessonProgress.currentQuestion].options ? (
                            <div className="space-y-2">
                              {customLessons[lessonProgress.currentQuestion].options!.map((option, i) => (
                                <button
                                  key={i}
                                  onClick={() => {
                                    setUserAnswer(option);
                                    handleAnswer(option);
                                  }}
                                  disabled={showFeedback}
                                  className={cn(
                                    'w-full text-left p-3 rounded-lg border transition-all',
                                    showFeedback && option === customLessons[lessonProgress.currentQuestion].correctAnswer
                                      ? 'border-green-500 bg-green-500/10'
                                      : showFeedback && option === userAnswer && !isCorrect
                                      ? 'border-red-500 bg-red-500/10'
                                      : 'border-border hover:border-primary/50'
                                  )}
                                >
                                  <span className="flex items-center gap-2">
                                    {showFeedback && option === customLessons[lessonProgress.currentQuestion].correctAnswer && (
                                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                                    )}
                                    {showFeedback && option === userAnswer && !isCorrect && (
                                      <XCircle className="h-4 w-4 text-red-500" />
                                    )}
                                    {option}
                                  </span>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {/* Accent Bank */}
                              <div className="space-y-2">
                                <p className="text-xs text-muted-foreground">Click to insert accented characters:</p>
                                <div className="flex flex-wrap gap-1">
                                  {selectedLanguage === 'it' ? (
                                    // Italian accents
                                    ['à', 'è', 'é', 'ì', 'ò', 'ù', 'À', 'È', 'É', 'Ì', 'Ò', 'Ù'].map(char => (
                                      <button
                                        key={char}
                                        type="button"
                                        onClick={() => setUserAnswer(prev => prev + char)}
                                        disabled={showFeedback}
                                        className="px-3 py-1.5 text-sm border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                        {char}
                                      </button>
                                    ))
                                  ) : (
                                    // Spanish accents
                                    ['á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ', 'Á', 'É', 'Í', 'Ó', 'Ú', 'Ü', 'Ñ', '¿', '¡'].map(char => (
                                      <button
                                        key={char}
                                        type="button"
                                        onClick={() => setUserAnswer(prev => prev + char)}
                                        disabled={showFeedback}
                                        className="px-3 py-1.5 text-sm border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                        {char}
                                      </button>
                                    ))
                                  )}
                                </div>
                              </div>
                              
                              <Input
                                value={userAnswer}
                                onChange={(e) => setUserAnswer(e.target.value)}
                                onKeyPress={(e) => {
                                  if (e.key === 'Enter' && !showFeedback) {
                                    handleAnswer(userAnswer);
                                  }
                                }}
                                placeholder="Type your answer..."
                                disabled={showFeedback}
                                className={cn(
                                  showFeedback && isCorrect && 'border-green-500',
                                  showFeedback && !isCorrect && 'border-red-500'
                                )}
                              />
                              {!showFeedback && (
                                <Button
                                  onClick={() => handleAnswer(userAnswer)}
                                  disabled={!userAnswer.trim()}
                                  className="w-full"
                                >
                                  Check Answer
                                </Button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Feedback */}
                        <AnimatePresence>
                          {showFeedback && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className={cn(
                                'p-4 rounded-lg',
                                isCorrect ? 'bg-green-500/10' : 'bg-red-500/10'
                              )}
                            >
                              <div className="flex items-start gap-3">
                                {isCorrect ? (
                                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                                ) : (
                                  <XCircle className="h-5 w-5 text-red-500 mt-0.5" />
                                )}
                                <div className="space-y-2">
                                  <p className="font-medium">
                                    {isCorrect ? 'Correct!' : 'Not quite right'}
                                  </p>
                                  {!isCorrect && (
                                    <p className="text-sm">
                                      The correct answer is: <strong>{customLessons[lessonProgress.currentQuestion].correctAnswer}</strong>
                                    </p>
                                  )}
                                  <p className="text-sm text-muted-foreground">
                                    {customLessons[lessonProgress.currentQuestion].explanation}
                                  </p>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {showFeedback && (
                          <Button
                            onClick={nextQuestion}
                            className="w-full"
                          >
                            {lessonProgress.currentQuestion < lessonProgress.totalQuestions - 1
                              ? 'Next Question'
                              : 'See Results'}
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
