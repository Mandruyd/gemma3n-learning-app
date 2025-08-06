import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { aiExerciseClient } from '@/lib/ai-exercise-client';
import { LanguageCode } from '@/lib/languages';
import { createMutationErrorHandler } from '@repo/utils';

type SupportedProvider = 'google' | 'openai' | 'ollama' | 'lmstudio' | 'local';

// Query Keys
export const aiExerciseKeys = {
  all: ['aiExercise'] as const,
  story: () => [...aiExerciseKeys.all, 'story'] as const,
  detective: () => [...aiExerciseKeys.all, 'detective'] as const,
  cooking: () => [...aiExerciseKeys.all, 'cooking'] as const,
};

// Story Adventure Types
interface StoryInitializeParams {
  theme: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface StoryContinueParams {
  storyContext: string;
  choice: string;
  choiceDifficulty: string;
  theme: string;
  language: LanguageCode;
  isNearEnd: boolean;
  provider?: SupportedProvider;
}

// Detective Game Types
interface DetectiveSetupParams {
  theme: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface DetectiveInterviewParams {
  suspect: {
    name: string;
    role: string;
    description: string;
  };
  mysteryCase: string;
  userQuestion: string;
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface DetectiveHintParams {
  mysteryCase: string;
  interviewedCount: number;
  totalSuspects: number;
  evidenceFound: number;
  totalEvidence: number;
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface DetectiveEvaluateParams {
  mysteryCase: string;
  correctSolution: string;
  userSolution: string;
  language: LanguageCode;
  provider?: SupportedProvider;
}

// Cooking Challenge Types
interface CookingRecipeParams {
  dishName: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface CookingEvaluateParams {
  instruction: string;
  expectedActions: string[];
  userAction: string;
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface CookingHintParams {
  instruction: string;
  expectedActions: string[];
  language: LanguageCode;
  provider?: SupportedProvider;
}

// Story Adventure Hooks
export function useInitializeStory() {
  return useMutation({
    mutationFn: (params: StoryInitializeParams) => aiExerciseClient.initializeStory(params),
    onError: (error: Error) => {
      console.error('Error initializing story:', error);
      toast.error('Failed to create story. Please try again.');
    },
  });
}

export function useContinueStory() {
  return useMutation({
    mutationFn: (params: StoryContinueParams) => aiExerciseClient.continueStory(params),
    onError: (error: Error) => {
      console.error('Error continuing story:', error);
      toast.error('Failed to continue story. Please try again.');
    },
  });
}

// Detective Game Hooks
export function useSetupDetectiveCase() {
  return useMutation({
    mutationFn: (params: DetectiveSetupParams) => aiExerciseClient.setupDetectiveCase(params),
    onError: (error: Error) => {
      console.error('Error setting up detective case:', error);
      toast.error('Failed to create mystery. Please try again.');
    },
  });
}

export function useInterviewSuspect() {
  return useMutation({
    mutationFn: (params: DetectiveInterviewParams) => aiExerciseClient.interviewSuspect(params),
    onError: createMutationErrorHandler('Error interviewing suspect'),
  });
}

export function useGetDetectiveHint() {
  return useMutation({
    mutationFn: (params: DetectiveHintParams) => aiExerciseClient.getDetectiveHint(params),
    onError: createMutationErrorHandler('Error getting detective hint'),
  });
}

export function useEvaluateDetectiveSolution() {
  return useMutation({
    mutationFn: (params: DetectiveEvaluateParams) => aiExerciseClient.evaluateDetectiveSolution(params),
    onError: (error: Error) => {
      console.error('Error evaluating solution:', error);
      toast.error('Failed to evaluate solution. Please try again.');
    },
  });
}

// Cooking Challenge Hooks
export function useGenerateRecipe() {
  return useMutation({
    mutationFn: (params: CookingRecipeParams) => aiExerciseClient.generateRecipe(params),
    onError: (error: Error) => {
      console.error('Error generating recipe:', error);
      toast.error('Failed to generate recipe. Please try again.');
    },
  });
}

export function useEvaluateCookingAction() {
  return useMutation({
    mutationFn: (params: CookingEvaluateParams) => aiExerciseClient.evaluateCookingAction(params),
    onError: (error: Error) => {
      console.error('Error evaluating cooking action:', error);
      toast.error('Failed to evaluate action. Please try again.');
    },
  });
}

export function useGetCookingHint() {
  return useMutation({
    mutationFn: (params: CookingHintParams) => aiExerciseClient.getCookingHint(params),
    onError: (error: Error) => {
      console.error('Error getting cooking hint:', error);
      toast.error('Failed to get hint. Please try again.');
    },
  });
}

// Combined hooks for easier usage in components
export function useStoryAdventure() {
  const initializeStory = useInitializeStory();
  const continueStory = useContinueStory();

  return {
    initializeStory: initializeStory.mutate,
    continueStory: continueStory.mutate,
    isInitializing: initializeStory.isPending,
    isContinuing: continueStory.isPending,
    isLoading: initializeStory.isPending || continueStory.isPending,
  };
}

export function useDetectiveGame() {
  const setupCase = useSetupDetectiveCase();
  const interviewSuspect = useInterviewSuspect();
  const getHint = useGetDetectiveHint();
  const evaluateSolution = useEvaluateDetectiveSolution();

  return {
    setupCase: setupCase.mutate,
    interviewSuspect: interviewSuspect.mutate,
    getHint: getHint.mutate,
    evaluateSolution: evaluateSolution.mutate,
    isSettingUp: setupCase.isPending,
    isInterviewing: interviewSuspect.isPending,
    isGettingHint: getHint.isPending,
    isEvaluating: evaluateSolution.isPending,
    isLoading: setupCase.isPending || interviewSuspect.isPending || getHint.isPending || evaluateSolution.isPending,
  };
}

export function useCookingChallenge() {
  const generateRecipe = useGenerateRecipe();
  const evaluateAction = useEvaluateCookingAction();
  const getHint = useGetCookingHint();

  return {
    generateRecipe: generateRecipe.mutate,
    evaluateAction: evaluateAction.mutate,
    getHint: getHint.mutate,
    isGenerating: generateRecipe.isPending,
    isEvaluating: evaluateAction.isPending,
    isGettingHint: getHint.isPending,
    isLoading: generateRecipe.isPending || evaluateAction.isPending || getHint.isPending,
  };
}
