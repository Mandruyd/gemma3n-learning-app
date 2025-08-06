'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, Mic, MicOff, Volume2, RefreshCw, Sparkles, Award, Target, Settings2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useUserProgressStore } from '@/store/user-progress';
import { aiServiceClient } from '@/lib/ai-service-client';
import { getLanguageDisplayName, getSpeechLanguageCode } from '@/lib/language-utils';
import { z } from 'zod';

// Pronunciation theme interfaces and constants
interface PronunciationTheme {
  id: string;
  title: string;
  description: string;
  icon: string;
}

const pronunciationThemes: PronunciationTheme[] = [
  { id: 'greetings', title: 'Greetings', description: 'Basic hello, goodbye, and polite phrases', icon: '👋' },
  { id: 'food', title: 'Food & Dining', description: 'Restaurant vocabulary and food names', icon: '🍝' },
  { id: 'travel', title: 'Travel', description: 'Airport, hotel, and transportation phrases', icon: '✈️' },
  { id: 'shopping', title: 'Shopping', description: 'Store interactions and purchases', icon: '🛍️' },
  { id: 'family', title: 'Family & Friends', description: 'Relationships and social interactions', icon: '👨‍👩‍👧‍👦' },
  { id: 'work', title: 'Work & Business', description: 'Professional vocabulary and phrases', icon: '💼' },
  { id: 'emergency', title: 'Emergency', description: 'Important safety and help phrases', icon: '🚨' },
  { id: 'numbers', title: 'Numbers & Time', description: 'Dates, time, and counting', icon: '🔢' },
  { id: 'custom', title: 'Custom Topic', description: 'Enter your own topic', icon: '✨' },
];

type Difficulty = 'easy' | 'medium' | 'hard';

const getDifficultyColor = (level: string) => {
  switch (level) {
    case 'easy': return 'text-accent-green bg-accent-green/10';
    case 'medium': return 'text-yellow-600 bg-yellow-600/10';
    case 'hard': return 'text-red-600 bg-red-600/10';
    default: return '';
  }
};

// Zod schema for AI-generated pronunciation challenges
const PronunciationChallengeSchema = z.object({
  text: z.string().describe('The phrase or word to pronounce'),
  difficulty: z.enum(['easy', 'medium', 'hard']).describe('Difficulty level'),
  tips: z.array(z.string()).describe('Array of pronunciation tips'),
  theme: z.string().describe('Theme category like greetings, food, travel, etc.')
});

const PronunciationChallengesSchema = z.object({
  challenges: z.array(PronunciationChallengeSchema).min(1).max(10).describe('Array of pronunciation challenges')
});

interface PronunciationChallenge {
  text: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tips: string[];
  theme: string;
}

