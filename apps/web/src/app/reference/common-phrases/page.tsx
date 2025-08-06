'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Loader2, Sparkles, MessageSquare, Volume2, Plus, ChevronRight } from 'lucide-react';
import { useUserProgressStore } from '@/store/user-progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { aiServiceClient } from '@/lib/ai-service-client';
import { useSettingsStore } from '@/store/settings';
import { getLanguageDisplayName } from '@/lib/language-utils';

// Define types for the loaded reference data
interface PhraseItem {
    target: string;
    english: string;
}

interface PhraseCategory {
    category: string;
    items: PhraseItem[];
}

interface ReferenceData {
    title: string;
    phrases: PhraseCategory[];
}

export default function CommonPhrasesPage() {
    const selectedLanguage = useUserProgressStore((state) => state.selectedLanguage);
    const [data, setData] = useState<ReferenceData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    // AI features state
    const [selectedPhrase, setSelectedPhrase] = useState<PhraseItem | null>(null);
    const [aiContext, setAiContext] = useState('');
    const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [customSituation, setCustomSituation] = useState('');
    const [phraseExplanation, setPhraseExplanation] = useState('');
    const [playingPhraseKey, setPlayingPhraseKey] = useState<string | null>(null);
    
    // Get speech settings
    const { 
        speechProvider,
        openaiVoice,
        lmntVoice,
        elevenLabsVoice 
    } = useSettingsStore();
    
    const targetLang = getLanguageDisplayName(selectedLanguage);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            setData(null);
            const lang = selectedLanguage || 'it';
            const filePath = `/data/reference_${lang}.json`;

            try {
                const response = await fetch(filePath);
                if (!response.ok) {
                    throw new Error(`Failed to fetch ${filePath}: ${response.statusText}`);
                }
                const jsonData: ReferenceData = await response.json();
                setData(jsonData);
            } catch (err: any) {
                console.error("Error loading reference data:", err);
                setError(`Could not load reference data. ${err.message || ''}`);
                setData(null);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [selectedLanguage]);

    const handlePhraseClick = async (phrase: PhraseItem) => {
        setSelectedPhrase(phrase);
        setPhraseExplanation('');
        setIsGenerating(true);
        
        try {
            const prompt = `Explain the ${targetLang} phrase "${phrase.target}" (${phrase.english}). Include:
1. When to use this phrase
2. Cultural context if relevant
3. Pronunciation tips
4. Similar alternative phrases
Keep it concise and helpful.`;
            
            const response = await aiServiceClient.generate(prompt, {
                temperature: 0.3,
                max_tokens: 200
            });
            
            setPhraseExplanation(response);
        } catch (error) {
            console.error('Error getting phrase explanation:', error);
            setPhraseExplanation('Unable to generate explanation at this time.');
        } finally {
            setIsGenerating(false);
        }
    };

    const generateCustomPhrases = async () => {
        if (!customSituation.trim() || isGenerating) return;
        
        setIsGenerating(true);
        setAiSuggestions([]);
        
        try {
            const prompt = `Generate 5 useful ${targetLang} phrases for the situation: "${customSituation}". 
For each phrase, provide:
- The ${targetLang} phrase
- English translation
- When to use it
Format as a numbered list.`;
            
            const response = await aiServiceClient.generate(prompt, {
                temperature: 0.5,
                max_tokens: 300
            });
            
            // Parse the response into suggestions
            const lines = response.split('\n').filter(line => line.trim());
            setAiSuggestions(lines);
        } catch (error) {
            console.error('Error generating phrases:', error);
            setAiSuggestions(['Unable to generate phrases at this time.']);
        } finally {
            setIsGenerating(false);
        }
    };

    const speakPhrase = async (text: string, key: string) => {
        if (playingPhraseKey === key) {
            // Stop if already playing
            setPlayingPhraseKey(null);
            return;
        }
        
        setPlayingPhraseKey(key);
        try {
            await speechService.generateAndPlaySpeech(text, {
                provider: speechProvider,
                voice: speechProvider === 'openai' ? openaiVoice : 
                       speechProvider === 'lmnt' ? lmntVoice : 
                       elevenLabsVoice
            });
        } catch (error) {
            console.error('Failed to play speech:', error);
        } finally {
            setPlayingPhraseKey(null);
        }
    };

    const pageTitle = data?.title || "Common Phrases";

    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
            <header className="bg-background/50 backdrop-blur-md border-b border-border/50 sticky top-0 z-50">
                <div className="container mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3 sm:gap-4">
                        <Link href="/reference">
                            <Button variant="ghost" size="icon" className="rounded-lg min-h-[44px] min-w-[44px] sm:h-9 sm:w-9">
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-lg sm:text-xl font-semibold">{pageTitle}</h1>
                            <p className="text-xs text-muted-foreground hidden sm:block">
                                Essential phrases with AI assistance
                            </p>
                        </div>
                    </div>
                    <Badge variant="outline" className="hidden sm:flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        AI-Enhanced
                    </Badge>
                </div>
            </header>

            <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-6xl">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Phrases Section */}
                    <div className="lg:col-span-2 space-y-4">
                        {isLoading && (
                            <Card className="p-8">
                                <div className="flex items-center justify-center">
                                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                                    <span className="ml-2 text-muted-foreground">Loading phrases...</span>
                                </div>
                            </Card>
                        )}
                        
                        {error && (
                            <Card className="bg-destructive/10 border-destructive">
                                <CardHeader>
                                    <CardTitle className="text-destructive text-lg">Error Loading Data</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-destructive/90">{error}</p>
                                </CardContent>
                            </Card>
                        )}

                        {data && !isLoading && !error && (
                            <Accordion type="multiple" defaultValue={[data.phrases[0]?.category]} className="w-full space-y-2">
                                {data.phrases.map((category) => (
                                    <AccordionItem 
                                        key={category.category} 
                                        value={category.category} 
                                        className="border border-border/50 bg-card/50 backdrop-blur-sm rounded-lg shadow-sm"
                                    >
                                        <AccordionTrigger className="px-4 py-3 text-base font-medium hover:no-underline">
                                            <div className="flex items-center justify-between w-full pr-2">
                                                <span>{category.category}</span>
                                                <Badge variant="secondary" className="text-xs">
                                                    {category.items.length} phrases
                                                </Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="px-4 pt-0 pb-3">
                                            <ul className="list-none space-y-2 divide-y divide-border/50">
                                                {category.items.map((item, index) => (
                                                    <motion.li 
                                                        key={index} 
                                                        className="pt-2 group"
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        transition={{ delay: index * 0.05 }}
                                                    >
                                                        <button
                                                            onClick={() => handlePhraseClick(item)}
                                                            className="w-full text-left hover:bg-muted/50 rounded-lg p-2 -mx-2 transition-colors"
                                                        >
                                                            <div className="flex justify-between items-start">
                                                                <div className="flex-1">
                                                                    <span className="font-medium text-primary block">
                                                                        {item.target}
                                                                    </span>
                                                                    <span className="text-sm text-muted-foreground">
                                                                        {item.english}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-7 w-7"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            speakPhrase(item.target, `${category.category}-${index}`);
                                                                        }}
                                                                    >
                                                                        <Volume2 className="h-3.5 w-3.5" />
                                                                    </Button>
                                                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                                                </div>
                                                            </div>
                                                        </button>
                                                    </motion.li>
                                                ))}
                                            </ul>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        )}
                    </div>

                    {/* AI Assistant Sidebar */}
                    <div className="space-y-4">
                        {/* Custom Phrase Generator */}
                        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Plus className="h-5 w-5 text-primary" />
                                    Generate Custom Phrases
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <p className="text-sm text-muted-foreground">
                                    Describe a situation to get relevant phrases
                                </p>
                                <Input
                                    placeholder="e.g., ordering at a restaurant, asking for directions..."
                                    value={customSituation}
                                    onChange={(e) => setCustomSituation(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && generateCustomPhrases()}
                                />
                                <Button 
                                    onClick={generateCustomPhrases}
                                    disabled={isGenerating || !customSituation.trim()}
                                    className="w-full"
                                    size="sm"
                                >
                                    {isGenerating ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="h-4 w-4 mr-2" />
                                            Generate Phrases
                                        </>
                                    )}
                                </Button>

                                {/* AI Suggestions */}
                                <AnimatePresence>
                                    {aiSuggestions.length > 0 && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="mt-4 p-3 bg-background/60 rounded-lg border border-border/50 space-y-2"
                                        >
                                            <h4 className="text-sm font-medium flex items-center gap-1">
                                                <MessageSquare className="h-3.5 w-3.5" />
                                                AI Suggestions
                                            </h4>
                                            <div className="text-sm space-y-2">
                                                {aiSuggestions.map((suggestion, index) => (
                                                    <p key={index} className="text-muted-foreground">
                                                        {suggestion}
                                                    </p>
                                                ))}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </CardContent>
                        </Card>

                        {/* Selected Phrase Details */}
                        <AnimatePresence>
                            {selectedPhrase && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                >
                                    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
                                        <CardHeader>
                                            <CardTitle className="text-lg flex items-center justify-between">
                                                <span className="flex items-center gap-2">
                                                    <Sparkles className="h-5 w-5 text-primary" />
                                                    Phrase Details
                                                </span>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() => speakPhrase(selectedPhrase.target, 'selected-phrase')}
                                                >
                                                    <Volume2 className="h-4 w-4" />
                                                </Button>
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="space-y-3">
                                            <div>
                                                <p className="font-medium text-primary">
                                                    {selectedPhrase.target}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {selectedPhrase.english}
                                                </p>
                                            </div>
                                            
                                            {isGenerating ? (
                                                <div className="flex items-center justify-center py-4">
                                                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                                </div>
                                            ) : phraseExplanation && (
                                                <div className="pt-3 border-t">
                                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                                        {phraseExplanation}
                                                    </p>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </main>
        </div>
    );
}
