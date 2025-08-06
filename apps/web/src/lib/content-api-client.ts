import { localContentStorage } from './local-content-storage';

// Client for content storage - now using local Supabase storage instead of external API
class ContentAPIClient {
  /**
   * Store content and get content ID
   */
  async storeContent(params: {
    type: 'story' | 'conversation' | 'detective' | 'cooking' | 'general';
    text: string;
    language: string;
    userId?: string;
    metadata?: Record<string, any>;
    ttl?: number;
  }): Promise<string> {
    try {
      return await localContentStorage.storeContent(params);
    } catch (error) {
      console.error('Content storage failed:', error);
      throw new Error(`Failed to store content: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Store multiple content segments
   */
  async storeContentBatch(params: {
    type: 'story' | 'conversation' | 'detective' | 'cooking' | 'general';
    segments: Array<{
      text: string;
      metadata?: Record<string, any>;
    }>;
    language: string;
    userId?: string;
    ttl?: number;
  }): Promise<string[]> {
    const contentIds: string[] = [];

    for (const segment of params.segments) {
      const contentId = await this.storeContent({
        type: params.type,
        text: segment.text,
        language: params.language,
        userId: params.userId,
        metadata: segment.metadata,
        ttl: params.ttl,
      });
      contentIds.push(contentId);
    }

    return contentIds;
  }

  /**
   * Get content by ID
   */
  async getContent(contentId: string, userId?: string): Promise<{
    id: string;
    type: string;
    text: string;
    language: string;
    metadata?: Record<string, any>;
  } | null> {
    try {
      const content = await localContentStorage.getContent(contentId);
      if (!content) {
        return null;
      }

      // Check if user has access (basic check)
      if (userId && content.userId && content.userId !== userId) {
        return null;
      }

      return {
        id: content.id,
        type: content.type,
        text: content.text,
        language: content.language,
        metadata: content.metadata,
      };
    } catch (error) {
      console.error('Failed to get content:', error);
      return null;
    }
  }

  /**
   * Validate content access
   */
  async validateAccess(contentId: string, userId?: string): Promise<boolean> {
    try {
      const content = await localContentStorage.getContent(contentId);
      if (!content) {
        return false;
      }

      // If content has no specific user, it's public
      if (!content.userId) {
        return true;
      }

      // Check if user matches
      return content.userId === userId;
    } catch (error) {
      console.error('Failed to validate content access:', error);
      return false;
    }
  }

  /**
   * Get user's content list
   */
  async getUserContent(userId: string, limit: number = 10): Promise<string[]> {
    // Note: This would require a more complex query in the local storage
    // For now, return empty array as this feature isn't critical
    console.log('getUserContent not implemented for local storage');
    return [];
  }

  /**
   * Delete content
   */
  async deleteContent(contentId: string, userId?: string): Promise<boolean> {
    try {
      // First validate access
      const hasAccess = await this.validateAccess(contentId, userId);
      if (!hasAccess) {
        return false;
      }

      return await localContentStorage.deleteContent(contentId);
    } catch (error) {
      console.error('Failed to delete content:', error);
      return false;
    }
  }
}

export const contentAPIClient = new ContentAPIClient();