export default function PronunciationCoachPage() {
  const { selectedLanguage } = useUserProgressStore();
  
  // Setup interface state
  const [showSetup, setShowSetup] = useState(true);
  const [selectedTheme, setSelectedTheme] = useState<PronunciationTheme>(pronunciationThemes[0]);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [customTopic, setCustomTopic] = useState('');
  const [challengeCount, setChallengeCount] = useState(5);
  
  // Practice session state
  const [currentChallenge, setCurrentChallenge] = useState<PronunciationChallenge | null>(null);
  const [challenges, setChallenges] = useState<PronunciationChallenge[]>([]);
  const [currentChallengeIndex, setCurrentChallengeIndex] = useState(0);
  const [isLoadingChallenges, setIsLoadingChallenges] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  
  const recognitionRef = useRef<any>(null);
  const targetLang = getLanguageDisplayName(selectedLanguage);
  const langCode = getSpeechLanguageCode(selectedLanguage);

  // Generate AI challenges for the selected language
  const generateChallenges = useCallback(async () => {
    setIsLoadingChallenges(true);
    try {
      const topic = selectedTheme.id === 'custom' && customTopic 
        ? customTopic 
        : selectedTheme.title;

      const prompt = `Generate ${challengeCount} pronunciation challenges for ${targetLang} language learning.
Focus on the theme: ${topic}
Difficulty level: ${difficulty}

Include a variety of practical words and phrases related to ${topic}.
${selectedTheme.id === 'custom' ? `Make sure all content relates to: ${customTopic}` : ''}

Each challenge should have:
- text: the word or phrase to pronounce
- difficulty: "${difficulty}"
- tips: array of 2-3 specific pronunciation tips
- theme: "${topic}"

Make the challenges practical and commonly used phrases/words for ${difficulty} level learners.`;

      // Use structured generation with Zod schema
      const result = await aiServiceClient.generateWithSchema(prompt, PronunciationChallengesSchema, {
        temperature: 0.7,
        max_tokens: Math.max(1200, challengeCount * 150) // Scale tokens with challenge count
      });

      // Ensure we have the right number of challenges
      const finalChallenges = result.challenges.slice(0, challengeCount);
      
      setChallenges(finalChallenges);
      setCurrentChallenge(finalChallenges[0]);
      setCurrentChallengeIndex(0);
      setShowSetup(false); // Hide setup and show practice interface
    } catch (error) {
      console.error('Error generating challenges:', error);
      // Fallback to basic challenges based on language and theme
      const getFallbackChallenges = (lang: string, theme: string): PronunciationChallenge[] => {
        const baseChallenges = {
          Italian: {
            greetings: [
              { text: 'Buongiorno', difficulty: 'easy' as const, tips: ['Roll the "r" in giorno', 'Stress on "gior"'], theme: 'greetings' },
              { text: 'Come stai?', difficulty: 'medium' as const, tips: ['Soft "c" sound', 'Clear vowels'], theme: 'greetings' },
              { text: 'Arrivederci', difficulty: 'medium' as const, tips: ['Double "r" sound', 'Clear final "i"'], theme: 'greetings' },
            ],
            food: [
              { text: 'Vorrei un caffè', difficulty: 'medium' as const, tips: ['Roll the double "r"', 'È is open e'], theme: 'food' },
              { text: 'La pizza', difficulty: 'easy' as const, tips: ['Double z sound', 'Clear "a" vowels'], theme: 'food' },
              { text: 'Un gelato', difficulty: 'easy' as const, tips: ['Clear vowels', 'Soft "g"'], theme: 'food' },
            ],
            travel: [
              { text: 'Dove la stazione?', difficulty: 'medium' as const, tips: ['Clear vowels', 'Soft "z" in stazione'], theme: 'travel' },
              { text: 'Un biglietto', difficulty: 'hard' as const, tips: ['Double "l" sound', 'Clear "gli"'], theme: 'travel' },
            ],
            default: [
              { text: 'Grazie', difficulty: 'easy' as const, tips: ['Soft "zie"', 'Clear vowels'], theme: 'polite phrases' },
              { text: 'Prego', difficulty: 'easy' as const, tips: ['Roll the "r"', 'Open "e" sound'], theme: 'polite phrases' },
            ]
          },
          Spanish: {
            greetings: [
              { text: 'Buenos días', difficulty: 'easy' as const, tips: ['Soft d in días', 'Stress on "dí"'], theme: 'greetings' },
              { text: '¿Cómo estás?', difficulty: 'medium' as const, tips: ['Soft c sounds', 'Stress on "ás"'], theme: 'greetings' },
              { text: 'Hasta luego', difficulty: 'easy' as const, tips: ['Soft "h" (silent)', 'Clear vowels'], theme: 'greetings' },
            ],
            food: [
              { text: 'Una cerveza', difficulty: 'medium' as const, tips: ['Soft c sounds', 'Clear vowels'], theme: 'food' },
              { text: 'La paella', difficulty: 'hard' as const, tips: ['Double l sounds like "y"', 'Stress on "e"'], theme: 'food' },
              { text: 'El jamón', difficulty: 'medium' as const, tips: ['Silent "h"', 'Stress on "ón"'], theme: 'food' },
            ],
            travel: [
              { text: 'El aeropuerto', difficulty: 'hard' as const, tips: ['Roll the "r"', 'Clear vowel sounds'], theme: 'travel' },
              { text: 'Una habitación', difficulty: 'hard' as const, tips: ['Silent "h"', 'Stress on "ón"'], theme: 'travel' },
            ],
            default: [
              { text: 'Gracias', difficulty: 'easy' as const, tips: ['Clear pronunciation', 'Soft c'], theme: 'polite phrases' },
              { text: 'De nada', difficulty: 'easy' as const, tips: ['Clear vowels', 'Soft d'], theme: 'polite phrases' },
            ]
          }
        };

        const langChallenges = baseChallenges[lang as keyof typeof baseChallenges] || baseChallenges.Italian;
        const themeChallenges = langChallenges[theme as keyof typeof langChallenges] || langChallenges.default;
        
        // Adjust difficulty if needed
        const adjustedChallenges = themeChallenges.map(challenge => ({
          ...challenge,
          difficulty: difficulty as 'easy' | 'medium' | 'hard'
        }));
        
        return adjustedChallenges.slice(0, challengeCount);
      };

      const fallbackChallenges = getFallbackChallenges(targetLang, selectedTheme.id);
      setChallenges(fallbackChallenges);
      setCurrentChallenge(fallbackChallenges[0]);
      setCurrentChallengeIndex(0);
      setShowSetup(false);
    } finally {
      setIsLoadingChallenges(false);
    }
  }, [selectedLanguage, targetLang, selectedTheme, difficulty, customTopic, challengeCount]);

  useEffect(() => {
    // Initialize speech recognition
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = langCode;
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const result = event.results[0][0].transcript;
        console.log('Speech recognition result:', result);
        setTranscript(result);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
    }
  }, [langCode]);

  // Trigger analysis when transcript changes
  useEffect(() => {
    if (transcript && currentChallenge && !isAnalyzing) {
      console.log('Transcript changed, triggering analysis:', transcript);
      analyzeProninciution(transcript);
    }
  }, [transcript, currentChallenge, isAnalyzing]);

  /**
   * Simplified pronunciation analysis that focuses on word matching.
   * No complex AI analysis to avoid JSON parsing issues.
   */
  const analyzeProninciution = useCallback(async (userTranscript: string) => {
    if (!currentChallenge) return;
    
    console.log('Analysis started:', { userTranscript, target: currentChallenge.text });
    
    setIsAnalyzing(true);
    try {
      // Use enhanced word similarity calculation
      const similarity = calculateWordSimilarity(userTranscript.toLowerCase(), currentChallenge.text.toLowerCase());
      console.log('Word similarity calculated:', similarity);
      
      const isCorrectPhrase = similarity >= 65; // Minimum 65% similarity for word recognition
      console.log('Is correct phrase?', isCorrectPhrase);
      
      if (!isCorrectPhrase) {
        // User said the wrong words - provide specific feedback
        const cappedScore = Math.min(similarity, 40);
        console.log('Wrong words - setting score to:', cappedScore);
        setScore(cappedScore);
        setBestScore(prev => Math.max(prev, cappedScore));
        setFeedback(`❌ You said "${userTranscript}" but the target phrase is "${currentChallenge.text}"\n\n🔄 Please try saying the correct phrase.\n\n💡 Listen to the example again and repeat exactly what you hear.`);
        setAttempts(prev => prev + 1);
        return;
      }

      // If words are correct, give a good score based on similarity
      const finalScore = Math.max(70, similarity); // Minimum 70% if words are correct
      console.log('Words correct, final score:', finalScore);
      setScore(finalScore);
      setBestScore(prev => Math.max(prev, finalScore));
      
      // Simple positive feedback without AI
      if (finalScore >= 95) {
        setFeedback(`✅ Excellent! Perfect pronunciation of "${currentChallenge.text}"`);
      } else if (finalScore >= 85) {
        setFeedback(`✅ Great job! You said "${currentChallenge.text}" correctly with good pronunciation.`);
      } else {
        setFeedback(`✅ Good! You said the correct phrase. Keep practicing for even better pronunciation.`);
      }
      
      setAttempts(prev => prev + 1);
    } catch (error) {
      console.error('Error analyzing pronunciation:', error);
      const similarity = calculateWordSimilarity(userTranscript.toLowerCase(), currentChallenge.text.toLowerCase());
      
      if (similarity >= 65) {
        const finalScore = Math.max(70, similarity);
        setScore(finalScore);
        setBestScore(prev => Math.max(prev, finalScore));
        setFeedback('✅ Good! You said the correct phrase. Keep practicing to improve your pronunciation.');
      } else {
        setScore(Math.min(similarity, 40));
        setBestScore(prev => Math.max(prev, Math.min(similarity, 40)));
        setFeedback(`❌ Please try saying "${currentChallenge.text}" exactly as shown.`);
      }
      setAttempts(prev => prev + 1);
    } finally {
      setIsAnalyzing(false);
    }
  }, [currentChallenge]);

  const calculateSimilarity = (str1: string, str2: string): number => {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 100;
    
    const editDistance = getEditDistance(longer, shorter);
    return Math.round(((longer.length - editDistance) / longer.length) * 100);
  };

  /**
   * Enhanced word matching that considers individual words and allows for minor spelling differences.
   * Returns a percentage score based on how many words match between user input and target phrase.
   */
  const calculateWordSimilarity = (userText: string, targetText: string): number => {
    console.log('Calculating word similarity:', { userText, targetText });
    
    // Clean and normalize both texts
    const cleanUser = userText.toLowerCase().replace(/[.,!?;:"']/g, '').trim();
    const cleanTarget = targetText.toLowerCase().replace(/[.,!?;:"']/g, '').trim();
    
    console.log('Cleaned texts:', { cleanUser, cleanTarget });
    
    // If texts are identical, return 100
    if (cleanUser === cleanTarget) {
      console.log('Texts are identical, returning 100');
      return 100;
    }
    
    // For single word comparisons, use direct similarity
    const userWords = cleanUser.split(/\s+/).filter(w => w.length > 0);
    const targetWords = cleanTarget.split(/\s+/).filter(w => w.length > 0);
    
    console.log('Words split:', { userWords, targetWords });
    
    if (targetWords.length === 0) return 0;
    
    // If both are single words, compare directly
    if (targetWords.length === 1 && userWords.length === 1) {
      const similarity = calculateSimilarity(userWords[0], targetWords[0]);
      console.log('Single word comparison:', similarity);
      return similarity;
    }
    
    // Count matching words (allow for minor spelling differences)
    let matchingWords = 0;
    for (const targetWord of targetWords) {
      const bestMatch = userWords.reduce((best, userWord) => {
        const similarity = calculateSimilarity(userWord, targetWord);
        return similarity > best ? similarity : best;
      }, 0);
      
      console.log(`Word "${targetWord}" best match score: ${bestMatch}`);
      
      // Consider word as matching if >70% similar (lowered threshold)
      if (bestMatch >= 70) {
        matchingWords++;
        console.log(`Word "${targetWord}" matches!`);
      }
    }
    
    console.log(`Matching words: ${matchingWords}/${targetWords.length}`);
    
    // Calculate percentage of words that match
    const wordMatchPercentage = (matchingWords / targetWords.length) * 100;
    
    // Also consider overall string similarity as a factor
    const overallSimilarity = calculateSimilarity(cleanUser, cleanTarget);
    
    // Return weighted combination: 70% word matching + 30% overall similarity
    const finalScore = Math.round(wordMatchPercentage * 0.7 + overallSimilarity * 0.3);
    
    console.log('Final similarity calculation:', {
      wordMatchPercentage,
      overallSimilarity,
      finalScore
    });
    
    return finalScore;
  };

  const getEditDistance = (str1: string, str2: string): number => {
    const matrix: number[][] = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  };

  const startRecording = () => {
    if (recognitionRef.current) {
      setTranscript('');
      setScore(null);
      setFeedback('');
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
    }
  };

  const playExample = () => {
    if ('speechSynthesis' in window && currentChallenge) {
      const utterance = new SpeechSynthesisUtterance(currentChallenge.text);
      utterance.lang = langCode;
      utterance.rate = 0.8;
      speechSynthesis.speak(utterance);
    }
  };

  const nextChallenge = () => {
    if (challenges.length === 0) return;
    
    if (currentChallengeIndex < challenges.length - 1) {
      const nextIndex = currentChallengeIndex + 1;
      setCurrentChallengeIndex(nextIndex);
      setCurrentChallenge(challenges[nextIndex]);
      setTranscript('');
      setScore(null);
      setFeedback('');
      setAttempts(0);
      setBestScore(0);
    } else {
      // Completed all challenges, go back to setup
      setShowSetup(true);
      setChallenges([]);
      setCurrentChallenge(null);
      setCurrentChallengeIndex(0);
      setTranscript('');
      setScore(null);
      setFeedback('');
      setAttempts(0);
      setBestScore(0);
    }
  };

  const goBackToSetup = () => {
    setShowSetup(true);
    setChallenges([]);
    setCurrentChallenge(null);
    setCurrentChallengeIndex(0);
    setTranscript('');
    setScore(null);
    setFeedback('');
    setAttempts(0);
    setBestScore(0);
  };

  const tryAgain = () => {
    setTranscript('');
    setScore(null);
    setFeedback('');
  };

  /**
   * Determines if user can proceed to next challenge.
   * Requires at least 70% score to proceed.
   */
  const canProceed = () => {
    return score !== null && score >= 70; // Require at least 70% to proceed
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-accent-green bg-accent-green/10';
      case 'medium': return 'text-yellow-600 bg-yellow-600/10';
      case 'hard': return 'text-red-600 bg-red-600/10';
      default: return '';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    if (score >= 50) return 'text-orange-600';
    return 'text-red-600';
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
              <h1 className="text-xl font-semibold tracking-tight">Pronunciation Coach</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                {showSetup 
                  ? `Choose your ${targetLang} practice session`
                  : `Challenge ${currentChallengeIndex + 1} of ${challenges.length} • ${selectedTheme.title}`
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!showSetup && currentChallenge && (
              <Button
                variant="ghost"
                size="sm"
                onClick={goBackToSetup}
                className="flex items-center gap-1"
              >
                <Settings2 className="h-4 w-4" />
                <span className="hidden sm:inline">New Session</span>
              </Button>
            )}
            <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
              <Mic className="h-3 w-3" />
              AI-Powered
            </Badge>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-4xl">
        {showSetup ? (
          /* Setup Interface */
          <div className="space-y-6">
            {/* Header Card */}
            <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
              <CardHeader>
                <CardTitle className="text-2xl">Choose Your Practice Session</CardTitle>
                <CardDescription>Select a theme, difficulty, and number of challenges to practice</CardDescription>
              </CardHeader>
            </Card>

            {/* Theme Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Practice Theme</CardTitle>
                <CardDescription>Choose what you'd like to practice</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {pronunciationThemes.map(theme => (
                    <button
                      key={theme.id}
                      onClick={() => setSelectedTheme(theme)}
                      className={cn(
                        'p-4 rounded-xl border-2 transition-all text-left hover:shadow-md',
                        selectedTheme.id === theme.id
                          ? 'border-accent-teal bg-accent-teal/10 text-foreground'
                          : 'border-border hover:border-border hover:bg-secondary/50 text-foreground'
                      )}
                    >
                      <div className="text-2xl mb-2">{theme.icon}</div>
                      <h3 className="font-medium text-sm text-foreground">{theme.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {theme.description}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Custom Topic Input */}
                {selectedTheme.id === 'custom' && (
                  <div className="space-y-2 mt-4">
                    <label htmlFor="custom-topic" className="text-sm font-medium">
                      Enter Your Topic
                    </label>
                    <input
                      id="custom-topic"
                      type="text"
                      placeholder="e.g., medical terms, business vocabulary, sports..."
                      value={customTopic}
                      onChange={(e) => setCustomTopic(e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                    />
                    <p className="text-xs text-muted-foreground">
                      Be specific! The AI will create pronunciation challenges based on your topic.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Settings Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Practice Settings</CardTitle>
                <CardDescription>Customize your practice session</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Difficulty Selection */}
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-foreground text-center">Difficulty Level</h3>
                  <div className="flex gap-2 justify-center">
                    {(['easy', 'medium', 'hard'] as const).map(level => (
                      <Button
                        key={level}
                        size="sm"
                        variant={difficulty === level ? 'default' : 'outline'}
                        onClick={() => setDifficulty(level)}
                        className={cn(
                          "rounded-full",
                          difficulty !== level && getDifficultyColor(level)
                        )}
                      >
                        {level.charAt(0).toUpperCase() + level.slice(1)}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Challenge Count */}
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-foreground text-center">Number of Challenges</h3>
                  <div className="flex gap-2 justify-center">
                    {[3, 5, 8, 10].map(count => (
                      <Button
                        key={count}
                        size="sm"
                        variant={challengeCount === count ? 'default' : 'outline'}
                        onClick={() => setChallengeCount(count)}
                        className="rounded-full"
                      >
                        {count}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Generate Button */}
                <div className="pt-4">
                  <Button
                    onClick={generateChallenges}
                    disabled={isLoadingChallenges || (selectedTheme.id === 'custom' && !customTopic.trim())}
                    className="w-full bg-accent-teal hover:bg-accent-teal/90"
                    size="lg"
                  >
                    {isLoadingChallenges ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        Generating Challenges...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Start Practice Session
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : isLoadingChallenges ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mr-4" />
            <span>Generating pronunciation challenges...</span>
          </div>
        ) : currentChallenge ? (
          <div className="space-y-6">
            {/* Challenge Card */}
            <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl">
                      {selectedTheme.icon} {selectedTheme.title}
                    </CardTitle>
                    <CardDescription>
                      Challenge {currentChallengeIndex + 1} of {challenges.length} • Practice saying this phrase
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={cn('rounded-full text-xs px-3 py-1', getDifficultyColor(currentChallenge.difficulty))}>
                      {currentChallenge.difficulty}
                    </Badge>
                  </div>
                </div>
                <Progress value={((currentChallengeIndex + 1) / challenges.length) * 100} className="h-2 mt-4" />
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Target Phrase */}
                <div className="text-center space-y-4">
                  <h2 className="text-3xl sm:text-4xl font-bold">
                    {currentChallenge.text}
                  </h2>
                  <Button
                    variant="outline"
                    size="default"
                    onClick={playExample}
                  >
                    <Volume2 className="h-4 w-4 mr-2" />
                    Listen to Example
                  </Button>
                  
                  {/* Debug button for testing - remove in production */}
                  {transcript && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => analyzeProninciution(transcript)}
                      className="text-xs"
                    >
                      🔍 Debug Analyze
                    </Button>
                  )}
                </div>

                {/* Tips */}
                <div className="bg-secondary/50 rounded-xl p-4 space-y-2">
                  <h3 className="font-medium flex items-center gap-2">
                    <div className="h-6 w-6 rounded-lg bg-accent-green/10 flex items-center justify-center">
                      <Target className="h-4 w-4 text-accent-green" />
                    </div>
                    Pronunciation Tips
                  </h3>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    {currentChallenge.tips.map((tip, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-accent-green">•</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Recording Controls */}
                <div className="flex flex-col items-center gap-4">
                  <Button
                    size="lg"
                    variant={isRecording ? 'destructive' : 'default'}
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isAnalyzing}
                    className="min-w-[200px]"
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="h-5 w-5 mr-2" />
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic className="h-5 w-5 mr-2" />
                        Start Recording
                      </>
                    )}
                  </Button>

                  {isRecording && (
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                      className="w-3 h-3 bg-red-500 rounded-full"
                    />
                  )}
                </div>

                {/* User Transcript */}
                <AnimatePresence>
                  {transcript && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className={cn(
                        "rounded-xl p-4",
                        score !== null && score < 65 
                          ? "bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800" 
                          : "bg-secondary/50"
                      )}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm text-muted-foreground">You said:</p>
                        {score !== null && score < 65 && (
                          <Badge variant="secondary" className="text-xs px-2 py-0.5 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 border-red-200 dark:border-red-700">
                            Wrong words
                          </Badge>
                        )}
                      </div>
                      <p className="text-lg font-medium">{transcript}</p>
                      {score !== null && score < 65 && (
                        <p className="text-sm text-red-600 dark:text-red-400 mt-2">
                          Expected: "{currentChallenge?.text}"
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Analysis Results */}
                <AnimatePresence>
                  {(score !== null || isAnalyzing) && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <Card hover>
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center justify-between">
                            <span className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-lg bg-accent-teal/10 flex items-center justify-center">
                                <Sparkles className="h-5 w-5 text-accent-teal" />
                              </div>
                              Analysis Results
                            </span>
                            {score !== null && (
                              <span className={cn('text-2xl font-bold', getScoreColor(score))}>
                                {score}%
                              </span>
                            )}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {isAnalyzing ? (
                            <div className="flex items-center justify-center py-8">
                              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                            </div>
                          ) : (
                            <>
                              <Progress value={score || 0} className="h-3" />
                              
                              {feedback && (
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                  <p className="whitespace-pre-wrap text-sm">{feedback}</p>
                                </div>
                              )}

                              <div className="flex items-center justify-between pt-4 border-t">
                                <div className="text-sm">
                                  <p className="text-muted-foreground">Attempts: {attempts}</p>
                                  <p className="text-muted-foreground">Best Score: {bestScore}%</p>
                                </div>
                                
                                <div className="flex items-center gap-2">
                                  {score !== null && score >= 90 && (
                                    <Badge variant="secondary" className="rounded-full px-3 py-1 bg-accent-green/10 text-accent-green border-accent-green/20">
                                      <Award className="h-3 w-3 mr-1" />
                                      Excellent!
                                    </Badge>
                                  )}
                                  
                                  {score !== null && score >= 70 && score < 90 && (
                                    <Badge variant="secondary" className="rounded-full px-3 py-1 bg-blue-500/10 text-blue-600 border-blue-500/20">
                                      <Target className="h-3 w-3 mr-1" />
                                      Good!
                                    </Badge>
                                  )}
                                  
                                  {score !== null && score < 70 && (
                                    <Badge variant="secondary" className="rounded-full px-3 py-1 bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                                      <RefreshCw className="h-3 w-3 mr-1" />
                                      Try Again
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Next Challenge Button */}
                <div className="flex justify-center gap-3 pt-4">
                  {score !== null && !canProceed() && (
                    <Button
                      variant="outline"
                      onClick={tryAgain}
                      className="border-yellow-600/20 text-yellow-600 hover:bg-yellow-600/10"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Try Again
                    </Button>
                  )}
                  
                  <Button
                    variant={canProceed() ? "default" : "ghost"}
                    onClick={nextChallenge}
                    disabled={!canProceed()}
                    className={canProceed() ? "bg-accent-green hover:bg-accent-green/90" : ""}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    {canProceed() 
                      ? (currentChallengeIndex >= challenges.length - 1 ? "Complete Session" : "Next Challenge")
                      : "Complete Current Challenge"
                    }
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <span>No challenges available. Please try refreshing the page.</span>
          </div>
        )}
      </main>
    </div>
  );
}
