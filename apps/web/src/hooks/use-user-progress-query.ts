import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { UserProgressAPI } from '@/lib/api/user-progress-api';

// Query Keys
export const userProgressKeys = {
  all: ['userProgress'] as const,
  detail: (userId?: string) => [...userProgressKeys.all, userId || 'current'] as const,
};

// Types for user progress data
interface UserProgressData {
  id: string;
  userId: string;
  selectedLanguage: string;
  totalXp: number;
  gems: number;
  streak: number;
  lastCompletedDate: string | null;
  availableSkips: number;
  isWordBankEnabled: boolean;
  completedLessonsIt: string[];
  unlockedLessonsIt: string[];
  completedLessonsEs: string[];
  unlockedLessonsEs: string[];
  lessonsCompletedToday: number;
  xpEarnedToday: number;
  activeBoostMultiplier: number;
  boostEndTime: string | null;
  createdAt: string;
  updatedAt: string;
}

// Hook for fetching user progress
export function useUserProgress() {
  return useQuery({
    queryKey: userProgressKeys.detail(),
    queryFn: () => UserProgressAPI.getUserProgress(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 1,
  });
}

// Hook for upserting user progress
export function useUpsertUserProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<UserProgressData>) => UserProgressAPI.upsertUserProgress(data),
    onMutate: async (newData) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: userProgressKeys.detail() });

      // Snapshot the previous value
      const previousProgress = queryClient.getQueryData<UserProgressData>(
        userProgressKeys.detail()
      );

      // Optimistically update to the new value
      if (previousProgress) {
        queryClient.setQueryData(userProgressKeys.detail(), {
          ...previousProgress,
          ...newData,
        });
      }

      // Return a context object with the snapshotted value
      return { previousProgress };
    },
    onError: (err, newData, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousProgress) {
        queryClient.setQueryData(
          userProgressKeys.detail(),
          context.previousProgress
        );
      }
      console.error('Error updating user progress:', err);
      toast.error('Failed to update progress');
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: userProgressKeys.detail() });
    },
  });
}

// Hook for incrementing XP
export function useIncrementXP() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (amount: number) => UserProgressAPI.incrementXP(amount),
    onMutate: async (amount) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: userProgressKeys.detail() });

      // Snapshot the previous value
      const previousProgress = queryClient.getQueryData<UserProgressData>(
        userProgressKeys.detail()
      );

      // Optimistically update to the new value
      if (previousProgress) {
        queryClient.setQueryData(userProgressKeys.detail(), {
          ...previousProgress,
          totalXp: previousProgress.totalXp + amount,
        });
      }

      // Return a context with the snapshotted value
      return { previousProgress, amount };
    },
    onError: (err, amount, context) => {
      // If the mutation fails, use the context to roll back
      if (context?.previousProgress) {
        queryClient.setQueryData(
          userProgressKeys.detail(),
          context.previousProgress
        );
      }
      console.error('Error incrementing XP:', err);
      toast.error('Failed to add XP');
    },
    onSuccess: (data, amount) => {
      // Show success feedback
      toast.success(`+${amount} XP earned!`);
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: userProgressKeys.detail() });
    },
  });
}

// Hook for incrementing Gems
export function useIncrementGems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (amount: number) => UserProgressAPI.incrementGems(amount),
    onMutate: async (amount) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: userProgressKeys.detail() });

      // Snapshot the previous value
      const previousProgress = queryClient.getQueryData<UserProgressData>(
        userProgressKeys.detail()
      );

      // Optimistically update to the new value
      if (previousProgress) {
        queryClient.setQueryData(userProgressKeys.detail(), {
          ...previousProgress,
          gems: previousProgress.gems + amount,
        });
      }

      // Return a context with the snapshotted value
      return { previousProgress, amount };
    },
    onError: (err, amount, context) => {
      // If the mutation fails, use the context to roll back
      if (context?.previousProgress) {
        queryClient.setQueryData(
          userProgressKeys.detail(),
          context.previousProgress
        );
      }
      console.error('Error incrementing gems:', err);
      toast.error('Failed to add gems');
    },
    onSuccess: (data, amount) => {
      // Show success feedback
      if (amount > 0) {
        toast.success(`+${amount} gems earned!`);
      }
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: userProgressKeys.detail() });
    },
  });
}

// Hook for spending gems (negative increment)
export function useSpendGems() {
  const queryClient = useQueryClient();
  const incrementGems = useIncrementGems();

  return useMutation({
    mutationFn: async (amount: number) => {
      const currentProgress = queryClient.getQueryData<UserProgressData>(
        userProgressKeys.detail()
      );
      
      if (!currentProgress || currentProgress.gems < amount) {
        throw new Error('Insufficient gems');
      }
      
      return incrementGems.mutateAsync(-amount);
    },
    onError: (err) => {
      if (err.message === 'Insufficient gems') {
        toast.error('Not enough gems!');
      } else {
        toast.error('Failed to spend gems');
      }
    },
  });
}

// Combined hook for easy access to progress data and mutations
export function useGameProgress() {
  const { data: progress, isLoading, error } = useUserProgress();
  const upsertProgress = useUpsertUserProgress();
  const incrementXP = useIncrementXP();
  const incrementGems = useIncrementGems();
  const spendGems = useSpendGems();

  return {
    // Data
    progress,
    isLoading,
    error,
    
    // Mutations
    updateProgress: upsertProgress.mutate,
    addXP: incrementXP.mutate,
    addGems: incrementGems.mutate,
    spendGems: spendGems.mutate,
    
    // Mutation states
    isUpdatingProgress: upsertProgress.isPending,
    isAddingXP: incrementXP.isPending,
    isAddingGems: incrementGems.isPending,
    isSpendingGems: spendGems.isPending,
  };
}
