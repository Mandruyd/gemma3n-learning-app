'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useUserProgressStore } from '@/store/user-progress';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Home, ArrowLeft, Globe, Sparkles, RefreshCw, Gamepad2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { getLanguageByCode, LanguageCode } from '@/lib/languages';
import { LetterRunnerGame } from '@/components/letter-runner-game';

// Comprehensive language fun facts organized by language code
const languageFunFacts: Record<LanguageCode, string[]> = {
  it: [
    "Italian has only 21 letters in its alphabet - J, K, W, X, and Y are only used in foreign words!",
    "Italian is the closest language to Latin, retaining about 89% of its vocabulary from the ancient Roman language.",
    "There are at least 30 regional dialects in Italy, some so different they're almost separate languages!",
    "The longest Italian word in common use is 'precipitevolissimevolmente' (23 letters), meaning 'very hastily'.",
    "Italian has influenced music terminology worldwide - piano, forte, allegro, and soprano are all Italian words.",
    "Venice has its own language called Venetian, which is spoken by about 5 million people!",
    "Italian uses more hand gestures than any other European language - there are over 250 distinct gestures!",
    "The Italian language wasn't standardized until 1861 when Italy became a unified country.",
    "Italian has given English many food words: pizza, pasta, cappuccino, espresso, and gelato!",
    "In Italian, you can create emphasis by adding suffixes: -ino (small), -one (big), -accio (bad), -etto (cute)."
  ],
  es: [
    "Spanish uses inverted punctuation marks (¿ and ¡) at the beginning of questions and exclamations!",
    "The letter 'ñ' was created by medieval scribes to save space by writing 'nn' as 'ñ'.",
    "Spanish is spoken faster than English - native speakers fit 7.8 syllables per second!",
    "There are 21 Spanish-speaking countries, making it the 2nd most spoken language by native speakers.",
    "Spanish has two verbs for 'to be' - 'ser' for permanent states and 'estar' for temporary ones.",
    "The Spanish 'rr' sound doesn't exist in English and can completely change word meanings (pero vs perro).",
    "Spanish has influenced English with words like: tornado, canyon, ranch, and vigilante.",
    "In Spanish, adjectives usually come after nouns, opposite to English (casa blanca = white house).",
    "Spanish from Spain uses 'vosotros' while Latin American Spanish doesn't - it's like 'y'all' vs 'you guys'.",
    "The Real Academia Española has been regulating Spanish since 1713, but each country has its own variations!"
  ],
  fr: [
    "French was the official language of England for over 300 years after the Norman Conquest!",
    "About 45% of modern English words have French origins - that's nearly half our vocabulary!",
    "French has 16 verb tenses, but only 5 are commonly used in everyday conversation.",
    "The French Academy has been 'protecting' French from foreign words since 1635.",
    "French counting gets weird after 69 - 'four-twenties-ten' (quatre-vingt-dix) means 90!",
    "Silent letters are everywhere in French - 'beaucoup' sounds like 'boku' not 'bee-ow-coop'.",
    "French has given English words like: entrepreneur, déjà vu, cliché, and boutique.",
    "The longest French word is 'anticonstitutionnellement' (25 letters) meaning 'unconstitutionally'.",
    "French uses different words for 'you' - 'tu' for friends and 'vous' for formal situations.",
    "French is spoken on 5 continents and is an official language in 29 countries!"
  ],
  de: [
    "German creates new words by combining existing ones - leading to monsters like 'Rechtsschutzversicherungsgesellschaften'!",
    "The longest German word ever published has 79 letters and describes a beef labeling regulation law.",
    "German has three genders (der, die, das) and the gender often has no logical connection to the object.",
    "All German nouns are capitalized, not just proper nouns - it's the only major language that does this!",
    "German has cases that change word endings based on their role in the sentence - like Latin!",
    "Mark Twain wrote 'The Awful German Language' complaining about its complexity - especially the verbs at the end!",
    "German separable verbs split apart in sentences - 'aufstehen' becomes 'Ich stehe auf'.",
    "German has formal and informal 'you' - using the wrong one can be a social faux pas!",
    "Many German words have made it to English: kindergarten, doppelganger, wanderlust, and schadenfreude.",
    "German is the most widely spoken native language in the European Union with over 100 million speakers!"
  ],
  pt: [
    "Portuguese has two main variants - European and Brazilian - with major differences in pronunciation!",
    "The Portuguese word 'saudade' has no direct translation - it's a deep longing for something absent.",
    "Portuguese is the only Romance language with a future subjunctive tense!",
    "Only 5% of Portuguese speakers actually live in Portugal - most are in Brazil!",
    "Portuguese has nasal vowels that don't exist in Spanish or Italian - marked with a tilde (~).",
    "Brazilian Portuguese has been influenced by African and indigenous languages, creating unique words.",
    "Portuguese uses the personal infinitive - an infinitive that agrees with its subject!",
    "The letter 'x' in Portuguese can be pronounced 5 different ways depending on the word!",
    "Portuguese is the official language of 9 countries across 4 continents.",
    "Portuguese sailors spread words worldwide - 'typhoon' comes from Portuguese 'tufão'!"
  ],
  ja: [
    "Japanese has three writing systems (hiragana, katakana, and kanji) used simultaneously!",
    "There are over 15 ways to say 'I' in Japanese, depending on your gender, age, and social status.",
    "Japanese pitch accent can completely change word meanings - 'hashi' can mean bridge or chopsticks!",
    "Kanji characters can have multiple readings - some have over 10 different pronunciations!",
    "Japanese has specific words for concepts that don't exist in English, like 'tsundoku' (buying books but not reading them).",
    "The Japanese language has no future tense - context determines if you're talking about the future.",
    "Japanese uses different counting systems for different objects - people, animals, flat things, etc.",
    "Keigo (polite language) has multiple levels - you can elevate others or humble yourself.",
    "Japanese borrowed many English words but changed them - 'salaryman', 'convenience store' → 'konbini'.",
    "Written Japanese can go right-to-left, left-to-right, or top-to-bottom depending on the context!"
  ],
  zh: [
    "Chinese characters are over 3,000 years old - one of the oldest writing systems still in use!",
    "Mandarin has only 400 syllables but uses 4 tones to create thousands of distinct words.",
    "The character for 'crisis' (危機) combines 'danger' and 'opportunity' - though this is partly a myth!",
    "Chinese has no alphabet - children learn characters by memorizing strokes and radicals.",
    "One Chinese character can be an entire word, unlike alphabetic languages that need multiple letters.",
    "Chinese has measure words - you can't just say 'three books', you say 'three [flat things] books'.",
    "Written Chinese was unified across dialects - Mandarin and Cantonese speakers can read the same text!",
    "Chinese doesn't conjugate verbs - the same form is used regardless of tense or subject.",
    "The most complex Chinese character has 64 strokes and means 'verbose' - how fitting!",
    "Chinese internet slang uses numbers as words because they sound similar - '520' means 'I love you'!"
  ],
  ko: [
    "Hangul is the only alphabet with a known creator (King Sejong) and creation date (1446)!",
    "Korean letters were designed to show mouth shape when pronouncing them - pure genius!",
    "Korean has 7 speech levels showing respect and formality through different verb endings.",
    "Korean age is different - you're 1 year old at birth and everyone gets a year older on New Year's Day!",
    "Korean doesn't have 'f', 'v', or 'z' sounds, which is why 'fighting' becomes 'hwaiting'!",
    "Subject and object are often dropped in Korean if they're obvious from context.",
    "Korean uses Chinese-origin numbers and native Korean numbers for different purposes.",
    "The Korean language has been influenced by English, leading to 'Konglish' words like 'eye shopping' (window shopping).",
    "Korean particles attached to words show their grammatical function - no word order needed!",
    "Korean has specific words for older/younger siblings depending on the speaker's gender!"
  ]
};

