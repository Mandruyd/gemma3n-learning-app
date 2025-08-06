'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Globe, Sparkles, Info, Heart, AlertCircle, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useUserProgressStore } from '@/store/user-progress';
import { aiServiceClient } from '@/lib/ai-service-client';
import { getLanguageDisplayName, getCountryName, getBasicVocabulary } from '@/lib/language-utils';

interface CulturalTopic {
  id: string;
  category: 'etiquette' | 'food' | 'customs' | 'holidays' | 'gestures' | 'daily-life';
  title: string;
  description: string;
  icon: string;
}

interface CulturalInsight {
  topic: string;
  context: string;
  dos: string[];
  donts: string[];
  phrases: { phrase: string; usage: string }[];
  funFact?: string;
  regionalVariations?: string[];
}

const culturalTopics: CulturalTopic[] = [
  {
    id: 'greetings',
    category: 'etiquette',
    title: 'Greetings & Introductions',
    description: 'Learn proper greeting etiquette',
    icon: '👋'
  },
  {
    id: 'dining',
    category: 'food',
    title: 'Dining Etiquette',
    description: 'Restaurant and table manners',
    icon: '🍝'
  },
  {
    id: 'business',
    category: 'customs',
    title: 'Business Culture',
    description: 'Professional interactions',
    icon: '💼'
  },
  {
    id: 'festivals',
    category: 'holidays',
    title: 'Festivals & Holidays',
    description: 'Important celebrations',
    icon: '🎉'
  },
  {
    id: 'gestures',
    category: 'gestures',
    title: 'Body Language',
    description: 'Gestures and their meanings',
    icon: '🤌'
  },
  {
    id: 'daily',
    category: 'daily-life',
    title: 'Daily Life',
    description: 'Everyday customs and habits',
    icon: '🏠'
  }
];

