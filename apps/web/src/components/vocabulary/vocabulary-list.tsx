'use client';

import { useState } from 'react';
import { UserVocabulary } from '@/types/vocabulary';
import { VocabularyCard } from './vocabulary-card';
import { VocabularyFilters } from './vocabulary-filters';
import { VocabularyDetailModal } from './vocabulary-detail-modal';
import { Button } from '@/components/ui/button';
import { BookOpen, Plus } from 'lucide-react';
import { useVocabulary } from '@/hooks/use-vocabulary';
import type { VocabularyFilters as VocabularyFiltersType } from '@/types/vocabulary';

interface VocabularyListProps {
  initialLanguage?: string;
}

export function VocabularyList({ initialLanguage }: VocabularyListProps) {
  const [filters, setFilters] = useState<VocabularyFiltersType>({
    languageCode: initialLanguage,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  const [selectedWord, setSelectedWord] = useState<UserVocabulary | null>(null);

  const { 
    vocabulary, 
    isLoading, 
    error, 
    stats,
    updateWord,
    deleteWord,
    isDeleting
  } = useVocabulary(filters);

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load vocabulary</p>
      </div>
    );
  }

  // Get unique languages from vocabulary
  const languages = Array.from(
    new Set(vocabulary.map(w => w.languageCode))
  ).map(code => ({
    code,
    name: code === 'it' ? 'Italian' : code === 'es' ? 'Spanish' : code.toUpperCase()
  }));

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">My Vocabulary</h2>
            <p className="text-muted-foreground">
              {stats.totalWords} words • {stats.wordsToReview} due for review
            </p>
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Word
          </Button>
        </div>

        {/* Filters */}
        <VocabularyFilters
          filters={filters}
          onFiltersChange={setFilters}
          languages={languages}
        />

        {/* Vocabulary Grid */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-32 bg-muted animate-pulse rounded-lg"
              />
            ))}
          </div>
        ) : vocabulary.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No words yet</h3>
            <p className="text-muted-foreground">
              {filters.searchTerm || filters.languageCode || filters.masteryLevel || filters.needsReview
                ? 'No words match your filters'
                : 'Start learning to build your vocabulary!'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vocabulary.map((word) => (
              <VocabularyCard
                key={word.id}
                word={word}
                onClick={setSelectedWord}
                onDelete={deleteWord}
                isDeleting={isDeleting}
              />
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedWord && (
        <VocabularyDetailModal
          word={selectedWord}
          onClose={() => setSelectedWord(null)}
          onUpdate={updateWord}
          onDelete={(id) => {
            deleteWord(id);
            setSelectedWord(null);
          }}
        />
      )}
    </>
  );
}
