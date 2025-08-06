import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  SavedContent, 
  ContentType,
} from '@/types/saved-content';

// Query Keys
export const savedContentKeys = {
  all: ['savedContent'] as const,
  lists: () => [...savedContentKeys.all, 'list'] as const,
  list: (filters?: { contentType?: ContentType }) => 
    [...savedContentKeys.lists(), filters] as const,
  detail: (id: string) => [...savedContentKeys.all, 'detail', id] as const,
};

// Map database fields to interface fields
interface SavedContentDB {
  id: string;
  user_id: string;
  content_type: ContentType;
  title: string;
  content: any;
  metadata: any;
  audio_urls?: any;
  is_favorite: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
  last_accessed_at?: string;
}

// Convert DB format to interface format
function mapDBToSavedContent(dbContent: SavedContentDB): SavedContent {
  return {
    id: dbContent.id,
    userId: dbContent.user_id,
    contentType: dbContent.content_type,
    title: dbContent.title,
    content: dbContent.content,
    metadata: dbContent.metadata,
    audioUrls: dbContent.audio_urls,
    isFavorite: dbContent.is_favorite,
    tags: dbContent.tags,
    createdAt: dbContent.created_at,
    updatedAt: dbContent.updated_at,
    lastAccessedAt: dbContent.last_accessed_at
  };
}