export default function CulturalContextPage() {
  const { selectedLanguage } = useUserProgressStore();
  const [selectedTopic, setSelectedTopic] = useState<CulturalTopic>(culturalTopics[0]);
  const [culturalInsight, setCulturalInsight] = useState<CulturalInsight | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  
  const targetLang = getLanguageDisplayName(selectedLanguage);
  const country = getCountryName(selectedLanguage);

  const fetchCulturalInsight = async (topic: CulturalTopic) => {
    setIsLoading(true);
    setCulturalInsight(null);
    
    try {
      const prompt = `Provide detailed cultural insights about ${topic.title} in ${country}.

Include:
1. Brief context about this topic
2. 3-4 important DOs (what to do)
3. 3-4 important DON'Ts (what to avoid)
4. 3 useful phrases with usage context
5. A fun/interesting fact
6. Regional variations if applicable

Format as JSON:
{
  "topic": "${topic.title}",
  "context": "brief explanation",
  "dos": ["do 1", "do 2", "do 3"],
  "donts": ["don't 1", "don't 2", "don't 3"],
  "phrases": [
    {"phrase": "${targetLang} phrase", "usage": "when/how to use it"}
  ],
  "funFact": "interesting cultural fact",
  "regionalVariations": ["variation 1", "variation 2"]
}`;

      const response = await aiServiceClient.generate(prompt, {
        temperature: 0.4,
        max_tokens: 600
      });

      try {
        const insight = JSON.parse(response);
        setCulturalInsight(insight);
      } catch {
        // Fallback insight
        setCulturalInsight({
          topic: topic.title,
          context: `Understanding ${topic.title.toLowerCase()} is essential for navigating ${country}'s culture respectfully.`,
          dos: [
            `Learn basic ${targetLang} greetings`,
            'Show respect for local customs',
            'Be patient and observant'
          ],
          donts: [
            'Avoid loud or disruptive behavior',
            'Don\'t assume everyone speaks English',
            'Don\'t ignore local etiquette'
          ],
          phrases: [
            { phrase: getBasicVocabulary(selectedLanguage)['nice to meet you'] || 'Nice to meet you', usage: 'When meeting someone new' },
            { phrase: getBasicVocabulary(selectedLanguage)['excuse me'] || 'Excuse me', usage: 'To politely get attention' },
            { phrase: getBasicVocabulary(selectedLanguage)['thank you'] || 'Thank you', usage: 'To express gratitude' }
          ],
          funFact: `${country} has rich cultural traditions that vary by region.`
        });
      }
    } catch (error) {
      console.error('Error fetching cultural insight:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCulturalInsight(selectedTopic);
  }, [selectedTopic]);

  const searchCulturalContext = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    setSearchResult('');
    
    try {
      const prompt = `Explain the cultural context in ${country} for: "${searchQuery}"

Provide:
1. What it means culturally
2. When/how it's used
3. Any etiquette rules
4. Common mistakes to avoid

Keep it practical and concise.`;

      const response = await aiServiceClient.generate(prompt, {
        temperature: 0.4,
        max_tokens: 300
      });

      setSearchResult(response);
    } catch (error) {
      console.error('Error searching cultural context:', error);
      setSearchResult('Unable to find cultural information at this time.');
    } finally {
      setIsSearching(false);
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'etiquette': return 'bg-blue-600/10 text-blue-600 dark:text-blue-400';
      case 'food': return 'bg-orange-600/10 text-orange-600 dark:text-orange-400';
      case 'customs': return 'bg-purple-600/10 text-purple-600 dark:text-purple-400';
      case 'holidays': return 'bg-red-600/10 text-red-600 dark:text-red-400';
      case 'gestures': return 'bg-accent-green/10 text-accent-green';
      case 'daily-life': return 'bg-yellow-600/10 text-yellow-600 dark:text-yellow-400';
      default: return '';
    }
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
              <h1 className="text-xl font-semibold tracking-tight">Cultural Context Assistant</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                Navigate {country}'s culture with confidence
              </p>
            </div>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
            <Globe className="h-3 w-3" />
            Cultural Intelligence
          </Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Topic Selection & Search */}
          <div className="space-y-6">
            {/* Search Card */}
            <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
              <CardHeader>
                <CardTitle className="text-lg">Ask About Culture</CardTitle>
                <CardDescription>Get instant cultural insights</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && searchCulturalContext()}
                  placeholder="e.g., tipping, coffee culture..."
                  className="w-full p-3 rounded-xl border bg-background text-sm"
                />
                <Button
                  onClick={searchCulturalContext}
                  disabled={!searchQuery.trim() || isSearching}
                  className="w-full"
                  variant="default"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  {isSearching ? 'Searching...' : 'Get Cultural Context'}
                </Button>
                
                {searchResult && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="p-4 bg-secondary/50 rounded-xl text-sm"
                  >
                    <p className="whitespace-pre-wrap">{searchResult}</p>
                  </motion.div>
                )}
              </CardContent>
            </Card>

            {/* Topics Grid */}
            <div>
              <h2 className="text-sm font-semibold mb-3">Explore Topics</h2>
              <div className="grid grid-cols-2 gap-2">
                {culturalTopics.map(topic => (
                  <button
                    key={topic.id}
                    onClick={() => setSelectedTopic(topic)}
                    className={cn(
                      'p-3 rounded-xl border transition-all text-left hover:shadow-md',
                      selectedTopic.id === topic.id
                        ? 'border-accent-teal bg-accent-teal/10'
                        : 'border-border hover:border-border hover:bg-secondary/50'
                    )}
                  >
                    <div className="text-2xl mb-1">{topic.icon}</div>
                    <h3 className="text-sm font-medium">{topic.title}</h3>
                    <Badge className={cn('rounded-full text-xs mt-1 px-2 py-0.5', getCategoryColor(topic.category))}>
                      {topic.category}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Cultural Insights */}
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {isLoading ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center justify-center py-20"
                >
                  <div className="text-center space-y-4">
                    <Globe className="h-12 w-12 text-accent-teal mx-auto animate-pulse" />
                    <p className="text-muted-foreground">Loading cultural insights...</p>
                  </div>
                </motion.div>
              ) : culturalInsight && (
                <motion.div
                  key={culturalInsight.topic}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  {/* Main Insight Card */}
                  <Card hover>
                    <CardHeader>
                      <CardTitle className="text-2xl flex items-center gap-3">
                        <span className="text-3xl">{selectedTopic.icon}</span>
                        {culturalInsight.topic}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <p className="text-muted-foreground">{culturalInsight.context}</p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* DOs */}
                        <Card className="bg-accent-green/5 border-accent-green/20">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                              <div className="h-6 w-6 rounded-lg bg-accent-green/10 flex items-center justify-center">
                                <Heart className="h-4 w-4 text-accent-green" />
                              </div>
                              Do's
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {culturalInsight.dos.map((item, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm">
                                  <span className="text-accent-green mt-0.5">✓</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>

                        {/* DON'Ts */}
                        <Card className="bg-red-600/5 border-red-600/20">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                              <div className="h-6 w-6 rounded-lg bg-red-600/10 flex items-center justify-center">
                                <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                              </div>
                              Don'ts
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {culturalInsight.donts.map((item, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm">
                                  <span className="text-red-600 mt-0.5">✗</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Useful Phrases */}
                      <div>
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <div className="h-6 w-6 rounded-lg bg-accent-teal/10 flex items-center justify-center">
                            <Sparkles className="h-4 w-4 text-accent-teal" />
                          </div>
                          Useful Phrases
                        </h3>
                        <div className="space-y-2">
                          {culturalInsight.phrases.map((item, i) => (
                            <div key={i} className="p-4 bg-secondary/50 rounded-xl">
                              <p className="font-medium">{item.phrase}</p>
                              <p className="text-sm text-muted-foreground mt-1">{item.usage}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Fun Fact */}
                      {culturalInsight.funFact && (
                        <Card className="bg-accent-teal/5 border-accent-teal/20">
                          <CardContent className="p-5">
                            <div className="flex items-start gap-3">
                              <div className="h-8 w-8 rounded-lg bg-accent-teal/10 flex items-center justify-center flex-shrink-0">
                                <Info className="h-5 w-5 text-accent-teal" />
                              </div>
                              <div>
                                <h4 className="font-medium mb-1">Did you know?</h4>
                                <p className="text-sm text-muted-foreground">
                                  {culturalInsight.funFact}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Regional Variations */}
                      {culturalInsight.regionalVariations && culturalInsight.regionalVariations.length > 0 && (
                        <div>
                          <h3 className="font-medium mb-3 flex items-center gap-2">
                            <div className="h-6 w-6 rounded-lg bg-purple-600/10 flex items-center justify-center">
                              <MapPin className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                            </div>
                            Regional Variations
                          </h3>
                          <div className="space-y-1">
                            {culturalInsight.regionalVariations.map((variation, i) => (
                              <p key={i} className="text-sm text-muted-foreground">
                                • {variation}
                              </p>
                            ))}
                          </div>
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