// General language learning facts
const generalLanguageFacts = [
  "Learning a second language can delay dementia by up to 5 years according to research!",
  "Bilingual people often report having different personalities in different languages.",
  "There are over 7,000 languages in the world, but half might disappear by 2100.",
  "The easiest languages for English speakers to learn are Dutch, Norwegian, and Swedish.",
  "Speaking multiple languages improves multitasking and decision-making abilities.",
  "Children can learn to distinguish sounds from any language until about 10 months old.",
  "The record for most languages spoken fluently by one person is 58 languages!",
  "Sign languages are full languages with their own grammar - not just gestures!",
  "About 60% of the world's population speaks at least two languages.",
  "Language learning physically changes your brain, creating new neural pathways!"
];

export default function NotFound() {
  const [mounted, setMounted] = useState(false);
  const selectedLanguage = useUserProgressStore((state) => state.selectedLanguage);
  const [languageSpecificFacts, setLanguageSpecificFacts] = useState<string[]>([]);
  const [generalFact, setGeneralFact] = useState('');
  const [factIndex, setFactIndex] = useState(0);
  const [showGame, setShowGame] = useState(false);
  
  const selectRandomFacts = () => {
    // Get 2 random facts for the selected language
    const langFacts = languageFunFacts[selectedLanguage as LanguageCode] || [];
    const shuffledLangFacts = [...langFacts].sort(() => Math.random() - 0.5);
    setLanguageSpecificFacts(shuffledLangFacts.slice(0, 2));
    
    // Get 1 random general fact
    const randomGeneralIndex = Math.floor(Math.random() * generalLanguageFacts.length);
    setGeneralFact(generalLanguageFacts[randomGeneralIndex]);
    
    setFactIndex(prev => prev + 1);
  };
  
  useEffect(() => {
    setMounted(true);
    selectRandomFacts();
  }, [selectedLanguage]);

  const currentLanguage = mounted ? getLanguageByCode(selectedLanguage) : null;

  if (!mounted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header - matching main app style */}
      <header className="bg-background backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-base sm:text-lg">404</span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight">Learning-App</h1>
          </div>
          {currentLanguage && (
            <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
              <span className="text-sm">{currentLanguage.flag}</span>
              <span>{currentLanguage.name} Learner</span>
            </Badge>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto space-y-6"
        >
          {/* Main 404 Card */}
          <Card hover>
            <CardContent className="p-8 sm:p-12 text-center">
              {/* Large 404 with icon */}
              <div className="relative mb-8">
                <h1 className="text-8xl sm:text-9xl font-bold text-primary/20">404</h1>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Globe className="w-20 h-20 sm:w-24 sm:h-24 text-primary/40 animate-pulse" />
                </div>
              </div>

              {/* Title and description */}
              <div className="space-y-4 mb-8">
                <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                  Oops! Page not found
                </h2>
                <p className="text-muted-foreground text-lg max-w-md mx-auto">
                  It seems you've wandered off the learning path. Let's get you back on track!
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/">
                  <Button size="lg" className="gap-2">
                    <Home className="w-4 h-4" />
                    Go to Home
                  </Button>
                </Link>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="gap-2"
                  onClick={() => window.history.back()}
                >
                  <ArrowLeft className="w-4 h-4" />
                  Go Back
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Language-specific Fun Facts */}
          {currentLanguage && languageSpecificFacts.length > 0 && (
            <motion.div
              key={`lang-facts-${factIndex}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <span className="text-2xl">{currentLanguage.flag}</span>
                  {currentLanguage.name} Fun Facts
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={selectRandomFacts}
                  className="gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  More Facts
                </Button>
              </div>
              
              {languageSpecificFacts.map((fact, index) => (
                <motion.div
                  key={`fact-${index}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                >
                  <Card hover className="border-accent-teal/20 bg-accent-teal/5">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-accent-teal/10 flex-shrink-0">
                          <Sparkles className="h-5 w-5 text-accent-teal" />
                        </div>
                        <p className="text-sm text-muted-foreground">{fact}</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* General Language Learning Fact */}
          <motion.div
            key={`general-fact-${factIndex}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card hover>
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <div className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-primary/10 flex-shrink-0">
                    <Globe className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Language Learning Fact</h3>
                    <p className="text-sm text-muted-foreground">{generalFact}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Play Game Section */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            {!showGame ? (
              <Card hover className="cursor-pointer" onClick={() => setShowGame(true)}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-primary/10 flex-shrink-0">
                        <Gamepad2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-1">Play While You Wait</h3>
                        <p className="text-sm text-muted-foreground">
                          Practice {currentLanguage?.name} vocabulary with Letter Runner!
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      Play Game
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <LetterRunnerGame />
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowGame(false)}
                  className="w-full"
                >
                  Hide Game
                </Button>
              </div>
            )}
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
