'use client';

import { useState, useEffect } from 'react';
import { AIGrammarCheckExercise } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Loader2, AlertCircle, Lightbulb } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { aiServiceClient } from '@/lib/ai-service-client';

interface AIGrammarCheckExerciseProps {
  exercise: AIGrammarCheckExercise;
  onComplete: (correct: boolean) => void;
  onSkip: () => void;
  isWordBankEnabled: boolean;
}

interface SentenceAnalysis {
  sentence: string;
  isCorrect: boolean;
  correction?: string;
  explanation?: string;
}

export default function AIGrammarCheckExerciseComponent({
  exercise,
  onComplete,
  onSkip,
  isWordBankEnabled
}: AIGrammarCheckExerciseProps) {
  const [selectedSentences, setSelectedSentences] = useState<number[]>([]);
  const [analyses, setAnalyses] = useState<SentenceAnalysis[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hint, setHint] = useState<string>('');

  const toggleSentence = (index: number) => {
    if (showResults) return;
    
    setSelectedSentences(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  const handleGetHint = async () => {
    if (showHint || isAnalyzing) return;
    
    setIsAnalyzing(true);
    try {
      const hintPrompt = `Give a brief hint about the grammar focus "${exercise.grammarFocus}" in ${exercise.targetLanguage === 'it' ? 'Italian' : 'Spanish'} without revealing which specific sentences have errors. Keep it under 30 words.`;
      
      const generatedHint = await aiServiceClient.generate(hintPrompt, { temperature: 0.5 });
      setHint(generatedHint);
      setShowHint(true);
    } catch (error) {
      console.error('Error generating hint:', error);
      setHint('Think about the grammar rules you\'ve learned.');
      setShowHint(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCheckAnswers = async () => {
    setIsAnalyzing(true);
    
    try {
      const analysisPromises = exercise.sentences.map(async (sentence, index) => {
        const prompt = `Analyze this ${exercise.targetLanguage === 'it' ? 'Italian' : 'Spanish'} sentence for grammar errors, focusing on ${exercise.grammarFocus}:
"${sentence}"

Respond in JSON format:
{
  "isCorrect": true/false,
  "correction": "corrected sentence if wrong, null if correct",
  "explanation": "brief explanation of the error or why it's correct"
}`;

        try {
          const response = await aiServiceClient.generate(prompt, { temperature: 0.2 });
          const analysis = JSON.parse(response);
          return {
            sentence,
            isCorrect: analysis.isCorrect,
            correction: analysis.correction,
            explanation: analysis.explanation
          };
        } catch (error) {
          // Fallback analysis
          return {
            sentence,
            isCorrect: true,
            explanation: 'Could not analyze this sentence'
          };
        }
      });

      const results = await Promise.all(analysisPromises);
      setAnalyses(results);
      setShowResults(true);
    } catch (error) {
      console.error('Error analyzing sentences:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const calculateScore = () => {
    if (analyses.length === 0) return 0;
    
    let correct = 0;
    analyses.forEach((analysis, index) => {
      // User thinks it's incorrect if they selected it
      const userThinkIncorrect = selectedSentences.includes(index);
      const actuallyIncorrect = !analysis.isCorrect;
      
      if (userThinkIncorrect === actuallyIncorrect) {
        correct++;
      }
    });
    
    return (correct / analyses.length) * 100;
  };

  const handleComplete = () => {
    const score = calculateScore();
    onComplete(score >= 60); // Pass if 60% or more correct
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">{exercise.question}</h3>
        </div>

        <div className="bg-muted/50 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium mb-2">Grammar Focus:</p>
          <Badge variant="secondary">{exercise.grammarFocus}</Badge>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          Click on the sentences that you think have grammar errors.
        </p>

        {/* Hint section */}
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

        {/* Sentences */}
        <div className="space-y-3 mb-6">
          {exercise.sentences.map((sentence, index) => {
            const analysis = analyses[index];
            const isSelected = selectedSentences.includes(index);
            
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <button
                  onClick={() => toggleSentence(index)}
                  disabled={showResults || isAnalyzing}
                  className={cn(
                    "w-full text-left p-4 rounded-lg border-2 transition-all",
                    !showResults && isSelected && "border-orange-500 bg-orange-500/10",
                    !showResults && !isSelected && "border-border hover:border-muted-foreground",
                    showResults && analysis?.isCorrect && "border-green-500 bg-green-500/10",
                    showResults && !analysis?.isCorrect && "border-red-500 bg-red-500/10"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {!showResults && (
                        <div className={cn(
                          "w-5 h-5 rounded-full border-2",
                          isSelected ? "bg-orange-500 border-orange-500" : "border-muted-foreground"
                        )} />
                      )}
                      {showResults && analysis && (
                        analysis.isCorrect 
                          ? <CheckCircle className="h-5 w-5 text-green-500" />
                          : <XCircle className="h-5 w-5 text-red-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{sentence}</p>
                      {showResults && analysis && (
                        <>
                          {analysis.correction && (
                            <p className="text-sm text-green-600 dark:text-green-400 mt-2">
                              Correct: {analysis.correction}
                            </p>
                          )}
                          {analysis.explanation && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {analysis.explanation}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Results */}
        {showResults && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-muted rounded-lg p-4 mb-4"
          >
            <p className="font-medium mb-1">Your Score: {calculateScore().toFixed(0)}%</p>
            <p className="text-sm text-muted-foreground">
              {calculateScore() >= 60 
                ? "Great job! You've identified the grammar issues correctly."
                : "Keep practicing! Review the corrections and explanations above."}
            </p>
          </motion.div>
        )}

        {/* Action buttons */}
        <div className="flex justify-between">
          <div className="flex gap-2">
            <Button onClick={onSkip} variant="ghost">
              Skip
            </Button>
            {!showResults && !showHint && (
              <Button 
                onClick={handleGetHint} 
                variant="outline"
                disabled={isAnalyzing}
              >
                <Lightbulb className="h-4 w-4 mr-2" />
                Get Hint
              </Button>
            )}
          </div>
          {!showResults ? (
            <Button 
              onClick={handleCheckAnswers}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                'Check Answers'
              )}
            </Button>
          ) : (
            <Button onClick={handleComplete}>
              Continue
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
