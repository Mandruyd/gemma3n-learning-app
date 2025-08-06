import { LanguageCode } from '@/lib/languages';

// Base multiplayer exercise type
export interface MultiplayerExerciseBase {
  id: string;
  roomId: string;
  type: 'battle' | 'collaborative' | 'team' | 'competitive';
  targetLanguage: LanguageCode;
  players: Player[];
  status: 'waiting' | 'starting' | 'active' | 'completed';
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

// Player information
export interface Player {
  id: string;
  username: string;
  avatarUrl?: string;
  rating?: number;
  isReady: boolean;
  isHost: boolean;
  team?: string;
  score?: number;
  connectionStatus: 'connected' | 'disconnected';
}

// Battle Arena types
export interface BattleArenaExercise extends MultiplayerExerciseBase {
  type: 'battle';
  mode: 'vocabulary' | 'translation' | 'conjugation';
  rounds: BattleRound[];
  currentRoundIndex: number;
  timePerRound: number;
  winCondition: 'best-of' | 'points' | 'time';
}

export interface BattleRound {
  id: string;
  question: string;
  questionType: 'translate' | 'choose' | 'conjugate';
  options?: string[];
  correctAnswer: string;
  playerAnswers: Map<string, PlayerAnswer>;
  winnerId?: string;
  timeLimit: number;
}

export interface PlayerAnswer {
  playerId: string;
  answer: string;
  isCorrect: boolean;
  timeMs: number;
  points: number;
}

// Story Building types
export interface StoryBuildingExercise extends MultiplayerExerciseBase {
  type: 'collaborative';
  theme: string;
  requiredVocabulary: string[];
  usedVocabulary: string[];
  sentences: StorySentence[];
  currentTurn: string;
  turnOrder: string[];
  maxSentences: number;
  turnTimeLimit: number;
}

export interface StorySentence {
  id: string;
  authorId: string;
  text: string;
  translation?: string;
  vocabularyUsed: string[];
  createdAt: Date;
  aiScore?: number;
  aiFeedback?: string;
}

// Translation Relay types
export interface TranslationRelayExercise extends MultiplayerExerciseBase {
  type: 'team';
  teams: Team[];
  currentPhrases: Map<string, RelayPhrase>;
  completedRelays: RelayResult[];
  timeLimit: number;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  playerIds: string[];
  currentPlayerIndex: number;
  score: number;
}

export interface RelayPhrase {
  teamId: string;
  originalText: string;
  targetLanguage: LanguageCode;
  translations: string[];
  currentStage: number;
  isComplete: boolean;
}

export interface RelayResult {
  teamId: string;
  phraseId: string;
  timeMs: number;
  accuracy: number;
  points: number;
}

// Escape Room types
export interface EscapeRoomExercise extends MultiplayerExerciseBase {
  type: 'collaborative';
  theme: string;
  difficulty: 'easy' | 'medium' | 'hard';
  puzzles: Puzzle[];
  solvedPuzzleIds: string[];
  sharedClues: SharedClue[];
  timeLimit: number;
  hintsUsed: number;
}

export interface Puzzle {
  id: string;
  type: 'riddle' | 'cipher' | 'word-search' | 'grammar' | 'cultural';
  title: string;
  description: string;
  clues: PuzzleClue[];
  solution: string;
  points: number;
  requiredPuzzleIds?: string[];
}

export interface PuzzleClue {
  id: string;
  playerId?: string;
  text: string;
  isFound: boolean;
}

export interface SharedClue {
  clueId: string;
  foundBy: string;
  sharedAt: Date;
}

// Word Association types
export interface WordAssociationExercise extends MultiplayerExerciseBase {
  type: 'collaborative';
  startWord: string;
  currentWord: string;
  wordChain: WordLink[];
  category?: string;
  bannedWords: string[];
  timePerTurn: number;
  minChainLength: number;
}

export interface WordLink {
  word: string;
  playerId: string;
  explanation?: string;
  createdAt: Date;
  votes: Map<string, boolean>;
  isValid: boolean;
}

// Grammar Police types
export interface GrammarPoliceExercise extends MultiplayerExerciseBase {
  type: 'battle';
  rounds: GrammarRound[];
  currentRoundIndex: number;
  roleRotation: Map<string, 'writer' | 'police'>;
}

export interface GrammarRound {
  id: string;
  writerId: string;
  originalSentence: string;
  sentenceWithErrors: string;
  intentionalErrors: GrammarError[];
  foundErrors: Map<string, FoundError[]>;
  timeLimit: number;
}

export interface GrammarError {
  type: 'spelling' | 'conjugation' | 'agreement' | 'word-order' | 'punctuation';
  position: number;
  length: number;
  correction: string;
}

export interface FoundError {
  playerId: string;
  errorPosition: number;
  correction: string;
  isCorrect: boolean;
  foundAt: Date;
}

// Quiz Show types
export interface QuizShowExercise extends MultiplayerExerciseBase {
  type: 'battle';
  categories: string[];
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  buzzerOrder: string[];
  scores: Map<string, number>;
}

// Cultural Quiz types  
export interface CulturalQuizExercise extends MultiplayerExerciseBase {
  type: 'competitive';
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  roundScores: Map<string, number[]>;
  culturalFacts: string[];
  timePerQuestion: number;
}

export interface QuizQuestion {
  id: string;
  category: string;
  question: string;
  options: AnswerOption[];
  correctAnswer?: string;
  points: number;
  timeLimit?: number;
  imageUrl?: string;
  audioUrl?: string;
  culturalNote?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface AnswerOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

// Pronunciation Battle types
export interface PronunciationBattleExercise extends MultiplayerExerciseBase {
  type: 'battle';
  rounds: PronunciationRound[];
  currentRoundIndex: number;
  judgeMode: 'ai' | 'peer' | 'hybrid';
}

export interface PronunciationRound {
  id: string;
  targetPhrase: string;
  phoneticGuide?: string;
  recordings: Map<string, AudioRecording>;
  scores: Map<string, PronunciationScore>;
}

export interface AudioRecording {
  playerId: string;
  audioUrl: string;
  duration: number;
  recordedAt: Date;
}

export interface PronunciationScore {
  playerId: string;
  aiScore?: number;
  peerScores: Map<string, number>;
  finalScore: number;
  feedback?: string;
}

// Dialogue Performance types
export interface DialoguePerformanceExercise extends MultiplayerExerciseBase {
  type: 'collaborative';
  scenario: DialogueScenario;
  performances: Performance[];
  currentPerformanceId?: string;
  votingPhase: boolean;
}

export interface DialogueScenario {
  id: string;
  title: string;
  context: string;
  roles: Role[];
  suggestedPhrases: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface Role {
  id: string;
  name: string;
  description: string;
  assignedPlayerId?: string;
}

export interface Performance {
  id: string;
  playerIds: string[];
  messages: DialogueMessage[];
  ratings: Map<string, number>;
  aiEvaluation?: {
    grammar: number;
    vocabulary: number;
    fluency: number;
    roleplay: number;
    overall: number;
    feedback: string;
  };
}

export interface DialogueMessage {
  playerId: string;
  roleId: string;
  text: string;
  timestamp: Date;
}

// Real-time Role Play types
export interface RolePlayExercise extends MultiplayerExerciseBase {
  type: 'collaborative';
  scenario: RolePlayScenario;
  currentScene: number;
  messages: RolePlayMessage[];
  performanceMetrics: Map<string, PerformanceMetric>;
  timePerScene: number;
}

export interface RolePlayScenario {
  id: string;
  title: string;
  location: string;
  scenes: Scene[];
  vocabulary: string[];
  culturalNotes: string[];
}

export interface Scene {
  id: string;
  description: string;
  objectives: string[];
  suggestedPhrases: string[];
}

export interface RolePlayMessage {
  playerId: string;
  roleId: string;
  text: string;
  timestamp: Date;
  sceneId: string;
}

export interface PerformanceMetric {
  playerId: string;
  accuracyScore: number;
  fluencyScore: number;
  vocabularyUsed: string[];
  objectivesCompleted: string[];
}

// Pictionary Language types
export interface PictionaryExercise extends MultiplayerExerciseBase {
  type: 'competitive';
  currentDrawer: string;
  currentWord: string;
  wordList: PictionaryWord[];
  drawingData: DrawingData;
  guesses: Guess[];
  roundTime: number;
  scores: Map<string, number>;
}

export interface PictionaryWord {
  word: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  hints?: string[];
}

export interface DrawingData {
  strokes: Stroke[];
  currentStroke?: Stroke;
}

export interface Stroke {
  points: Point[];
  color: string;
  width: number;
  timestamp: Date;
}

export interface Point {
  x: number;
  y: number;
}

export interface Guess {
  playerId: string;
  text: string;
  timestamp: Date;
  isCorrect: boolean;
}

// Speed Debate types
export interface SpeedDebateExercise extends MultiplayerExerciseBase {
  type: 'competitive';
  topic: DebateTopic;
  currentDebate: Debate;
  debateHistory: Debate[];
  timePerArgument: number;
  judgeId?: string;
}

export interface DebateTopic {
  id: string;
  question: string;
  category: string;
  vocabulary: string[];
  proPoints: string[];
  conPoints: string[];
}

export interface Debate {
  id: string;
  proPlayerId: string;
  conPlayerId: string;
  arguments: Argument[];
  votes: Map<string, 'pro' | 'con'>;
  winnerId?: string;
  startTime: Date;
  endTime?: Date;
}

export interface Argument {
  playerId: string;
  position: 'pro' | 'con';
  text: string;
  timestamp: Date;
  wordCount: number;
  vocabularyUsed: string[];
}

// Live News Translation types
export interface NewsTranslationExercise extends MultiplayerExerciseBase {
  type: 'competitive';
  newsArticle: NewsArticle;
  translations: Map<string, Translation>;
  votingPhase: boolean;
  timeLimit: number;
}

export interface NewsArticle {
  id: string;
  headline: string;
  content: string;
  source: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  wordCount: number;
}

export interface Translation {
  playerId: string;
  translatedHeadline: string;
  translatedContent: string;
  submittedAt: Date;
  votes: number;
  accuracy?: number;
  feedback?: string;
}

// Conversation Improvisation types
export interface ConversationImprovExercise extends MultiplayerExerciseBase {
  type: 'collaborative';
  prompt: ConversationPrompt;
  messages: ImprovMessage[];
  plotTwists: PlotTwist[];
  requiredWords: string[];
  usedWords: Set<string>;
  timeLimit: number;
}

export interface ConversationPrompt {
  id: string;
  situation: string;
  setting: string;
  characters: Character[];
  objectives: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface Character {
  id: string;
  name: string;
  personality: string;
  background: string;
  assignedPlayerId?: string;
}

export interface ImprovMessage {
  playerId: string;
  characterId: string;
  text: string;
  timestamp: Date;
  usedRequiredWords: string[];
}

export interface PlotTwist {
  id: string;
  description: string;
  newRequiredWords: string[];
  introducedAt: Date;
  introducedBy?: string;
}

// Language Trivia Relay types
export interface TriviaRelayExercise extends MultiplayerExerciseBase {
  type: 'team';
  teams: Team[];
  categories: string[];
  questions: TriviaQuestion[];
  currentQuestionIndex: number;
  currentTeamIndex: number;
  powerUps: Map<string, PowerUp[]>;
  relayMode: 'sequential' | 'simultaneous';
}

export interface TriviaQuestion {
  id: string;
  category: string;
  type: 'vocabulary' | 'grammar' | 'culture' | 'pronunciation' | 'translation';
  question: string;
  options?: string[];
  correctAnswer: string;
  points: number;
  timeLimit: number;
  hint?: string;
  explanation?: string;
}

export interface PowerUp {
  id: string;
  type: 'skip' | 'hint' | 'time-freeze' | 'double-points';
  usedBy?: string;
  usedAt?: Date;
}

// Speed Tournament types
export interface SpeedTournamentExercise extends MultiplayerExerciseBase {
  type: 'battle';
  bracket: TournamentBracket;
  currentMatches: Match[];
  completedMatches: Match[];
  championId?: string;
}

export interface TournamentBracket {
  rounds: BracketRound[];
  totalRounds: number;
}

export interface BracketRound {
  roundNumber: number;
  matches: string[]; // match IDs
}

export interface Match {
  id: string;
  player1Id: string;
  player2Id: string;
  winnerId?: string;
  questions: TranslationQuestion[];
  startTime?: Date;
  endTime?: Date;
}

export interface TranslationQuestion {
  text: string;
  correctTranslation: string;
  player1Answer?: string;
  player2Answer?: string;
  player1TimeMs?: number;
  player2TimeMs?: number;
}

// Matchmaking types
export interface MatchmakingRequest {
  playerId: string;
  gameMode: string;
  skillRating: number;
  preferredTeamSize?: number;
  languageCode: LanguageCode;
}

export interface MatchmakingResult {
  roomId: string;
  players: Player[];
  gameMode: string;
  estimatedStartTime: Date;
}

// Game events for real-time updates
export type GameEvent = 
  | PlayerJoinedEvent
  | PlayerLeftEvent
  | GameStartedEvent
  | RoundStartedEvent
  | AnswerSubmittedEvent
  | RoundEndedEvent
  | GameEndedEvent
  | ChatMessageEvent;

export interface PlayerJoinedEvent {
  type: 'player-joined';
  player: Player;
  timestamp: Date;
}

export interface PlayerLeftEvent {
  type: 'player-left';
  playerId: string;
  timestamp: Date;
}

export interface GameStartedEvent {
  type: 'game-started';
  timestamp: Date;
}

export interface RoundStartedEvent {
  type: 'round-started';
  roundIndex: number;
  question?: any;
  timestamp: Date;
}

export interface AnswerSubmittedEvent {
  type: 'answer-submitted';
  playerId: string;
  timestamp: Date;
}

export interface RoundEndedEvent {
  type: 'round-ended';
  roundIndex: number;
  results: any;
  timestamp: Date;
}

export interface GameEndedEvent {
  type: 'game-ended';
  winner?: Player;
  finalScores: Map<string, number>;
  xpRewards: Map<string, number>;
  timestamp: Date;
}

export interface ChatMessageEvent {
  type: 'chat-message';
  playerId: string;
  message: string;
  timestamp: Date;
}
