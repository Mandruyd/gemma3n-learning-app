import { v4 as uuidv4 } from 'uuid';

interface StoredContent {
  id: string;
  type: 'story' | 'conversation' | 'detective' | 'cooking' | 'general';
  text: string;
  language: string;
  userId?: string;
  metadata?: Record<string, any>;
  createdAt: number;
  expiresAt: number;
}

/**
 * Local content storage using localStorage instead of external Redis API
 */
class LocalContentStorage {
  private readonly ttl = 3600; // 1 hour default TTL
  private readonly storageKey = 'ai_content_cache';

  /**
   * Generate a unique content ID
   */
  private generateContentId(): string {
    return `content_${uuidv4().replace(/-/g, '')}`;
  }

  /**
   * Get all stored content from localStorage
   */
  private getStoredContent(): Record<string, StoredContent> {
    if (typeof window === 'undefined') {
      return {}; // SSR safety
    }
    
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('Failed to parse stored content:', error);
      return {};
    }
  }

  /**
   * Save content to localStorage
   */
  private saveStoredContent(content: Record<string, StoredContent>): void {
    if (typeof window === 'undefined') {
      return; // SSR safety
    }
    
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(content));
    } catch (error) {
      console.error('Failed to save content to localStorage:', error);
      // If localStorage is full, try to clean up expired content and retry
      this.cleanupExpiredContent();
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(content));
      } catch (retryError) {
        console.error('Failed to save content after cleanup:', retryError);
      }
    }
  }

  /**
   * Store content locally in localStorage
   */
  async storeContent(params: {
    type: 'story' | 'conversation' | 'detective' | 'cooking' | 'general';
    text: string;
    language: string;
    userId?: string;
    metadata?: Record<string, any>;
    ttl?: number;
  }): Promise<string> {
    const contentId = this.generateContentId();
    const now = Date.now();
    const ttl = params.ttl || this.ttl;
    
    const content: StoredContent = {
      id: contentId,
      type: params.type,
      text: params.text,
      language: params.language,
      userId: params.userId,
      metadata: params.metadata,
      createdAt: now,
      expiresAt: now + (ttl * 1000)
    };

    const allContent = this.getStoredContent();
    allContent[contentId] = content;
    this.saveStoredContent(allContent);

    return contentId;
  }

  /**
   * Retrieve content by ID
   */
  async getContent(contentId: string): Promise<StoredContent | null> {
    const allContent = this.getStoredContent();
    const content = allContent[contentId];
    
    if (!content) {
      return null;
    }

    // Check if content has expired
    const now = Date.now();
    
    if (now > content.expiresAt) {
      // Content has expired, delete it
      await this.deleteContent(contentId);
      return null;
    }

    return content;
  }

  /**
   * Delete content by ID
   */
  async deleteContent(contentId: string): Promise<boolean> {
    const allContent = this.getStoredContent();
    
    if (contentId in allContent) {
      delete allContent[contentId];
      this.saveStoredContent(allContent);
      return true;
    }
    
    return false;
  }

  /**
   * Clean up expired content
   */
  async cleanupExpiredContent(): Promise<void> {
    const allContent = this.getStoredContent();
    const now = Date.now();
    let hasChanges = false;
    
    for (const [id, content] of Object.entries(allContent)) {
      if (now > content.expiresAt) {
        delete allContent[id];
        hasChanges = true;
      }
    }
    
    if (hasChanges) {
      this.saveStoredContent(allContent);
    }
  }

  /**
   * Store multiple content items in batch
   */
  async storeContentBatch(items: Array<{
    type: 'story' | 'conversation' | 'detective' | 'cooking' | 'general';
    text: string;
    language: string;
    userId?: string;
    metadata?: Record<string, any>;
    ttl?: number;
  }>): Promise<string[]> {
    const contentIds: string[] = [];
    
    for (const item of items) {
      const contentId = await this.storeContent(item);
      contentIds.push(contentId);
    }
    
    return contentIds;
  }
}

export const localContentStorage = new LocalContentStorage();