// API Functions
const savedContentAPI = {
  fetchAll: async (contentType?: ContentType): Promise<SavedContent[]> => {
    const params = new URLSearchParams();
    if (contentType) params.append('type', contentType);
    
    const response = await fetch(`/api/saved-content?${params.toString()}`);
    const result = await response.json();
    
    if (result.anonymous) {
      // For anonymous users, return empty array (they should use localStorage fallback)
      return [];
    }
    
    if (!response.ok) {
      throw new Error('Failed to fetch saved content');
    }
    
    return (result.data || []).map(mapDBToSavedContent);
  },

  create: async (payload: {
    contentType: string;
    title: string;
    content: any;
    metadata: any;
    tags: string[];
  }): Promise<SavedContent> => {
    const response = await fetch('/api/saved-content', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    
    if (result.anonymous) {
      // For anonymous users, create a local mock response
      return {
        id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: 'anonymous',
        contentType: payload.contentType as ContentType,
        title: payload.title,
        content: payload.content,
        metadata: payload.metadata,
        isFavorite: false,
        tags: payload.tags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    if (!response.ok) {
      const error = result.error || 'Failed to save content';
      throw new Error(error);
    }

    return mapDBToSavedContent(result.data);
  },

  update: async (id: string, updates: Partial<SavedContent>): Promise<SavedContent> => {
    // Convert camelCase back to snake_case for database
    const dbUpdates: any = {};
    if (updates.isFavorite !== undefined) dbUpdates.is_favorite = updates.isFavorite;
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
    if (updates.metadata !== undefined) dbUpdates.metadata = updates.metadata;
    
    const response = await fetch('/api/saved-content', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id,
        ...dbUpdates,
      }),
    });

    const result = await response.json();
    
    if (result.anonymous) {
      // For anonymous users, create a mock updated response
      return {
        id,
        userId: 'anonymous',
        contentType: 'assistant_chat' as ContentType,
        title: updates.title || 'Local Content',
        content: updates.content || { messages: [], language: 'it', lastMessage: '', topics: [] },
        metadata: updates.metadata || { language: 'it', messageCount: 0, hasNavigationActions: false, topics: [] },
        isFavorite: updates.isFavorite || false,
        tags: updates.tags || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    if (!response.ok) {
      throw new Error('Failed to update content');
    }

    return mapDBToSavedContent(result.data);
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`/api/saved-content?id=${id}`, {
      method: 'DELETE',
    });

    const result = await response.json();
    
    if (result.anonymous) {
      // For anonymous users, deletion is handled locally
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to delete content');
    }
  },
};

// Main Hook
export function useSavedContent(contentType?: ContentType) {
  const queryClient = useQueryClient();

  // Query for fetching saved content
  const { data: savedContent = [], isLoading, error } = useQuery({
    queryKey: savedContentKeys.list({ contentType }),
    queryFn: () => savedContentAPI.fetchAll(contentType),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  });

  // Mutation for creating content
  const createMutation = useMutation({
    mutationFn: savedContentAPI.create,
    onSuccess: (newContent) => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: savedContentKeys.lists() });
      
      // Optimistically update the cache
      queryClient.setQueryData(
        savedContentKeys.list({ contentType }),
        (old: SavedContent[] = []) => [newContent, ...old]
      );
      
      toast.success('Content saved successfully');
    },
    onError: (error: Error) => {
      console.error('Error saving content:', error);
      toast.error(error.message || 'Failed to save content');
    },
  });

  // Mutation for updating content
  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<SavedContent> }) =>
      savedContentAPI.update(id, updates),
    onMutate: async ({ id, updates }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: savedContentKeys.list({ contentType }) });

      // Snapshot the previous value
      const previousContent = queryClient.getQueryData<SavedContent[]>(
        savedContentKeys.list({ contentType })
      );

      // Optimistically update
      queryClient.setQueryData(
        savedContentKeys.list({ contentType }),
        (old: SavedContent[] = []) =>
          old.map(item => item.id === id ? { ...item, ...updates } : item)
      );

      // Return a context object with the snapshotted value
      return { previousContent };
    },
    onError: (err, variables, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousContent) {
        queryClient.setQueryData(
          savedContentKeys.list({ contentType }),
          context.previousContent
        );
      }
      console.error('Error updating content:', err);
      toast.error('Failed to update content');
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: savedContentKeys.list({ contentType }) });
    },
  });

  // Mutation for deleting content
  const deleteMutation = useMutation({
    mutationFn: savedContentAPI.delete,
    onMutate: async (id) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: savedContentKeys.list({ contentType }) });

      // Snapshot the previous value
      const previousContent = queryClient.getQueryData<SavedContent[]>(
        savedContentKeys.list({ contentType })
      );

      // Optimistically update
      queryClient.setQueryData(
        savedContentKeys.list({ contentType }),
        (old: SavedContent[] = []) => old.filter(item => item.id !== id)
      );

      // Return a context object with the snapshotted value
      return { previousContent };
    },
    onError: (err, variables, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousContent) {
        queryClient.setQueryData(
          savedContentKeys.list({ contentType }),
          context.previousContent
        );
      }
      console.error('Error deleting content:', err);
      toast.error('Failed to delete content');
    },
    onSuccess: () => {
      toast.success('Content deleted successfully');
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: savedContentKeys.list({ contentType }) });
    },
  });

  // Helper function to toggle favorite
  const toggleFavorite = (id: string) => {
    const item = savedContent.find(c => c.id === id);
    if (!item) return;
    
    updateMutation.mutate({
      id,
      updates: { isFavorite: !item.isFavorite }
    });
  };

  return {
    // Data
    savedContent,
    isLoading,
    error,
    
    // Mutations
    saveContent: createMutation.mutate,
    updateContent: updateMutation.mutate,
    deleteContent: deleteMutation.mutate,
    toggleFavorite,
    
    // Mutation states
    isSaving: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    
    // Refetch function
    refetch: () => queryClient.invalidateQueries({ queryKey: savedContentKeys.list({ contentType }) }),
  };
}

// Hook for fetching a single content item
export function useSavedContentDetail(id: string) {
  const queryClient = useQueryClient();
  
  return useQuery({
    queryKey: savedContentKeys.detail(id),
    queryFn: async () => {
      // First try to get it from the list cache
      const allContent = queryClient.getQueryData<SavedContent[]>(savedContentKeys.lists());
      const cached = allContent?.find(item => item.id === id);
      if (cached) return cached;
      
      // Otherwise fetch it
      const response = await fetch(`/api/saved-content/${id}`);
      if (!response.ok) {
        throw new Error('Failed to fetch content');
      }
      const { data } = await response.json();
      return mapDBToSavedContent(data);
    },
    enabled: !!id,
  });
}
