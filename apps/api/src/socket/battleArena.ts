import { Server, Socket } from 'socket.io';
import { AuthenticatedSocket } from './middleware/auth.js';
import { GameRoomManager } from '../services/gameRoom.js';
import { MatchmakingService } from '../services/matchmaking.js';
import { MatchmakingEntry, Round, PlayerAnswer } from '../types/battle.js';
import crypto from 'crypto';

export class BattleArenaHandler {
  constructor(
    private io: Server,
    private roomManager: GameRoomManager,
    private matchmaking: MatchmakingService
  ) {}

  handleConnection(socket: AuthenticatedSocket) {
    console.log(`Battle Arena: User ${socket.userId} connected`);

    // Handle matchmaking
    socket.on('find-match', async (data: { language: string }) => {
      try {
        const { language } = data;
        
        // Check if already in queue
        if (await this.matchmaking.isUserInQueue(socket.userId)) {
          socket.emit('error', { message: 'Already in matchmaking queue' });
          return;
        }

        // Add to matchmaking queue
        const entry: MatchmakingEntry = {
          userId: socket.userId,
          username: socket.username,
          language,
          rating: 1000, // Default rating
          socketId: socket.id,
          joinedAt: new Date()
        };
        
        await this.matchmaking.addToQueue(entry);
        socket.emit('matchmaking-started');

        // Try to find a match
        const match = await this.matchmaking.findMatch(socket.userId, language);
        
        if (match) {
          // Create game room
          const player1 = this.matchmaking.createPlayerFromEntry(entry);
          const player2 = this.matchmaking.createPlayerFromEntry(match);
          
          const room = await this.roomManager.createRoom([player1, player2], language);
          
          // Join both players to room
          socket.join(room.id);
          const matchSocket = this.io.sockets.sockets.get(match.socketId);
          if (matchSocket) {
            matchSocket.join(room.id);
          }
          
          // Notify players
          this.io.to(room.id).emit('match-found', { roomId: room.id, room });
          
          // Start game after 3 seconds
          setTimeout(async () => {
            await this.roomManager.startRoom(room.id);
            this.io.to(room.id).emit('game-starting');
            
            // Start first round after another 2 seconds
            setTimeout(() => {
              this.startNewRound(room.id);
            }, 2000);
          }, 3000);
        } else {
          // Set timeout for practice mode
          setTimeout(async () => {
            // Check if still in queue
            if (await this.matchmaking.isUserInQueue(socket.userId)) {
              await this.matchmaking.removeFromQueue(socket.userId);
              
              // Create single player room
              const player = this.matchmaking.createPlayerFromEntry(entry);
              const room = await this.roomManager.createRoom([player], language);
              
              socket.join(room.id);
              socket.emit('practice-mode', { roomId: room.id, room });
              
              // Start practice game
              setTimeout(() => {
                this.startNewRound(room.id);
              }, 3000);
            }
          }, 15000); // 15 seconds timeout
        }
      } catch (error) {
        console.error('Matchmaking error:', error);
        socket.emit('error', { message: 'Matchmaking failed' });
      }
    });

    // Cancel matchmaking
    socket.on('cancel-matchmaking', async () => {
      await this.matchmaking.removeFromQueue(socket.userId);
      socket.emit('matchmaking-cancelled');
    });

    // Submit answer
    socket.on('submit-answer', async (data: { roomId: string; answer: string }) => {
      try {
        const { roomId, answer } = data;
        const room = await this.roomManager.getRoom(roomId);
        
        if (!room || room.status !== 'active') {
          socket.emit('error', { message: 'Invalid room or game not active' });
          return;
        }

        const currentRound = room.rounds[room.currentRoundIndex];
        if (!currentRound) {
          socket.emit('error', { message: 'No active round' });
          return;
        }

        // Calculate score
        const isCorrect = answer.toLowerCase() === currentRound.correctAnswer.toLowerCase();
        const timeElapsed = Date.now() - (currentRound.startedAt?.getTime() || 0);
        const points = isCorrect ? Math.max(100 - Math.floor(timeElapsed / 150), 10) : 0;

        const playerAnswer: PlayerAnswer = {
          playerId: socket.userId,
          answer,
          isCorrect,
          timeMs: timeElapsed,
          points
        };

        // Submit answer
        await this.roomManager.submitAnswer(roomId, playerAnswer);
        
        // Notify all players in room
        this.io.to(roomId).emit('answer-submitted', {
          playerId: socket.userId,
          answer: playerAnswer
        });

        // Check if all players answered
        const allAnswers = await this.roomManager.getAllAnswers(roomId, room.currentRoundIndex);
        if (allAnswers && allAnswers.size >= room.players.length) {
          // Show results
          this.io.to(roomId).emit('round-results', {
            answers: Array.from(allAnswers.entries()),
            correctAnswer: currentRound.correctAnswer
          });

          // Start next round or end game
          setTimeout(() => {
            if (room.currentRoundIndex >= 4) { // 5 rounds total
              this.endGame(roomId);
            } else {
              this.startNewRound(roomId);
            }
          }, 3000);
        }
      } catch (error) {
        console.error('Submit answer error:', error);
        socket.emit('error', { message: 'Failed to submit answer' });
      }
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      console.log(`Battle Arena: User ${socket.userId} disconnected`);
      
      // Remove from matchmaking if in queue
      await this.matchmaking.removeFromQueue(socket.userId);
      
      // Update room connection status
      const rooms = await this.getRoomsForPlayer(socket.userId);
      for (const roomId of rooms) {
        await this.roomManager.updatePlayerConnection(roomId, socket.userId, 'disconnected');
        socket.to(roomId).emit('player-disconnected', { playerId: socket.userId });
      }
    });
  }

