import { Redis } from 'ioredis';
import { MatchmakingEntry, Player } from '../types/battle.js';

export class MatchmakingService {
  private static readonly QUEUE_KEY = 'matchmaking:queue';
  private static readonly QUEUE_TTL = 30; // 30 seconds timeout
  
  constructor(private redis: Redis) {}

  async addToQueue(entry: MatchmakingEntry): Promise<void> {
    const entryJson = JSON.stringify(entry);
    const score = Date.now(); // Use timestamp as score for FIFO ordering
    
    await this.redis.zadd(MatchmakingService.QUEUE_KEY, score, entryJson);
    
    // Set expiry for the entry
    await this.redis.expire(MatchmakingService.QUEUE_KEY, MatchmakingService.QUEUE_TTL);
  }

  async removeFromQueue(userId: string): Promise<void> {
    // Get all entries
    const entries = await this.redis.zrange(MatchmakingService.QUEUE_KEY, 0, -1);
    
    // Find and remove the user's entry
    for (const entryJson of entries) {
      const entry: MatchmakingEntry = JSON.parse(entryJson);
      if (entry.userId === userId) {
        await this.redis.zrem(MatchmakingService.QUEUE_KEY, entryJson);
        break;
      }
    }
  }

  async findMatch(userId: string, language: string): Promise<MatchmakingEntry | null> {
    // Remove old entries (older than 30 seconds)
    const cutoffTime = Date.now() - (MatchmakingService.QUEUE_TTL * 1000);
    await this.redis.zremrangebyscore(MatchmakingService.QUEUE_KEY, '-inf', cutoffTime);
    
    // Get all current entries
    const entries = await this.redis.zrange(MatchmakingService.QUEUE_KEY, 0, -1);
    
    // Find a match with same language
    for (const entryJson of entries) {
      const entry: MatchmakingEntry = JSON.parse(entryJson);
      
      // Skip self
      if (entry.userId === userId) continue;
      
      // Check language match
      if (entry.language === language) {
        // Remove matched player from queue
        await this.redis.zrem(MatchmakingService.QUEUE_KEY, entryJson);
        return entry;
      }
    }
    
    return null;
  }

  async getQueueSize(language?: string): Promise<number> {
    if (!language) {
      return await this.redis.zcard(MatchmakingService.QUEUE_KEY);
    }
    
    // Count entries for specific language
    const entries = await this.redis.zrange(MatchmakingService.QUEUE_KEY, 0, -1);
    let count = 0;
    
    for (const entryJson of entries) {
      const entry: MatchmakingEntry = JSON.parse(entryJson);
      if (entry.language === language) {
        count++;
      }
    }
    
    return count;
  }

  async isUserInQueue(userId: string): Promise<boolean> {
    const entries = await this.redis.zrange(MatchmakingService.QUEUE_KEY, 0, -1);
    
    for (const entryJson of entries) {
      const entry: MatchmakingEntry = JSON.parse(entryJson);
      if (entry.userId === userId) {
        return true;
      }
    }
    
    return false;
  }

  createPlayerFromEntry(entry: MatchmakingEntry): Player {
    return {
      id: entry.userId,
      username: entry.username,
      rating: entry.rating,
      score: 0,
      connectionStatus: 'connected',
      socketId: entry.socketId
    };
  }
}
