import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  UserVocabulary, 
  VocabularyFilters, 
  UpdateVocabularyParams,
  VocabularyStats,
  MasteryLevel
} from '@/types/vocabulary';
import { toast } from 'sonner';

// Query keys factory
export const vocabularyKeys = {
  all: ['vocabulary'] as const,
  lists: () => [...vocabularyKeys.all, 'list'] as const,
  list: (filters?: VocabularyFilters) => 
    [...vocabularyKeys.lists(), filters] as const,
  detail: (id: string) => [...vocabularyKeys.all, 'detail', id] as const,
  review: (languageCode?: string) => 
    [...vocabularyKeys.all, 'review', languageCode] as const,
  stats: () => [...vocabularyKeys.all, 'stats'] as const,
};

// API functions
const vocabularyAPI = {
  fetchAll: async (filters?: VocabularyFilters): Promise<UserVocabulary[]> => {
    const params = new URLSearchParams();
    
    if (filters) {
      if (filters.languageCode) params.append('language', filters.languageCode);
      if (filters.masteryLevel) params.append('mastery', filters.masteryLevel.join(','));
      if (filters.partOfSpeech) params.append('partOfSpeech', filters.partOfSpeech.join(','));
      if (filters.tags) params.append('tags', filters.tags.join(','));
      if (filters.searchTerm) params.append('search', filters.searchTerm);
      if (filters.needsReview) params.append('needsReview', 'true');
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
    }

    const response = await fetch(`/api/vocabulary?${params.toString()}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch vocabulary');
    }
    const data = await response.json();
    return data.data;
  },

  add: async (vocabulary: {
    word: string;
    translation: string;
    languageCode: string;
    firstSeenLessonId?: string;
    partOfSpeech?: string;
    gender?: string;
    pronunciation?: string;
    tags?: string[];
    notes?: string;
    exampleSentence?: string;
    exampleTranslation?: string;
    contextType?: 'lesson' | 'ai_exercise' | 'user_added';
    sourceId?: string;
  }): Promise<UserVocabulary> => {
    const response = await fetch('/api/vocabulary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(vocabulary),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to add vocabulary');
    }
    
    const data = await response.json();
    return data.data;
  },

  update: async (params: UpdateVocabularyParams): Promise<UserVocabulary> => {
    const response = await fetch('/api/vocabulary', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update vocabulary');
    }
    
    const data = await response.json();
    return data.data;
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`/api/vocabulary?id=${id}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete vocabulary');
    }
  },

  fetchReviewWords: async (languageCode?: string, limit: number = 20): Promise<UserVocabulary[]> => {
    const params = new URLSearchParams();
    params.append('limit', limit.toString());
    if (languageCode) params.append('language', languageCode);

    const response = await fetch(`/api/vocabulary/review?${params.toString()}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch review vocabulary');
    }
    const data = await response.json();
    return data.data;
  },

  submitReview: async (vocabularyId: string, isCorrect: boolean) => {
    const response = await fetch('/api/vocabulary/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vocabularyId, isCorrect }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to submit review');
    }
    
    const data = await response.json();
    return data;
  },

  calculateStats: (vocabulary: UserVocabulary[]): VocabularyStats => {
    const stats: VocabularyStats = {
      totalWords: vocabulary.length,
      wordsByMastery: {
        [MasteryLevel.NEW]: 0,
        [MasteryLevel.LEARNING]: 0,
        [MasteryLevel.FAMILIAR]: 0,
        [MasteryLevel.PROFICIENT]: 0,
        [MasteryLevel.MASTERED]: 0,
        [MasteryLevel.EXPERT]: 0,
      },
      wordsToReview: 0,
      averageConfidence: 0,
      languageBreakdown: {},
      recentlyAdded: 0,
      streakDays: 0,
    };

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    vocabulary.forEach(word => {
      // Count by mastery
      stats.wordsByMastery[word.masteryLevel]++;

      // Count words needing review
      if (word.nextReviewAt && new Date(word.nextReviewAt) <= now) {
        stats.wordsToReview++;
      }

      // Calculate average confidence
      stats.averageConfidence += word.confidenceScore;

      // Language breakdown
      stats.languageBreakdown[word.languageCode] = 
        (stats.languageBreakdown[word.languageCode] || 0) + 1;

      // Count recently added
      if (new Date(word.createdAt) >= sevenDaysAgo) {
        stats.recentlyAdded++;
      }
    });

    if (stats.totalWords > 0) {
      stats.averageConfidence /= stats.totalWords;
    }

    return stats;
  },
};

// Main vocabulary hook
export function useVocabulary(filters?: VocabularyFilters) {
  const queryClient = useQueryClient();

  // Fetch vocabulary
  const { data: vocabulary = [], isLoading, error } = useQuery({
    queryKey: vocabularyKeys.list(filters),
    queryFn: () => vocabularyAPI.fetchAll(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Add vocabulary mutation
  const addMutation = useMutation({
    mutationFn: vocabularyAPI.add,
    onSuccess: (newVocabulary) => {
      queryClient.invalidateQueries({ queryKey: vocabularyKeys.lists() });
      toast.success('Word added to vocabulary');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  // Update vocabulary mutation
  const updateMutation = useMutation({
    mutationFn: vocabularyAPI.update,
    onSuccess: (updatedVocabulary) => {
      queryClient.invalidateQueries({ queryKey: vocabularyKeys.lists() });
      queryClient.setQueryData(
        vocabularyKeys.detail(updatedVocabulary.id),
        updatedVocabulary
      );
      toast.success('Vocabulary updated');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  // Delete vocabulary mutation
  const deleteMutation = useMutation({
    mutationFn: vocabularyAPI.delete,
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: vocabularyKeys.lists() });
      toast.success('Word removed from vocabulary');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  // Calculate stats
  const stats = vocabularyAPI.calculateStats(vocabulary);

  return {
    vocabulary,
    isLoading,
    error,
    stats,
    addWord: addMutation.mutate,
    updateWord: updateMutation.mutate,
    deleteWord: deleteMutation.mutate,
    isAdding: addMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

// Hook for vocabulary review
export function useVocabularyReview(languageCode?: string) {
  const queryClient = useQueryClient();

  // Fetch words due for review
  const { data: reviewWords = [], isLoading, refetch } = useQuery({
    queryKey: vocabularyKeys.review(languageCode),
    queryFn: () => vocabularyAPI.fetchReviewWords(languageCode),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Submit review mutation
  const reviewMutation = useMutation({
    mutationFn: ({ vocabularyId, isCorrect }: { vocabularyId: string; isCorrect: boolean }) =>
      vocabularyAPI.submitReview(vocabularyId, isCorrect),
    onSuccess: (data) => {
      // Invalidate review list to get next words
      queryClient.invalidateQueries({ queryKey: vocabularyKeys.review(languageCode) });
      // Invalidate general vocabulary list to update stats
      queryClient.invalidateQueries({ queryKey: vocabularyKeys.lists() });
      
      const message = data.result.correct 
        ? `Great! Next review in ${data.result.newInterval} days`
        : 'Keep practicing! We\'ll review this again soon';
      
      toast.success(message);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  return {
    reviewWords,
    isLoading,
    submitReview: reviewMutation.mutate,
    isSubmitting: reviewMutation.isPending,
    refetchReviewWords: refetch,
  };
}

// Hook for batch vocabulary operations
export function useVocabularyBatch() {
  const queryClient = useQueryClient();

  // Batch add vocabulary (for lesson completion)
  const batchAddMutation = useMutation({
    mutationFn: async (words: Array<{
      word: string;
      translation: string;
      languageCode: string;
      lessonId: string;
      partOfSpeech?: string;
      gender?: string;
    }>) => {
      const promises = words.map(word => 
        vocabularyAPI.add({
          ...word,
          firstSeenLessonId: word.lessonId,
          contextType: 'lesson',
          sourceId: word.lessonId,
        })
      );
      
      return Promise.all(promises);
    },
    onSuccess: (newWords) => {
      queryClient.invalidateQueries({ queryKey: vocabularyKeys.lists() });
      toast.success(`Added ${newWords.length} words to vocabulary`);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  return {
    batchAddWords: batchAddMutation.mutate,
    isAdding: batchAddMutation.isPending,
  };
}
