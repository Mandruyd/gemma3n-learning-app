# Content Storage System

## Overview

The content storage system uses Redis to securely store AI-generated content before it can be converted to speech. This prevents users from sending arbitrary text to the TTS API.

## How It Works

1. **AI generates content** → Store in Redis → Return content ID
2. **Frontend requests TTS** → Send content ID (not text)
3. **Backend validates** → Retrieve content from Redis → Generate speech

## API Endpoints

### Store Content (Internal Use)
```
POST /content/store
{
  "type": "story" | "conversation" | "detective" | "cooking" | "general",
  "text": "Content to store",
  "language": "it" | "es" | "fr" | etc,
  "userId": "optional-user-id",
  "metadata": { /* optional metadata */ },
  "ttl": 3600 // TTL in seconds (default: 1 hour)
}

Response:
{
  "contentId": "unique-content-id",
  "success": true
}
```

### Get Content
```
GET /content/:contentId
Headers: x-user-id (optional)

Response:
{
  "content": {
    "id": "content-id",
    "type": "story",
    "text": "The content text",
    "language": "it",
    "metadata": {},
    "createdAt": 1234567890,
    "expiresAt": 1234571490
  }
}
```

## Testing

1. **Start Redis**:
   ```bash
   docker-compose -f supabase-docker/docker-compose.yml up redis -d
   ```

2. **Start API server**:
   ```bash
   cd apps/api
   npm run dev
   ```

3. **Run test script**:
   ```bash
   cd apps/api
   npm run build  # Build first
   node test-content-storage.js
   ```

## Troubleshooting

### Content not being stored?

1. **Check Redis is running**:
   ```bash
   docker ps | grep redis
   ```

2. **Check API server logs** for Redis connection errors

3. **Verify CORS settings** if calling from frontend

4. **Check API URL** in frontend:
   - Default: `http://localhost:3003`
   - Set via `NEXT_PUBLIC_API_URL` env variable

### Content IDs not returned?

1. Check the API response includes `contentId` field
2. Verify the AI exercise endpoints are updated to use content storage
3. Check for errors in browser console

## Security Benefits

✅ **No arbitrary text** - Only AI-generated content can be converted to speech
✅ **User isolation** - Content is tied to user IDs
✅ **Automatic cleanup** - Content expires after TTL
✅ **Access control** - Users can only access their own content
