'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card-el';
import { Button } from '@/components/ui/button-el';
import { RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useState, useEffect, useMemo } from 'react';
import { useSettingsStore } from '@/store/settings';
import { PhraseOfTheDaySkeleton } from './phrase-of-the-day-skeleton';
import { useUserProgressStore } from '@/store/user-progress';
import { getCommonPhrases } from '@/lib/language-utils';

interface Phrase {
  phrase: string;
  translation: string;
  usage: string;
}

export function PhraseOfTheDay() {
  const [phrase, setPhrase] = useState<Phrase | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [savedPhrases, setSavedPhrases] = useState<Phrase[]>([]);
  const [isHovering, setIsHovering] = useState(false);
  const { selectedLanguage } = useUserProgressStore();

  // Memoize phrases to prevent infinite re-renders
  const phrases = useMemo(() => getCommonPhrases(selectedLanguage), [selectedLanguage]);

  // Get today's phrase based on date
  useEffect(() => {
    const today = new Date();
    const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 1000 / 60 / 60 / 24);
    const todaysPhrase = phrases[dayOfYear % phrases.length];
    setPhrase(todaysPhrase);
    
    // Load saved phrases from localStorage
    const saved = localStorage.getItem('savedPhrases');
    if (saved) {
      setSavedPhrases(JSON.parse(saved));
    }
  }, [phrases]);

  const savePhrase = () => {
    if (!phrase) return;
    const newSaved = [...savedPhrases, phrase];
    setSavedPhrases(newSaved);
    localStorage.setItem('savedPhrases', JSON.stringify(newSaved));
  };

  const getRandomPhrase = () => {
    const randomIndex = Math.floor(Math.random() * phrases.length);
    setPhrase(phrases[randomIndex]);
    setIsFlipped(false);
  };

  if (!phrase) return <PhraseOfTheDaySkeleton />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <Card hover>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div>
                <CardTitle className="text-xl">Phrase of the Day</CardTitle>
                <CardDescription>{phrase.usage}</CardDescription>
              </div>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => getRandomPhrase()}
              className="rounded-full h-9 w-9"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>

          <motion.div
            className="relative min-h-[120px] flex flex-col justify-center cursor-pointer rounded-xl bg-secondary/50 border border-border p-6 mb-4"
            onClick={() => setIsFlipped(!isFlipped)}
            onHoverStart={() => setIsHovering(true)}
            onHoverEnd={() => setIsHovering(false)}
            whileHover={{ scale: 1.02, borderColor: 'var(--accent-teal)' }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.2 }}
          >
            {isHovering && !isFlipped && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute top-2 right-2 text-xs text-muted-foreground"
              >
                Click to flip
              </motion.div>
            )}
            
            <motion.div
              initial={false}
              animate={{ rotateX: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.6 }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative"
            >
              {/* Front side - Italian */}
              <div 
                className={`${isFlipped ? 'invisible' : 'visible'}`}
                style={{ backfaceVisibility: 'hidden' }}
              >
                <p className="text-xl sm:text-2xl font-semibold text-center mb-2">
                  {phrase.phrase}
                </p>
              </div>

              {/* Back side - English */}
              <div 
                className={`absolute inset-0 ${!isFlipped ? 'invisible' : 'visible'} flex items-center justify-center`}
                style={{ 
                  backfaceVisibility: 'hidden',
                  transform: 'rotateX(180deg)'
                }}
              >
                <p className="text-lg sm:text-xl text-center">
                  {phrase.translation}
                </p>
              </div>
            </motion.div>
          </motion.div>

          <div className="flex gap-3">
            <Button
              size="default"
              variant={savedPhrases.some(p => p.phrase === phrase.phrase) ? "secondary" : "green"}
              onClick={savePhrase}
              disabled={savedPhrases.some(p => p.phrase === phrase.phrase)}
              className="flex-1"
            >
              {savedPhrases.some(p => p.phrase === phrase.phrase) ? 'Saved' : 'Save'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
