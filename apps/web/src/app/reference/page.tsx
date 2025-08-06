'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button-el';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Search, Sparkles, Book, MessageSquare, Languages, Lightbulb, Loader2, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { aiServiceClient } from '@/lib/ai-service-client';
import { useUserProgressStore } from '@/store/user-progress';
import { getLanguageDisplayName } from '@/lib/language-utils';
import { AIResponseRenderer } from '@/components/ui/ai-response-renderer';
import { AIResponse, AIResponseContainer } from '@/types/ai-response';

// Enhanced reference topics with specialized content
const referenceTopics = [
  {
    title: "Verb Conjugations",
    description: "Complete conjugation tables for all tenses with interactive practice.",
    slug: "verb-conjugations",
    icon: Book,
    aiAction: "Conjugate a verb",
    features: ["Interactive tables", "All tenses", "Audio pronunciation", "Practice mode"]
  },
  {
    title: "Grammar Reference",
    description: "Comprehensive grammar rules with visual examples and exceptions.",
    slug: "grammar-reference", 
    icon: Lightbulb,
    aiAction: "Explain grammar",
    features: ["Visual charts", "Exception lists", "Rule patterns", "Comparison guides"]
  },
  {
    title: "Vocabulary Bank",
    description: "Categorized vocabulary lists with context and difficulty levels.",
    slug: "vocabulary-bank",
    icon: MessageSquare,
    aiAction: "Find vocabulary",
    features: ["Topic categories", "Difficulty levels", "Audio & images", "Usage examples"]
  },
  {
    title: "Cultural Context",
    description: "Cultural insights, customs, and context for better understanding.",
    slug: "cultural-context",
    icon: Languages,
    aiAction: "Explain culture",
    features: ["Cultural notes", "Social customs", "Regional differences", "Etiquette guides"]
  },
  {
    title: "False Friends",
    description: "Common mistakes and words that look similar but mean different things.",
    slug: "false-friends",
    icon: Search,
    aiAction: "Check similarities",
    features: ["Common mistakes", "Look-alike words", "Context differences", "Memory aids"]
  },
  {
    title: "Quick Reference Cards",
    description: "Printable reference cards for offline study and quick lookups.",
    slug: "reference-cards",
    icon: Book,
    aiAction: "Create flashcards",
    features: ["Printable cards", "Key phrases", "Grammar summaries", "Offline access"]
  },
];

// Interactive learning tools
const interactiveTools = [
  {
    title: "Verb Conjugator",
    description: "Enter any verb to see all conjugations",
    icon: Book,
    action: "conjugate"
  },
  {
    title: "Pronunciation Guide", 
    description: "Hear correct pronunciation of words",
    icon: MessageSquare,
    action: "pronounce"
  },
  {
    title: "Grammar Checker",
    description: "Check if your sentences are correct",
    icon: Lightbulb,
    action: "check"
  },
  {
    title: "Word Comparison",
    description: "Compare similar words and their usage",
    icon: Search,
    action: "compare"
  }
];

// AI Quick Actions
const aiQuickActions = [
  { label: "Translate a sentence", icon: Languages, action: "translate" },
  { label: "Check my grammar", icon: Book, action: "grammar" },
  { label: "Explain a word", icon: Search, action: "explain" },
  { label: "Practice phrases", icon: MessageSquare, action: "phrases" },
];

