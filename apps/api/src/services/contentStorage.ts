import { Redis } from 'ioredis';
import crypto from 'crypto';

export interface StoredContent {
  id: string;
  type: 'story' | 'conversation' | 'detective' | 'cooking' | 'general';
  text: string;
  language: string;
  userId?: string;
  metadata?: Record<string, any>;
  createdAt: number;
  expiresAt: number;
}

export class ContentStorageService {
  private redis: Redis;
  private ttl: number = 3600; // 1 hour default TTL

  constructor(redis: Redis) {
    this.redis = redis;
  }

  /**
   * Generate a unique content ID
   */
  private generateContentId(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  /**
   * Store AI-generated content in Redis
   */
  async storeContent(params: {
    type: StoredContent['type'];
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

    const key = `content:${contentId}`;
    
    // Store in Redis with TTL
    await this.redis.setex(
      key,
      ttl,
      JSON.stringify(content)
    );

    // Also store in a user's content set if userId is provided
    if (params.userId) {
      const userKey = `user:${params.userId}:content`;
      await this.redis.zadd(userKey, now, contentId);
      
      // Expire old entries (keep last 100)
      const count = await this.redis.zcard(userKey);
      if (count > 100) {
        await this.redis.zremrangebyrank(userKey, 0, -101);
      }
    }

    return contentId;
  }

  /**
   * Retrieve content by ID
   */
  async getContent(contentId: string): Promise<StoredContent | null> {
    const key = `content:${contentId}`;
    const data = await this.redis.get(key);
    
    if (!data) {
      return null;
    }

    try {
      return JSON.parse(data) as StoredContent;
    } catch (error) {
      console.error('Failed to parse content:', error);
      return null;
    }
  }

  /**
   * Check if content exists and belongs to user (if userId provided)
   */
  async validateContentAccess(contentId: string, userId?: string | undefined): Promise<boolean> {
    const content = await this.getContent(contentId);
    
    if (!content) {
      return false;
    }

    // If no userId provided, content is accessible
    if (!userId) {
      return true;
    }

    // If content has a userId, it must match
    if (content.userId && content.userId !== userId) {
      return false;
    }

    return true;
  }

  /**
   * Store multiple content segments (for story chapters, etc.)
   */
  async storeContentBatch(params: {
    type: StoredContent['type'];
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
        ttl: params.ttl
      });
      contentIds.push(contentId);
    }

    return contentIds;
  }

  /**
   * Get user's recent content IDs
   */
  async getUserContent(userId: string, limit: number = 10): Promise<string[]> {
    const userKey = `user:${userId}:content`;
    const contentIds = await this.redis.zrevrange(userKey, 0, limit - 1);
    return contentIds;
  }

  /**
   * Delete content
   */
  async deleteContent(contentId: string, userId?: string | undefined): Promise<boolean> {
    const content = await this.getContent(contentId);
    
    if (!content) {
      return false;
    }

    // Check ownership if userId provided
    if (userId && content.userId && content.userId !== userId) {
      return false;
    }

    const key = `content:${contentId}`;
    await this.redis.del(key);

    // Remove from user's set if applicable
    if (content.userId) {
      const userKey = `user:${content.userId}:content`;
      await this.redis.zrem(userKey, contentId);
    }

    return true;
  }

  /**
   * Cache generated audio (MP3) in Redis
   */
  async cacheAudio(contentId: string, audioData: string, mimeType: string = 'audio/mpeg'): Promise<void> {
    const key = `audio:mp3:${contentId}`;
    const ttl = 7200; // 2 hours TTL for audio cache
    
    const audioCache = {
      audio: audioData,
      mimeType: mimeType,
      cachedAt: Date.now()
    };
    
    await this.redis.setex(key, ttl, JSON.stringify(audioCache));
  }

  /**
   * Get cached audio from Redis
   */
  async getCachedAudio(contentId: string): Promise<{ audio: string; mimeType: string } | null> {
    const key = `audio:mp3:${contentId}`;
    const data = await this.redis.get(key);
    
    if (!data) {
      return null;
    }
    
    try {
      const audioCache = JSON.parse(data);
      return {
        audio: audioCache.audio,
        mimeType: audioCache.mimeType || 'audio/mpeg'
      };
    } catch (error) {
      console.error('Failed to parse cached audio:', error);
      return null;
    }
  }

  /**
   * Get multiple cached audio files
   */
  async getCachedAudioBatch(contentIds: string[]): Promise<Map<string, { audio: string; mimeType: string }>> {
    const results = new Map<string, { audio: string; mimeType: string }>();
    
    if (contentIds.length === 0) {
      return results;
    }
    
    // Use Redis pipeline for efficiency
    const pipeline = this.redis.pipeline();
    const keys = contentIds.map(id => `audio:mp3:${id}`);
    
    keys.forEach(key => pipeline.get(key));
    
    const responses = await pipeline.exec();
    
    if (!responses) {
      return results;
    }
    
    contentIds.forEach((contentId, index) => {
      const response = responses[index];
      if (response && response.length === 2) {
        const [error, data] = response;
        if (!error && data) {
          try {
            const audioCache = JSON.parse(data as string);
            results.set(contentId, {
              audio: audioCache.audio,
              mimeType: audioCache.mimeType || 'audio/mpeg'
            });
          } catch (err) {
            console.error(`Failed to parse cached audio for ${contentId}:`, err);
          }
        }
      }
    });
    
    return results;
  }

  /**
   * Delete cached audio
   */
  async deleteCachedAudio(contentId: string): Promise<void> {
    const key = `audio:mp3:${contentId}`;
    await this.redis.del(key);
  }
}
