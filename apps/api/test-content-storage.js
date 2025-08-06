import Redis from 'ioredis';
import { ContentStorageService } from './dist/services/contentStorage.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '../../.env.local' });

async function testContentStorage() {
  console.log('🧪 Testing Content Storage Service...\n');
  
  // Initialize Redis
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  console.log(`📡 Connecting to Redis at: ${redisUrl}`);
  
  const redis = new Redis(redisUrl);
  const contentStorage = new ContentStorageService(redis);
  
  try {
    // Test Redis connection
    await redis.ping();
    console.log('✅ Redis connection successful\n');
    
    // Test storing content
    console.log('📝 Storing test content...');
    const contentId = await contentStorage.storeContent({
      type: 'story',
      text: 'This is a test story content in Italian: Ciao, come stai?',
      language: 'it',
      userId: 'test-user-123',
      metadata: {
        theme: 'test-theme',
        difficulty: 'beginner'
      },
      ttl: 60 // 1 minute TTL for testing
    });
    
    console.log(`✅ Content stored with ID: ${contentId}\n`);
    
    // Test retrieving content
    console.log('📖 Retrieving content...');
    const retrievedContent = await contentStorage.getContent(contentId);
    
    if (retrievedContent) {
      console.log('✅ Content retrieved successfully:');
      console.log(JSON.stringify(retrievedContent, null, 2));
    } else {
      console.log('❌ Failed to retrieve content');
    }
    
    // Test user content list
    console.log('\n📋 Getting user content list...');
    const userContentIds = await contentStorage.getUserContent('test-user-123', 5);
    console.log(`✅ User has ${userContentIds.length} content items`);
    
    // Clean up
    console.log('\n🧹 Cleaning up test content...');
    const deleted = await contentStorage.deleteContent(contentId, 'test-user-123');
    console.log(deleted ? '✅ Content deleted' : '❌ Failed to delete content');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    // Disconnect
    redis.disconnect();
    console.log('\n👋 Test complete');
  }
}

// Run the test
testContentStorage();