export default function ReferencePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<AIResponseContainer | null>(null);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const { selectedLanguage } = useUserProgressStore();
  
  const targetLang = getLanguageDisplayName(selectedLanguage);

  const handleAISearch = async () => {
    if (!searchQuery.trim() || isSearching) return;
    
    setIsSearching(true);
    setSearchResults(null);
    
    try {
      // Use the new structured response API
      const response = await aiServiceClient.generateStructured(
        searchQuery,
        targetLang,
        {
          temperature: 0.3,
          max_tokens: 1000
        }
      );
      
      setSearchResults(response);
    } catch (error) {
      console.error('AI search error:', error);
      setSearchResults({
        success: false,
        response: {
          type: 'error',
          confidence: 0,
          data: {
            message: "Sorry, I couldn't process your request. Please try again.",
            suggestions: ['Try rephrasing your question', 'Check your internet connection']
          }
        }
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleQuickAction = async (action: string) => {
    setActiveAction(action);
    let query = '';
    
    switch (action) {
      case 'translate':
        query = `Translate "I would like to order a coffee" to ${targetLang}`;
        break;
      case 'grammar':
        query = `Is "Io sono andato al mercato" grammatically correct?`;
        break;
      case 'explain':
        query = `What does "prego" mean in ${targetLang}?`;
        break;
      case 'phrases':
        query = `Common phrases for ordering food in ${targetLang}`;
        break;
    }
    
    setSearchQuery(query);
    // Auto-search with the new query
    setTimeout(async () => {
      if (query.trim()) {
        setIsSearching(true);
        try {
          const response = await aiServiceClient.generateStructured(
            query,
            targetLang,
            { temperature: 0.3, max_tokens: 1000 }
          );
          setSearchResults(response);
        } catch (error) {
          console.error('Quick action error:', error);
          setSearchResults({
            success: false,
            response: {
              type: 'error',
              confidence: 0,
              data: {
                message: "Sorry, I couldn't process your request. Please try again.",
                suggestions: ['Try rephrasing your question', 'Check your internet connection']
              }
            }
          });
        } finally {
          setIsSearching(false);
        }
      }
    }, 100);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:h-9 sm:w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                {targetLang} Learning Library WIP
              </h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                Comprehensive references, tools, and structured learning materials
              </p>
            </div>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
            <Sparkles className="h-3 w-3" />
            AI-Powered
          </Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* AI-Powered Quick Tools */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 sm:mb-12"
        >
          <Card className="border-accent-teal/20 bg-accent-teal/5 overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl sm:text-2xl flex items-center gap-2">
                <Sparkles className="h-5 w-5 sm:h-6 sm:w-6 text-accent-teal" />
                Quick Learning Tools
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Instant tools for specific learning tasks - perfect for focused study sessions
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Interactive Tools Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {interactiveTools.map((tool, index) => {
                  const Icon = tool.icon;
                  return (
                    <motion.button
                      key={tool.action}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      onClick={async () => {
                        let query = '';
                        switch (tool.action) {
                          case 'conjugate':
                            query = `Conjugate the verb "parlare" in all tenses`;
                            break;
                          case 'pronounce':
                            query = `How do you pronounce "buongiorno"?`;
                            break;
                          case 'check':
                            query = `Is this sentence correct: "Io voglio mangiare la pizza"?`;
                            break;
                          case 'compare':
                            query = `What's the difference between "sapere" and "conoscere"?`;
                            break;
                        }
                        setSearchQuery(query);
                        
                        // Trigger structured search
                        setIsSearching(true);
                        try {
                          const response = await aiServiceClient.generateStructured(
                            query,
                            targetLang,
                            { temperature: 0.3, max_tokens: 1000 }
                          );
                          setSearchResults(response);
                        } catch (error) {
                          console.error('Interactive tool error:', error);
                          setSearchResults({
                            success: false,
                            response: {
                              type: 'error',
                              confidence: 0,
                              data: {
                                message: "Sorry, I couldn't process your request. Please try again.",
                                suggestions: ['Try rephrasing your question', 'Check your internet connection']
                              }
                            }
                          });
                        } finally {
                          setIsSearching(false);
                        }
                      }}
                      className="p-4 rounded-lg border border-accent-teal/20 bg-background/60 hover:bg-background/80 transition-all text-left group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-8 w-8 rounded-lg bg-accent-teal/10 flex items-center justify-center group-hover:bg-accent-teal/20 transition-colors">
                          <Icon className="h-4 w-4 text-accent-teal" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm mb-1">{tool.title}</h3>
                          <p className="text-xs text-muted-foreground">{tool.description}</p>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Custom Search */}
              <div className="border-t pt-4">
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    placeholder={`Try "conjugate essere" or "explain definite articles"...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAISearch()}
                    className="flex-1"
                  />
                  <Button 
                    onClick={handleAISearch}
                    disabled={isSearching || !searchQuery.trim()}
                    className="min-w-[100px]"
                  >
                    {isSearching ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Working
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        Analyze
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Search Results */}
              <AnimatePresence mode="wait">
                {searchResults && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="mt-4 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {searchResults.response.type}
                      </Badge>
                      {!searchResults.success && (
                        <Badge variant="destructive" className="text-xs">
                          fallback to text
                        </Badge>
                      )}
                    </div>
                    
                    {searchResults.success ? (
                      <AIResponseRenderer response={searchResults.response} />
                    ) : (
                      <div className="prose prose-sm dark:prose-invert max-w-none p-4 bg-background/60 rounded-lg border">
                        <p className="whitespace-pre-wrap">{searchResults.rawText || 'No response available'}</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.section>

        {/* Reference Library Grid */}
        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-6">Learning Library</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {referenceTopics.map((topic, index) => {
              const Icon = topic.icon;
              return (
                <motion.div
                  key={topic.slug}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card hover className="h-full">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-accent-teal/10 flex items-center justify-center">
                            <Icon className="h-5 w-5 text-accent-teal" />
                          </div>
                          <CardTitle className="text-lg">{topic.title}</CardTitle>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-muted-foreground">
                        {topic.description}
                      </p>
                      
                      {/* Feature highlights */}
                      <div className="flex flex-wrap gap-1">
                        {topic.features.map((feature, featureIndex) => (
                          <Badge 
                            key={featureIndex} 
                            variant="secondary" 
                            className="text-xs px-2 py-1"
                          >
                            {feature}
                          </Badge>
                        ))}
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        <Link href={`/reference/${topic.slug}`}>
                          <Button variant="default" className="w-full group">
                            Explore Library
                            <ChevronRight className="h-4 w-4 ml-1 transition-transform group-hover:translate-x-1" />
                          </Button>
                        </Link>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            let query = '';
                            switch (topic.slug) {
                              case 'verb-conjugations':
                                query = `Show me the conjugation table for "essere" in all tenses`;
                                break;
                              case 'grammar-reference':
                                query = `Explain ${targetLang} definite articles with examples`;
                                break;
                              case 'vocabulary-bank':
                                query = `Give me 10 essential food vocabulary words in ${targetLang}`;
                                break;
                              case 'cultural-context':
                                query = `What are important cultural customs in ${targetLang}-speaking countries?`;
                                break;
                              case 'false-friends':
                                query = `What are common false friends between English and ${targetLang}?`;
                                break;
                              case 'reference-cards':
                                query = `Create a reference card for basic ${targetLang} greetings`;
                                break;
                              default:
                                query = topic.aiAction;
                            }
                            setSearchQuery(query);
                            
                            // Trigger structured search
                            setIsSearching(true);
                            try {
                              const response = await aiServiceClient.generateStructured(
                                query,
                                targetLang,
                                { temperature: 0.3, max_tokens: 1000 }
                              );
                              setSearchResults(response);
                            } catch (error) {
                              console.error('Topic action error:', error);
                              setSearchResults({
                                success: false,
                                response: {
                                  type: 'error',
                                  confidence: 0,
                                  data: {
                                    message: "Sorry, I couldn't process your request. Please try again.",
                                    suggestions: ['Try rephrasing your question', 'Check your internet connection']
                                  }
                                }
                              });
                            } finally {
                              setIsSearching(false);
                            }
                          }}
                          className="w-full"
                        >
                          <Sparkles className="h-3 w-3 mr-1" />
                          {topic.aiAction}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Learning Strategy Tips */}
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Card className="border-accent-teal/20 bg-accent-teal/5 max-w-2xl mx-auto">
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-accent-teal/10 mb-4">
                <Lightbulb className="h-6 w-6 text-accent-teal" />
              </div>
              <h3 className="font-semibold mb-2">Learning Strategy</h3>
              <p className="text-sm text-muted-foreground">
                Use this Learning Library for structured study and comprehensive references. 
                For quick questions and conversations, try the AI Assistant widget (bottom-right corner)!
              </p>
              <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Book className="h-3 w-3" />
                  <span>Deep Learning</span>
                </div>
                <div className="flex items-center gap-1">
                  <MessageSquare className="h-3 w-3" />
                  <span>Quick Help</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.section>
      </main>
    </div>
  );
}

