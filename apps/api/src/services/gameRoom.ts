import { Redis } from 'ioredis';
import { BattleRoom, Player, Round, PlayerAnswer } from '../types/battle.js';
import crypto from 'crypto';

export class GameRoomManager {
  private rooms: Map<string, BattleRoom> = new Map();
  
  constructor(private redis: Redis) {}

  async createRoom(players: Player[], language: string): Promise<BattleRoom> {
    const roomId = `battle-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    
    const room: BattleRoom = {
      id: roomId,
      players,
      status: 'waiting',
      targetLanguage: language,
      currentRoundIndex: 0,
      rounds: [],
      createdAt: new Date(),
      timePerRound: 15
    };

    this.rooms.set(roomId, room);
    
    // Store room in Redis for persistence/scaling
    await this.redis.setex(
      `room:${roomId}`,
      3600, // 1 hour TTL
      JSON.stringify(room)
    );

    return room;
  }

  async getRoom(roomId: string): Promise<BattleRoom | null> {
    // Check memory first
    let room = this.rooms.get(roomId);
    
    if (!room) {
      // Try Redis
      const roomData = await this.redis.get(`room:${roomId}`);
      if (roomData) {
        room = JSON.parse(roomData);
        // Restore Map for playerAnswers
        if (room) {
          room.rounds.forEach(round => {
            if (round.playerAnswers && !(round.playerAnswers instanceof Map)) {
              round.playerAnswers = new Map(Object.entries(round.playerAnswers));
            }
          });
          this.rooms.set(roomId, room);
        }
      }
    }

    return room || null;
  }

  async updateRoom(roomId: string, updates: Partial<BattleRoom>): Promise<BattleRoom | null> {
    const room = await this.getRoom(roomId);
    if (!room) return null;

    const updatedRoom = { ...room, ...updates };
    this.rooms.set(roomId, updatedRoom);
    
    // Update Redis
    await this.redis.setex(
      `room:${roomId}`,
      3600,
      JSON.stringify(updatedRoom)
    );

    return updatedRoom;
  }

  async addRound(roomId: string, round: Round): Promise<boolean> {
    const room = await this.getRoom(roomId);
    if (!room) return false;

    room.rounds.push(round);
    await this.updateRoom(roomId, { rounds: room.rounds });
    
    return true;
  }

  async submitAnswer(roomId: string, answer: PlayerAnswer): Promise<boolean> {
    const room = await this.getRoom(roomId);
    if (!room || room.status !== 'active') return false;

    const currentRound = room.rounds[room.currentRoundIndex];
    if (!currentRound) return false;

    currentRound.playerAnswers.set(answer.playerId, answer);
    
    // Update player score
    const player = room.players.find(p => p.id === answer.playerId);
    if (player && answer.isCorrect) {
      player.score += answer.points;
    }

    await this.updateRoom(roomId, { players: room.players, rounds: room.rounds });
    
    return true;
  }

  async startRoom(roomId: string): Promise<boolean> {
    return !!(await this.updateRoom(roomId, { status: 'starting' }));
  }

  async activateRoom(roomId: string): Promise<boolean> {
    return !!(await this.updateRoom(roomId, { status: 'active' }));
  }

  async completeRoom(roomId: string): Promise<boolean> {
    return !!(await this.updateRoom(roomId, { status: 'completed' }));
  }

  async removeRoom(roomId: string): Promise<void> {
    this.rooms.delete(roomId);
    await this.redis.del(`room:${roomId}`);
  }

  async updatePlayerConnection(roomId: string, playerId: string, status: 'connected' | 'disconnected'): Promise<boolean> {
    const room = await this.getRoom(roomId);
    if (!room) return false;

    const player = room.players.find(p => p.id === playerId);
    if (player) {
      player.connectionStatus = status;
      await this.updateRoom(roomId, { players: room.players });
      return true;
    }

    return false;
  }

  async getAllAnswers(roomId: string, roundIndex: number): Promise<Map<string, PlayerAnswer> | null> {
    const room = await this.getRoom(roomId);
    if (!room || !room.rounds[roundIndex]) return null;

    return room.rounds[roundIndex].playerAnswers;
  }

  calculateScores(room: BattleRoom): { [playerId: string]: number } {
    const scores: { [playerId: string]: number } = {};
    
    room.players.forEach(player => {
      scores[player.id] = player.score;
    });

    return scores;
  }

  getWinner(room: BattleRoom): Player | null {
    if (room.players.length === 0) return null;
    
    return room.players.reduce((winner, player) => 
      player.score > winner.score ? player : winner
    );
  }
}
