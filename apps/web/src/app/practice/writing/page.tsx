'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Send, Sparkles, RefreshCw, PenTool } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserProgressStore } from '@/store/user-progress';
import { useSettingsStore } from '@/store/settings';
import { getLanguageDisplayName } from '@/lib/language-utils';
import { WritingFeedbackUI } from '@/components/ui/writing-feedback';
import { WritingExampleUI } from '@/components/ui/writing-example';
import type { WritingFeedbackResponse, WritingExampleResponse } from '@/lib/ai-practice-schemas';

interface WritingPrompt {
  id: string;
  type: 'email' | 'text' | 'essay' | 'letter';
  scenario: string;
  context: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

const writingPrompts: WritingPrompt[] = [
  {
    id: '1',
    type: 'email',
    scenario: 'Book a hotel room',
    context: 'You want to book a room for 3 nights in Rome next month',
    difficulty: 'beginner'
  },
  {
    id: '2',
    type: 'text',
    scenario: 'Invite a friend to dinner',
    context: 'Casual invitation to your Italian friend for dinner this weekend',
    difficulty: 'beginner'
  },
  {
    id: '3',
    type: 'email',
    scenario: 'Job application',
    context: 'Apply for a marketing position at an Italian company',
    difficulty: 'advanced'
  },
  {
    id: '4',
    type: 'letter',
    scenario: 'Thank you note',
    context: 'Thank your host family after staying with them',
    difficulty: 'intermediate'
  },
  {
    id: '5',
    type: 'essay',
    scenario: 'My favorite city',
    context: 'Write about why you love visiting Florence',
    difficulty: 'intermediate'
  }
];

interface Suggestion {
  type: 'grammar' | 'style' | 'vocabulary' | 'culture';
  text: string;
  original: string;
  suggestion: string;
}

export default function WritingAssistantPage() {
  const { selectedLanguage } = useUserProgressStore();
  const { selectedModel } = useSettingsStore();
  const [currentPrompt, setCurrentPrompt] = useState<WritingPrompt>(writingPrompts[0]);
  const [userText, setUserText] = useState('');
  const [writingFeedback, setWritingFeedback] = useState<WritingFeedbackResponse | null>(null);
  const [writingExample, setWritingExample] = useState<WritingExampleResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingExample, setIsGeneratingExample] = useState(false);
  const [tone, setTone] = useState<'formal' | 'informal'>('formal');
  const [showExample, setShowExample] = useState(false);
  
  const targetLang = getLanguageDisplayName(selectedLanguage);

  const analyzeText = async () => {
    if (!userText.trim() || isAnalyzing) return;
    
    setIsAnalyzing(true);
    setWritingFeedback(null);
    
    try {
      const response = await fetch('/api/ai/writing-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userText,
          targetLanguage: targetLang,
          writingType: currentPrompt.type,
          scenario: currentPrompt.scenario,
          context: currentPrompt.context,
          difficulty: currentPrompt.difficulty,
          tone,
          model: selectedModel
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze text');
      }

      const data = await response.json();
      setWritingFeedback(data.response);
    } catch (error) {
      console.error('Error analyzing text:', error);
      // Could add toast notification here
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateExample = async () => {
    setIsGeneratingExample(true);
    setWritingExample(null);
    
    try {
      const response = await fetch('/api/ai/writing-example', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetLanguage: targetLang,
          writingType: currentPrompt.type,
          scenario: currentPrompt.scenario,
          context: currentPrompt.context,
          difficulty: currentPrompt.difficulty,
          tone,
          model: selectedModel
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate example');
      }

      const data = await response.json();
      setWritingExample(data.response);
      setShowExample(true);
    } catch (error) {
      console.error('Error generating example:', error);
      // Could add toast notification here
    } finally {
      setIsGeneratingExample(false);
    }
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    // Could add toast notification here
    console.log('Copied to clipboard:', text);
  };

  const handleUseAsTemplate = (text: string) => {
    setUserText(text);
    setShowExample(false);
  };

  const handlePromptChange = (prompt: WritingPrompt) => {
    setCurrentPrompt(prompt);
    setUserText('');
    setWritingFeedback(null);
    setWritingExample(null);
    setShowExample(false);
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
              <h1 className="text-xl font-semibold tracking-tight">Smart Writing Assistant</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                AI-powered {targetLang} writing help
              </p>
            </div>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
            <PenTool className="h-3 w-3" />
            Real-time Analysis
          </Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Writing Area */}
          <div className="space-y-4">
            {/* Prompt Selection */}
            <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Writing Prompt</CardTitle>
                <CardDescription>Choose a scenario to practice</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  value={currentPrompt.id}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                    const prompt = writingPrompts.find(p => p.id === e.target.value);
                    if (prompt) handlePromptChange(prompt);
                  }}
                  className="w-full p-3 rounded-xl border bg-background"
                >
                  {writingPrompts.map(prompt => (
                    <option key={prompt.id} value={prompt.id}>
                      {prompt.type.charAt(0).toUpperCase() + prompt.type.slice(1)}: {prompt.scenario}
                    </option>
                  ))}
                </select>
                
                <div className="bg-secondary/50 rounded-xl p-4">
                  <p className="text-sm font-medium mb-1">{currentPrompt.scenario}</p>
                  <p className="text-xs text-muted-foreground">{currentPrompt.context}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary" className="rounded-full px-2 py-0.5 text-xs">
                      {currentPrompt.type}
                    </Badge>
                    <Badge variant="outline" className="rounded-full px-2 py-0.5 text-xs">
                      {currentPrompt.difficulty}
                    </Badge>
                  </div>
                </div>

                {/* Tone Selection */}
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Tone:</span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={tone === 'formal' ? 'default' : 'outline'}
                      onClick={() => setTone('formal')}
                    >
                      Formal
                    </Button>
                    <Button
                      size="sm"
                      variant={tone === 'informal' ? 'default' : 'outline'}
                      onClick={() => setTone('informal')}
                    >
                      Informal
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Text Input */}
            <Card hover>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Your Text</CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={generateExample}
                    disabled={isGeneratingExample}
                  >
                    {isGeneratingExample ? (
                      <>
                        <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3 w-3 mr-1" />
                        Generate Example
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  value={userText}
                  onChange={(e) => setUserText(e.target.value)}
                  placeholder={`Write your ${currentPrompt.type} in ${targetLang}...`}
                  className="min-h-[300px] text-base"
                />
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    {userText.split(' ').filter(w => w.trim()).length} words
                  </span>
                  <Button
                    onClick={analyzeText}
                    disabled={!userText.trim() || isAnalyzing}
                    variant="default"
                  >
                    {isAnalyzing ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Analyze Text
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Analysis Results */}
          <div className="space-y-4">
            {/* Writing Feedback */}
            {writingFeedback && (
              <WritingFeedbackUI 
                feedback={writingFeedback}
                originalText={userText}
                onCopy={handleCopyText}
              />
            )}
            
            {/* Writing Example */}
            {showExample && writingExample && (
              <WritingExampleUI 
                example={writingExample}
                onCopy={handleCopyText}
                onUseAsTemplate={handleUseAsTemplate}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
