import express from 'express';
import cors from 'cors';
import Redis from 'ioredis';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { authenticateSocket } from './socket/middleware/auth.js';
import { BattleArenaHandler } from './socket/battleArena.js';
import { GameRoomManager } from './services/gameRoom.js';
import { MatchmakingService } from './services/matchmaking.js';
import { createContentRouter } from './routes/content.js';
import { initSentry, captureAsyncErrors, Sentry } from './utils/sentry.js';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the web app's .env.local
dotenv.config({ path: path.join(__dirname, '../../web/.env.local') });

// Initialize Sentry
initSentry();
captureAsyncErrors();

const app = express();
const PORT = process.env.API_PORT || 3003;
const httpServer = createServer(app);

// Initialize Redis
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// Initialize Socket.io
const io = new Server(httpServer, {
  cors: {
    origin: process.env.WEB_URL || 'http://localhost:3005',
    credentials: true
  }
});

// Initialize services
const gameRoomManager = new GameRoomManager(redis);
const matchmakingService = new MatchmakingService(redis);
const battleArenaHandler = new BattleArenaHandler(io, gameRoomManager, matchmakingService);

// Socket.io middleware
io.use(authenticateSocket);

// Socket.io namespace for battle arena
const battleNamespace = io.of('/battle-arena');
battleNamespace.use(authenticateSocket);
battleNamespace.on('connection', (socket) => {
  battleArenaHandler.handleConnection(socket as any);
});

// Middleware
app.use(cors({
  origin: process.env.WEB_URL || 'http://localhost:3005',
  credentials: true
}));
app.use(express.json({ limit: '10mb' })); // Increased limit for audio caching

// Health check endpoint
app.get('/health', async (_req, res) => {
  try {
    await redis.ping();
    res.json({ status: 'healthy', redis: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'unhealthy', redis: 'disconnected' });
  }
});

// Content storage routes
app.use('/content', createContentRouter(redis));

// Sentry error handler must be registered before starting the server
Sentry.setupExpressErrorHandler(app);

// Start server
httpServer.listen(PORT, () => {
  console.log(`🚀 API server running at http://localhost:${PORT}`);
  console.log(`🔌 Socket.io server ready`);
  console.log(`📡 Redis connected to ${process.env.REDIS_URL || 'redis://localhost:6379'}`);
  console.log(`🌐 CORS configured for: ${process.env.WEB_URL || 'http://localhost:3005'}`);
  console.log(`🐛 Sentry initialized for error tracking`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  redis.disconnect();
  process.exit(0);
});
