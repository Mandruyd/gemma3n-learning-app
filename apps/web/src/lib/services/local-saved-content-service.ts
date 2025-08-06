import { SavedContent, ContentType } from '@/types/saved-content';

// Local storage key for anonymous content
const LOCAL_STORAGE_KEY = 'learning_app_saved_content';

export class LocalSavedContentService {
  /**
   * Get all saved content from localStorage
   */
  static getAll(contentType?: ContentType): SavedContent[] {
    if (typeof window === 'undefined') return [];
    
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      const allContent: SavedContent[] = stored ? JSON.parse(stored) : [];
      
      if (contentType) {
        return allContent.filter(item => item.contentType === contentType);
      }
      
      return allContent;
    } catch (error) {
      console.error('Failed to load local saved content:', error);
      return [];
    }
  }

  /**
   * Save content to localStorage
   */
  static save(
    contentType: ContentType,
    title: string,
    content: any,
    metadata: any,
    tags: string[] = []
  ): SavedContent {
    const newContent: SavedContent = {
      id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: 'anonymous',
      contentType,
      title,
      content,
      metadata,
      isFavorite: false,
      tags,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const allContent = this.getAll();
      const updatedContent = [newContent, ...allContent];
      
      // Limit to 50 items for storage efficiency
      const limitedContent = updatedContent.slice(0, 50);
      
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(limitedContent));
      return newContent;
    } catch (error) {
      console.error('Failed to save content to localStorage:', error);
      throw new Error('Local storage failed');
    }
  }

  /**
   * Update content in localStorage
   */
  static update(id: string, updates: Partial<SavedContent>): SavedContent {
    try {
      const allContent = this.getAll();
      const itemIndex = allContent.findIndex(item => item.id === id);
      
      if (itemIndex === -1) {
        throw new Error('Content not found');
      }

      const updatedItem = {
        ...allContent[itemIndex],
        ...updates,
        updatedAt: new Date().toISOString()
      };

      allContent[itemIndex] = updatedItem;
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(allContent));
      
      return updatedItem;
    } catch (error) {
      console.error('Failed to update content in localStorage:', error);
      throw new Error('Local storage update failed');
    }
  }

  /**
   * Delete content from localStorage
   */
  static delete(id: string): void {
    try {
      const allContent = this.getAll();
      const filteredContent = allContent.filter(item => item.id !== id);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filteredContent));
    } catch (error) {
      console.error('Failed to delete content from localStorage:', error);
      throw new Error('Local storage deletion failed');
    }
  }

  /**
   * Toggle favorite status
   */
  static toggleFavorite(id: string): SavedContent {
    const allContent = this.getAll();
    const item = allContent.find(c => c.id === id);
    
    if (!item) {
      throw new Error('Content not found');
    }
    
    return this.update(id, { isFavorite: !item.isFavorite });
  }

  /**
   * Clear all local content
   */
  static clear(): void {
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear local storage:', error);
    }
  }

  /**
   * Get storage usage info
   */
  static getStorageInfo(): { itemCount: number; estimatedSizeKB: number } {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      return {
        itemCount: stored ? JSON.parse(stored).length : 0,
        estimatedSizeKB: stored ? Math.round(new Blob([stored]).size / 1024) : 0
      };
    } catch (error) {
      return { itemCount: 0, estimatedSizeKB: 0 };
    }
  }

  /**
   * Migrate local content to server when user logs in
   */
  static async migrateToServer(): Promise<{
    success: number;
    failed: number;
    errors: string[];
  }> {
    const localContent = this.getAll();
    let success = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const item of localContent) {
      try {
        const response = await fetch('/api/saved-content', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contentType: item.contentType,
            title: item.title,
            content: item.content,
            metadata: item.metadata,
            tags: item.tags,
          }),
        });

        if (response.ok) {
          success++;
        } else {
          failed++;
          const result = await response.json();
          errors.push(result.error || 'Unknown error');
        }
      } catch (error) {
        failed++;
        errors.push(error instanceof Error ? error.message : 'Network error');
      }
    }

    // Clear local storage if migration was successful
    if (success > 0 && failed === 0) {
      this.clear();
    }

    return { success, failed, errors };
  }
}
