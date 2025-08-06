# Socket.io Battle Arena Implementation

## Overview
This Socket.io implementation replaces the Supabase real-time channels for the Battle Arena multiplayer game to provide better performance and prevent issues with tab switching.

## Key Benefits
1. **No Tab Throttling**: Socket.io maintains active connections even when tabs are in the background
2. **Lower Latency**: Direct WebSocket connections without going through Supabase
3. **Server Authority**: All game logic is validated server-side to prevent cheating
4. **Better Reconnection**: Automatic reconnection with state recovery

## Architecture

### Server Components
- **auth.ts**: JWT authentication middleware for Socket connections
- **battleArena.ts**: Main game logic handler
- **gameRoom.ts**: Room state management with Redis persistence
- **matchmaking.ts**: Player queue and matching system

### Client Components
- **socket.ts**: Socket.io client service
- **battle-arena-v2**: New battle arena page using Socket.io

## Setup Instructions

1. Start Redis:
```bash
docker run -p 6379:6379 redis:alpine
```

2. Start the API server:
```bash
cd apps/api
pnpm dev
```

3. Start the web app:
```bash
cd apps/web
pnpm dev
```

4. Navigate to `/social/battle-arena-v2` to test the Socket.io version

## Environment Variables
Add to your `.env.local`:
```
SUPABASE_JWT_SECRET=your_supabase_jwt_secret_here
NEXT_PUBLIC_API_URL=http://localhost:3003
```

## Testing
1. Open two browser windows
2. Log in with different accounts
3. Start matchmaking in both windows
4. Test tab switching - the game should continue without refreshing

## Migration from Supabase Realtime
The original `/social/battle-arena` page uses Supabase channels. The new `/social/battle-arena-v2` uses Socket.io. Once tested, you can replace the original with the v2 version.
