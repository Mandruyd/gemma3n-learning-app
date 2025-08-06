import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { 
  SavedContent, 
  ContentType,
  UseSavedContentReturn 
} from '@/types/saved-content';

// Local storage key for anonymous content
const LOCAL_STORAGE_KEY = 'learning_app_saved_content';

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

// Local storage helpers
const getLocalContent = (): SavedContent[] => {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load local content:', error);
    return [];
  }
};

const setLocalContent = (content: SavedContent[]): void => {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(content));
  } catch (error) {
    console.error('Failed to save local content:', error);
  }
};

export function useSavedContentHybrid(): UseSavedContentReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [savedContent, setSavedContent] = useState<SavedContent[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  // Check authentication status on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/saved-content?limit=1');
        const data = await response.json();
        setIsAuthenticated(!data.anonymous);
      } catch (error) {
        setIsAuthenticated(false);
      }
    };
    
    checkAuth();
  }, []);

  const fetchSavedContent = useCallback(async (contentType?: ContentType) => {
    setIsLoading(true);
    try {
      // Try to fetch from server first
      const params = new URLSearchParams();
      if (contentType) params.append('type', contentType);
      
      const response = await fetch(`/api/saved-content?${params.toString()}`);
      const result = await response.json();
      
      if (result.anonymous) {
        // User is not authenticated, use localStorage
        setIsAuthenticated(false);
        const localContent = getLocalContent();
        const filteredContent = contentType 
          ? localContent.filter(item => item.contentType === contentType)
          : localContent;
        setSavedContent(filteredContent);
        return filteredContent;
      } else {
        // User is authenticated, use server data
        setIsAuthenticated(true);
        const mappedData = (result.data || []).map(mapDBToSavedContent);
        setSavedContent(mappedData);
        return mappedData;
      }
    } catch (error) {
      // Fallback to localStorage on error
      setIsAuthenticated(false);
      const localContent = getLocalContent();
      const filteredContent = contentType 
        ? localContent.filter(item => item.contentType === contentType)
        : localContent;
      setSavedContent(filteredContent);
      toast.error('Using offline mode - sign in to sync across devices');
      return filteredContent;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveContent = useCallback(async (
    contentType: string,
    title: string,
    content: any,
    metadata: any,
    tags: string[] = []
  ) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/saved-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contentType,
          title,
          content,
          metadata,
          tags,
        }),
      });

      const result = await response.json();

      if (result.anonymous) {
        // Save to localStorage for anonymous users
        const newContent: SavedContent = {
          id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          userId: 'anonymous',
          contentType: contentType as ContentType,
          title,
          content,
          metadata,
          isFavorite: false,
          tags,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const localContent = getLocalContent();
        const updatedContent = [newContent, ...localContent];
        setLocalContent(updatedContent);
        setSavedContent(prev => [newContent, ...prev]);
        
        toast.success('Content saved locally - sign in to sync across devices');
        return newContent;
      } else {
        // Authenticated user - use server response
        const mappedData = mapDBToSavedContent(result.data);
        setSavedContent(prev => [mappedData, ...prev]);
        toast.success('Content saved successfully');
        return mappedData;
      }
    } catch (error) {
      // Fallback to localStorage on error
      const newContent: SavedContent = {
        id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: 'anonymous',
        contentType: contentType as ContentType,
        title,
        content,
        metadata,
        isFavorite: false,
        tags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const localContent = getLocalContent();
      const updatedContent = [newContent, ...localContent];
      setLocalContent(updatedContent);
      setSavedContent(prev => [newContent, ...prev]);
      
      toast.error('Saved locally - sign in to sync across devices');
      return newContent;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateContent = useCallback(async (
    id: string,
    updates: Partial<SavedContent>
  ) => {
    setIsLoading(true);
    try {
      // Convert camelCase to snake_case for database
      const dbUpdates: any = {};
      
      if (updates.content !== undefined) dbUpdates.content = updates.content;
      if (updates.metadata !== undefined) dbUpdates.metadata = updates.metadata;
      if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
      if (updates.title !== undefined) dbUpdates.title = updates.title;
      if (updates.isFavorite !== undefined) dbUpdates.is_favorite = updates.isFavorite;
      if (updates.audioUrls !== undefined) dbUpdates.audio_urls = updates.audioUrls;
      if (updates.updatedAt !== undefined) dbUpdates.updated_at = updates.updatedAt;
      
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
        // Update localStorage for anonymous users
        const localContent = getLocalContent();
        const updatedContent = localContent.map(item => 
          item.id === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
        );
        setLocalContent(updatedContent);
        setSavedContent(prev => 
          prev.map(item => item.id === id ? { ...item, ...updates } : item)
        );
        
        const updatedItem = updatedContent.find(item => item.id === id);
        if (!updatedItem) throw new Error('Content not found');
        
        return updatedItem;
      } else {
        // Authenticated user - use server response
        const mappedData = mapDBToSavedContent(result.data);
        setSavedContent(prev => 
          prev.map(item => item.id === id ? mappedData : item)
        );
        return mappedData;
      }
    } catch (error) {
      // Fallback to localStorage update on error
      const localContent = getLocalContent();
      const updatedContent = localContent.map(item => 
        item.id === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
      );
      setLocalContent(updatedContent);
      setSavedContent(prev => 
        prev.map(item => item.id === id ? { ...item, ...updates } : item)
      );
      
      const updatedItem = updatedContent.find(item => item.id === id);
      if (!updatedItem) throw new Error('Content not found');
      
      toast.error('Updated locally - sign in to sync across devices');
      return updatedItem;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteContent = useCallback(async (id: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/saved-content?id=${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.anonymous) {
        // Delete from localStorage for anonymous users
        const localContent = getLocalContent();
        const filteredContent = localContent.filter(item => item.id !== id);
        setLocalContent(filteredContent);
        setSavedContent(prev => prev.filter(item => item.id !== id));
        
        toast.success('Content deleted locally');
      } else {
        // Authenticated user - content deleted from server
        setSavedContent(prev => prev.filter(item => item.id !== id));
        toast.success('Content deleted successfully');
      }
    } catch (error) {
      // Fallback to localStorage deletion on error
      const localContent = getLocalContent();
      const filteredContent = localContent.filter(item => item.id !== id);
      setLocalContent(filteredContent);
      setSavedContent(prev => prev.filter(item => item.id !== id));
      
      toast.error('Deleted locally - sign in to sync across devices');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const toggleFavorite = useCallback(async (id: string): Promise<SavedContent> => {
    const item = savedContent.find(c => c.id === id);
    if (!item) {
      throw new Error('Content not found');
    }
    
    return updateContent(id, { isFavorite: !item.isFavorite });
  }, [savedContent, updateContent]);

  // Load local content on mount if not authenticated
  useEffect(() => {
    if (isAuthenticated === false && savedContent.length === 0) {
      const localContent = getLocalContent();
      setSavedContent(localContent);
    }
  }, [isAuthenticated]);

  return {
    savedContent,
    isLoading,
    fetchSavedContent,
    saveContent,
    updateContent,
    deleteContent,
    toggleFavorite,
  };
}
