'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BookOpen, Check, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useVocabularyBatch } from '@/hooks/use-vocabulary';
import { toast } from 'sonner';

interface VocabularyWord {
  word: string;
  translation: string;
  partOfSpeech?: string;
  gender?: string;
  selected?: boolean;
}

interface VocabularySummaryProps {
  words: VocabularyWord[];
  lessonId: string;
  languageCode: string;
  onComplete: () => void;
}

export function VocabularySummary({ 
  words: initialWords, 
  lessonId, 
  languageCode,
  onComplete 
}: VocabularySummaryProps) {
  const [words, setWords] = useState(() => 
    initialWords.map(w => ({ ...w, selected: true }))
  );
  const { batchAddWords, isAdding } = useVocabularyBatch();

  const toggleWord = (index: number) => {
    setWords(prev => prev.map((word, i) => 
      i === index ? { ...word, selected: !word.selected } : word
    ));
  };

  const selectedWords = words.filter(w => w.selected);

  const handleSaveVocabulary = async () => {
    if (selectedWords.length === 0) {
      onComplete();
      return;
    }

    try {
      await batchAddWords(
        selectedWords.map(w => ({
          word: w.word,
          translation: w.translation,
          languageCode,
          lessonId,
          partOfSpeech: w.partOfSpeech,
          gender: w.gender
        }))
      );
      onComplete();
    } catch (error) {
      console.error('Error saving vocabulary:', error);
      toast.error('Failed to save vocabulary');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-2xl mx-auto"
    >
      <Card className="border-2">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-2">
            <BookOpen className="h-12 w-12 text-primary" />
          </div>
          <CardTitle className="text-2xl">New Vocabulary</CardTitle>
          <CardDescription className="text-base">
            {words.length} new {words.length === 1 ? 'word' : 'words'} from this lesson
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="grid gap-2 max-h-[400px] overflow-y-auto p-1">
            <AnimatePresence mode="sync">
              {words.map((word, index) => (
                <motion.div
                  key={`${word.word}-${index}`}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card
                    className={cn(
                      "cursor-pointer transition-all",
                      word.selected 
                        ? "border-primary bg-primary/5" 
                        : "border-muted opacity-60"
                    )}
                    onClick={() => toggleWord(index)}
                  >
                    <CardContent className="p-3 flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{word.word}</span>
                          {word.gender && (
                            <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded">
                              {word.gender}
                            </span>
                          )}
                          {word.partOfSpeech && (
                            <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded">
                              {word.partOfSpeech}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {word.translation}
                        </p>
                      </div>
                      <div className={cn(
                        "h-6 w-6 rounded-full border-2 flex items-center justify-center transition-all",
                        word.selected 
                          ? "border-primary bg-primary" 
                          : "border-muted-foreground"
                      )}>
                        {word.selected && (
                          <Check className="h-4 w-4 text-primary-foreground" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={onComplete}
              className="flex-1"
              disabled={isAdding}
            >
              Skip
            </Button>
            <Button
              onClick={handleSaveVocabulary}
              disabled={isAdding || selectedWords.length === 0}
              className="flex-1"
            >
              {isAdding ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Save {selectedWords.length} {selectedWords.length === 1 ? 'Word' : 'Words'}
                </>
              )}
            </Button>
          </div>
          
          <p className="text-xs text-muted-foreground text-center">
            These words will be added to your personal vocabulary for review
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
