import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { contentAPIClient } from '@/lib/content-api-client';

// Query Keys
export const contentKeys = {
  all: ['content'] as const,
  detail: (id: string) => [...contentKeys.all, 'detail', id] as const,
  userContent: (userId: string) => [...contentKeys.all, 'user', userId] as const,
  validation: (id: string) => [...contentKeys.all, 'validation', id] as const,
};

// Types
interface StoreContentParams {
  type: 'story' | 'conversation' | 'detective' | 'cooking' | 'general';
  text: string;
  language: string;
  userId?: string;
  metadata?: Record<string, any>;
  ttl?: number;
}

interface StoreContentBatchParams {
  type: 'story' | 'conversation' | 'detective' | 'cooking' | 'general';
  segments: Array<{
    text: string;
    metadata?: Record<string, any>;
  }>;
  language: string;
  userId?: string;
  ttl?: number;
}

// Hook for fetching content detail
export function useContentDetail(contentId: string, userId?: string) {
  return useQuery({
    queryKey: contentKeys.detail(contentId),
    queryFn: () => contentAPIClient.getContent(contentId, userId),
    enabled: !!contentId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

// Hook for fetching user's content list
export function useUserContent(userId: string, limit: number = 10) {
  return useQuery({
    queryKey: contentKeys.userContent(userId),
    queryFn: () => contentAPIClient.getUserContent(userId, limit),
    enabled: !!userId,
    staleTime: 3 * 60 * 1000, // 3 minutes
  });
}

// Hook for validating content access
export function useValidateContentAccess(contentId: string, userId?: string) {
  return useQuery({
    queryKey: contentKeys.validation(contentId),
    queryFn: () => contentAPIClient.validateAccess(contentId, userId),
    enabled: !!contentId,
    staleTime: 60 * 1000, // 1 minute
  });
}

// Hook for storing content
export function useStoreContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: StoreContentParams) => contentAPIClient.storeContent(params),
    onSuccess: (contentId, variables) => {
      // Invalidate user content list if userId is provided
      if (variables.userId) {
        queryClient.invalidateQueries({ 
          queryKey: contentKeys.userContent(variables.userId) 
        });
      }
      
      toast.success('Content stored successfully');
    },
    onError: (error: Error) => {
      console.error('Error storing content:', error);
      toast.error(error.message || 'Failed to store content');
    },
  });
}

// Hook for storing content batch
export function useStoreContentBatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: StoreContentBatchParams) => contentAPIClient.storeContentBatch(params),
    onSuccess: (contentIds, variables) => {
      // Invalidate user content list if userId is provided
      if (variables.userId) {
        queryClient.invalidateQueries({ 
          queryKey: contentKeys.userContent(variables.userId) 
        });
      }
      
      toast.success(`${contentIds.length} content items stored successfully`);
    },
    onError: (error: Error) => {
      console.error('Error storing content batch:', error);
      toast.error(error.message || 'Failed to store content batch');
    },
  });
}

// Hook for deleting content
export function useDeleteContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ contentId, userId }: { contentId: string; userId?: string }) => 
      contentAPIClient.deleteContent(contentId, userId),
    onMutate: async ({ contentId, userId }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: contentKeys.detail(contentId) });
      
      if (userId) {
        await queryClient.cancelQueries({ 
          queryKey: contentKeys.userContent(userId) 
        });
      }

      // Optimistically remove from cache
      if (userId) {
        const previousContent = queryClient.getQueryData<string[]>(
          contentKeys.userContent(userId)
        );
        
        if (previousContent) {
          queryClient.setQueryData(
            contentKeys.userContent(userId),
            previousContent.filter(id => id !== contentId)
          );
        }
      }

      // Remove detail from cache
      queryClient.removeQueries({ queryKey: contentKeys.detail(contentId) });
      
      return { contentId, userId };
    },
    onError: (err, variables, context) => {
      // Revalidate on error
      if (context?.userId) {
        queryClient.invalidateQueries({ 
          queryKey: contentKeys.userContent(context.userId) 
        });
      }
      
      console.error('Error deleting content:', err);
      toast.error('Failed to delete content');
    },
    onSuccess: (success, variables) => {
      if (success) {
        toast.success('Content deleted successfully');
      } else {
        toast.error('Failed to delete content');
        
        // Revalidate on failure
        if (variables.userId) {
          queryClient.invalidateQueries({ 
            queryKey: contentKeys.userContent(variables.userId) 
          });
        }
      }
    },
  });
}
