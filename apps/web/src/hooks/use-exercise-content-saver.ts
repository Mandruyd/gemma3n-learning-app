import { useState } from 'react';
import { toast } from 'sonner';
import { useSavedContent } from '@/hooks/use-saved-content-query';
import { CONTENT_TYPES } from '@/types/saved-content';

export interface SaveExerciseContentOptions {
  exerciseType: 'conversation' | 'detective' | 'cooking' | 'story';
  title: string;
  content: any;
  metadata: Record<string, any>;
  tags: string[];
  language: string;
  difficulty?: string;
  onSaveSuccess?: () => void;
  onSaveError?: (error: Error) => void;
}

export function useExerciseContentSaver() {
  const [isSaved, setIsSaved] = useState(false);
  const { saveContent, isSaving } = useSavedContent();

  const saveExerciseContent = async (options: SaveExerciseContentOptions) => {
    if (isSaved || isSaving) return false;

    try {
      // Map exercise types to content types
      const contentTypeMap = {
        conversation: CONTENT_TYPES.CONVERSATION,
        detective: CONTENT_TYPES.DETECTIVE_GAME,
        cooking: CONTENT_TYPES.COOKING_CHALLENGE,
        story: CONTENT_TYPES.STORY_ADVENTURE
      };

      const contentType = contentTypeMap[options.exerciseType];
      if (!contentType) {
        throw new Error(`Unknown exercise type: ${options.exerciseType}`);
      }

      // Ensure metadata includes common fields
      const enhancedMetadata = {
        language: options.language,
        difficulty: options.difficulty,
        exerciseType: options.exerciseType,
        savedAt: new Date().toISOString(),
        ...options.metadata
      };

      // Ensure tags include exercise type and language
      const enhancedTags = [
        ...new Set([
          options.exerciseType,
          options.language,
          ...(options.difficulty ? [options.difficulty] : []),
          ...options.tags
        ])
      ];

      await saveContent({
        contentType,
        title: options.title,
        content: options.content,
        metadata: enhancedMetadata,
        tags: enhancedTags
      });

      setIsSaved(true);
      toast.success(`${options.exerciseType} saved to your library!`);
      options.onSaveSuccess?.();
      return true;
    } catch (error) {
      console.error(`Failed to save ${options.exerciseType}:`, error);
      toast.error(`Failed to save ${options.exerciseType}`);
      options.onSaveError?.(error as Error);
      return false;
    }
  };

  const resetSaveState = () => {
    setIsSaved(false);
  };

  return {
    saveExerciseContent,
    isSaved,
    isSaving,
    resetSaveState
  };
}

// Specialized hooks for specific exercise types
export function useConversationSaver() {
  const { saveExerciseContent, ...rest } = useExerciseContentSaver();

  const saveConversation = async (options: {
    title?: string;
    messages: any[];
    context: string;
    expectedTopics: string[];
    vocabularyConstraints?: string[];
    targetLanguage: string;
    feedback?: string;
    rating?: number;
    xpEarned?: number;
    messageCount?: number;
    difficulty?: string;
  }) => {
    const title = options.title || 
                 options.context.slice(0, 50) + (options.context.length > 50 ? '...' : '');

    const conversationData = {
      messages: options.messages.filter((m: any) => m.role !== 'system'),
      context: options.context,
      expectedTopics: options.expectedTopics,
      vocabularyConstraints: options.vocabularyConstraints,
      targetLanguage: options.targetLanguage,
      feedback: options.feedback,
      rating: options.rating,
      xpEarned: options.xpEarned,
      messageCount: options.messageCount
    };

    return saveExerciseContent({
      exerciseType: 'conversation',
      title,
      content: conversationData,
      metadata: {
        messageCount: options.messageCount,
        rating: options.rating,
        xpEarned: options.xpEarned,
        difficulty: options.difficulty
      },
      tags: [
        'conversation',
        'ai-powered',
        options.targetLanguage,
        ...(options.difficulty ? [options.difficulty] : [])
      ],
      language: options.targetLanguage,
      difficulty: options.difficulty
    });
  };

  return { saveConversation, ...rest };
}

export function useDetectiveSaver() {
  const { saveExerciseContent, ...rest } = useExerciseContentSaver();

  const saveDetectiveGame = async (options: {
    title?: string;
    mysteryCase: any;
    caseTranslation: string;
    mysteryTheme: string;
    suspects: any[];
    evidence: any[];
    conversations: any[];
    solution: string;
    userSolution: string;
    isCorrect: boolean;
    hintsUsed: number;
    targetLanguage: string;
    difficulty: string;
  }) => {
    const title = options.title || 
                 `${options.mysteryTheme} Mystery - ${new Date().toLocaleDateString()}`;

    const content = {
      mysteryCase: options.mysteryCase,
      caseTranslation: options.caseTranslation,
      mysteryTheme: options.mysteryTheme,
      suspects: options.suspects,
      evidence: options.evidence,
      conversations: options.conversations,
      solution: options.solution,
      userSolution: options.userSolution,
      isCorrect: options.isCorrect,
      hintsUsed: options.hintsUsed
    };

    return saveExerciseContent({
      exerciseType: 'detective',
      title,
      content,
      metadata: {
        theme: options.mysteryTheme,
        interviewsConducted: options.suspects.filter((s: any) => s.interviewed).length,
        evidenceFound: options.evidence.filter((e: any) => e.discovered).length,
        hintsUsed: options.hintsUsed,
        solvedCorrectly: options.isCorrect
      },
      tags: [
        options.mysteryTheme,
        'mystery',
        'detective',
        'ai-powered'
      ],
      language: options.targetLanguage,
      difficulty: options.difficulty
    });
  };

  return { saveDetectiveGame, ...rest };
}

export function useCookingSaver() {
  const { saveExerciseContent, ...rest } = useExerciseContentSaver();

  const saveCookingChallenge = async (options: {
    title?: string;
    dishName: string;
    recipe: any;
    performance: {
      finalScore: number;
      mistakes: number;
      stepsCompleted: number;
      totalSteps: number;
      completionTime: number;
    };
    targetLanguage: string;
    difficulty: string;
  }) => {
    const title = options.title || 
                 `${options.dishName} Recipe - ${new Date().toLocaleDateString()}`;

    const content = {
      dishName: options.dishName,
      recipe: {
        description: options.recipe.description,
        ingredients: options.recipe.ingredients,
        steps: options.recipe.steps.map((s: any) => ({
          instruction: s.instruction,
          translation: s.translation,
          completed: s.completed
        }))
      },
      performance: options.performance
    };

    return saveExerciseContent({
      exerciseType: 'cooking',
      title,
      content,
      metadata: {
        dishName: options.dishName,
        finalScore: options.performance.finalScore,
        stepsCompleted: options.performance.stepsCompleted,
        totalSteps: options.performance.totalSteps,
        completionTime: options.performance.completionTime
      },
      tags: [
        options.dishName,
        'recipe',
        'cooking',
        'ai-powered'
      ],
      language: options.targetLanguage,
      difficulty: options.difficulty
    });
  };

  return { saveCookingChallenge, ...rest };
}