  private async startNewRound(roomId: string) {
    const room = await this.roomManager.getRoom(roomId);
    if (!room) return;

    // Update round index
    await this.roomManager.updateRoom(roomId, {
      currentRoundIndex: room.currentRoundIndex + 1,
      status: 'active'
    });

    // Generate question (this is a placeholder - you'll integrate with your AI service)
    const round: Round = {
      id: crypto.randomUUID(),
      question: 'Translate: Hello',
      questionType: 'translate',
      correctAnswer: room.targetLanguage === 'it' ? 'Ciao' : 'Hola',
      playerAnswers: new Map(),
      timeLimit: 15000,
      startedAt: new Date()
    };

    await this.roomManager.addRound(roomId, round);
    
    this.io.to(roomId).emit('round-start', {
      round: {
        ...round,
        playerAnswers: Array.from(round.playerAnswers.entries())
      }
    });

    // Auto-end round after time limit
    setTimeout(async () => {
      const currentRoom = await this.roomManager.getRoom(roomId);
      if (currentRoom && currentRoom.currentRoundIndex === room.currentRoundIndex + 1) {
        this.io.to(roomId).emit('round-timeout');
        
        // Show results
        const allAnswers = await this.roomManager.getAllAnswers(roomId, room.currentRoundIndex + 1);
        this.io.to(roomId).emit('round-results', {
          answers: Array.from(allAnswers?.entries() || []),
          correctAnswer: round.correctAnswer
        });

        // Next round or end
        setTimeout(() => {
          if (room.currentRoundIndex >= 3) { // 5 rounds total (0-4)
            this.endGame(roomId);
          } else {
            this.startNewRound(roomId);
          }
        }, 3000);
      }
    }, round.timeLimit);
  }

  private async endGame(roomId: string) {
    const room = await this.roomManager.getRoom(roomId);
    if (!room) return;

    await this.roomManager.completeRoom(roomId);
    
    const scores = this.roomManager.calculateScores(room);
    const winner = this.roomManager.getWinner(room);

    this.io.to(roomId).emit('game-end', {
      scores,
      winner,
      room
    });

    // Clean up room after 30 seconds
    setTimeout(() => {
      this.roomManager.removeRoom(roomId);
    }, 30000);
  }

  private async getRoomsForPlayer(playerId: string): Promise<string[]> {
    // This is a simplified version - in production, you'd query Redis
    const rooms: string[] = [];
    for (const [roomId] of this.io.sockets.adapter.rooms) {
      if (roomId.startsWith('battle-')) {
        const room = await this.roomManager.getRoom(roomId);
        if (room && room.players.some(p => p.id === playerId)) {
          rooms.push(roomId);
        }
      }
    }
    return rooms;
  }
}
