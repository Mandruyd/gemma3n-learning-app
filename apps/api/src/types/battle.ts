export interface Player {
  id: string;
  username: string;
  avatarUrl?: string;
  rating: number;
  score: number;
  connectionStatus: 'connected' | 'disconnected';
  socketId: string;
}

export interface BattleRoom {
  id: string;
  players: Player[];
  status: 'waiting' | 'starting' | 'active' | 'completed';
  targetLanguage: string;
  currentRoundIndex: number;
  rounds: Round[];
  createdAt: Date;
  timePerRound: number;
}

export interface Round {
  id: string;
  question: string;
  questionType: 'translate' | 'choose' | 'conjugate';
  options?: string[];
  correctAnswer: string;
  playerAnswers: Map<string, PlayerAnswer>;
  timeLimit: number;
  startedAt?: Date;
}

export interface PlayerAnswer {
  playerId: string;
  answer: string;
  isCorrect: boolean;
  timeMs: number;
  points: number;
}

export interface MatchmakingEntry {
  userId: string;
  username: string;
  language: string;
  rating: number;
  socketId: string;
  joinedAt: Date;
}

export interface GameEvent {
  type: 'round-start' | 'answer-submitted' | 'round-end' | 'game-end';
  payload: any;
}

export interface AuthPayload {
  userId: string;
  username: string;
  email?: string;
}
