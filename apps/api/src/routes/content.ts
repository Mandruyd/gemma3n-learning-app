import { Router, Request, Response } from 'express';
import { ContentStorageService } from '../services/contentStorage.js';
import { Redis } from 'ioredis';

export function createContentRouter(redis: Redis): Router {
  const router = Router();
  const contentStorage = new ContentStorageService(redis);

  // Store content endpoint (internal use only)
  router.post('/store', async (req: Request, res: Response) => {
    try {
      const { type, text, language, userId, metadata, ttl } = req.body;

      if (!type || !text || !language) {
        res.status(400).json({ error: 'Missing required fields: type, text, language' });
        return;
      }

      const contentId = await contentStorage.storeContent({
        type,
        text,
        language,
        userId,
        metadata,
        ttl
      });

      res.json({ contentId, success: true });
    } catch (error) {
      console.error('Content storage error:', error);
      res.status(500).json({ error: 'Failed to store content' });
    }
  });

  // Get content endpoint (for TTS service)
  router.get('/:contentId', async (req: Request, res: Response) => {
    try {
      const { contentId } = req.params;
      const userId = req.headers['x-user-id'] as string | undefined;

      if (!contentId) {
        res.status(400).json({ error: 'Invalid content ID' });
        return;
      }

      const content = await contentStorage.getContent(contentId);

      if (!content) {
        res.status(404).json({ error: 'Content not found' });
        return;
      }

      // If content has a userId, verify access
      if (content.userId && userId && content.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      res.json({ content });
    } catch (error) {
      console.error('Content retrieval error:', error);
      res.status(500).json({ error: 'Failed to retrieve content' });
    }
  });

  // Validate content access endpoint
  router.post('/validate/:contentId', async (req: Request, res: Response) => {
    try {
      const { contentId } = req.params;
      const { userId } = req.body;

      if (!contentId) {
        res.status(400).json({ error: 'Invalid content ID' });
        return;
      }

      const isValid = await contentStorage.validateContentAccess(contentId, userId || undefined);

      res.json({ valid: isValid });
    } catch (error) {
      console.error('Content validation error:', error);
      res.status(500).json({ error: 'Failed to validate content' });
    }
  });

  // Get user's content list
  router.get('/user/:userId', async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const limit = parseInt(req.query.limit as string) || 10;

      if (!userId) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }

      const contentIds = await contentStorage.getUserContent(userId, limit);

      res.json({ contentIds });
    } catch (error) {
      console.error('User content retrieval error:', error);
      res.status(500).json({ error: 'Failed to retrieve user content' });
    }
  });

  // Delete content endpoint
  router.delete('/:contentId', async (req: Request, res: Response) => {
    try {
      const { contentId } = req.params;
      const userId = req.headers['x-user-id'] as string | undefined;

      if (!contentId) {
        res.status(400).json({ error: 'Invalid content ID' });
        return;
      }

      const deleted = await contentStorage.deleteContent(contentId, userId || undefined);

      if (!deleted) {
        res.status(404).json({ error: 'Content not found or access denied' });
        return;
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Content deletion error:', error);
      res.status(500).json({ error: 'Failed to delete content' });
    }
  });

  // Get batch cached audio endpoint (must come before parameterized routes)
  router.post('/audio/cache/batch', async (req: Request, res: Response) => {
    try {
      const { contentIds } = req.body;

      if (!contentIds || !Array.isArray(contentIds)) {
        res.status(400).json({ error: 'Invalid contentIds array' });
        return;
      }

      const cachedAudioMap = await contentStorage.getCachedAudioBatch(contentIds);
      
      // Convert Map to object for JSON response
      const result: Record<string, { audio: string; mimeType: string }> = {};
      cachedAudioMap.forEach((value, key) => {
        result[key] = value;
      });

      res.json({ cached: result });
    } catch (error) {
      console.error('Batch audio retrieval error:', error);
      res.status(500).json({ error: 'Failed to retrieve cached audio batch' });
    }
  });

  // Cache audio endpoint
  router.post('/audio/cache/:contentId', async (req: Request, res: Response) => {
    try {
      const { contentId } = req.params;
      const { audio, mimeType } = req.body;

      if (!contentId || !audio) {
        res.status(400).json({ error: 'Missing required fields: contentId, audio' });
        return;
      }

      await contentStorage.cacheAudio(contentId, audio, mimeType);

      res.json({ success: true });
    } catch (error) {
      console.error('Audio caching error:', error);
      res.status(500).json({ error: 'Failed to cache audio' });
    }
  });

  // Get cached audio endpoint
  router.get('/audio/cache/:contentId', async (req: Request, res: Response) => {
    try {
      const { contentId } = req.params;

      if (!contentId) {
        res.status(400).json({ error: 'Invalid content ID' });
        return;
      }

      const cachedAudio = await contentStorage.getCachedAudio(contentId);

      if (!cachedAudio) {
        res.status(404).json({ error: 'Cached audio not found' });
        return;
      }

      res.json(cachedAudio);
    } catch (error) {
      console.error('Audio retrieval error:', error);
      res.status(500).json({ error: 'Failed to retrieve cached audio' });
    }
  });

  return router;
}
