'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Play, Pause, RotateCcw, Trophy, Sparkles, Cloud, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getLanguageByCode, LanguageCode } from '@/lib/languages';
import { useUserProgressStore } from '@/store/user-progress';

// Game vocabulary by language
const gameVocabulary: Partial<Record<LanguageCode, Array<{ word: string; translation: string }>>> = {
  it: [
    { word: 'CIAO', translation: 'Hello' },
    { word: 'CASA', translation: 'House' },
    { word: 'ACQUA', translation: 'Water' },
    { word: 'PANE', translation: 'Bread' },
    { word: 'AMORE', translation: 'Love' },
    { word: 'SOLE', translation: 'Sun' },
    { word: 'LUNA', translation: 'Moon' },
    { word: 'GATTO', translation: 'Cat' },
    { word: 'CANE', translation: 'Dog' },
    { word: 'LIBRO', translation: 'Book' }
  ],
  es: [
    { word: 'HOLA', translation: 'Hello' },
    { word: 'CASA', translation: 'House' },
    { word: 'AGUA', translation: 'Water' },
    { word: 'PAN', translation: 'Bread' },
    { word: 'AMOR', translation: 'Love' },
    { word: 'SOL', translation: 'Sun' },
    { word: 'LUNA', translation: 'Moon' },
    { word: 'GATO', translation: 'Cat' },
    { word: 'PERRO', translation: 'Dog' },
    { word: 'LIBRO', translation: 'Book' }
  ],
  fr: [
    { word: 'SALUT', translation: 'Hello' },
    { word: 'MAISON', translation: 'House' },
    { word: 'EAU', translation: 'Water' },
    { word: 'PAIN', translation: 'Bread' },
    { word: 'AMOUR', translation: 'Love' }
  ],
  de: [
    { word: 'HALLO', translation: 'Hello' },
    { word: 'HAUS', translation: 'House' },
    { word: 'WASSER', translation: 'Water' },
    { word: 'BROT', translation: 'Bread' },
    { word: 'LIEBE', translation: 'Love' }
  ],
  pt: [
    { word: 'OLÁ', translation: 'Hello' },
    { word: 'CASA', translation: 'House' },
    { word: 'ÁGUA', translation: 'Water' },
    { word: 'PÃO', translation: 'Bread' },
    { word: 'AMOR', translation: 'Love' }
  ],
  ja: [
    { word: 'こんにちは', translation: 'Hello' },
    { word: 'いえ', translation: 'House' },
    { word: 'みず', translation: 'Water' },
    { word: 'パン', translation: 'Bread' },
    { word: 'あい', translation: 'Love' }
  ],
  zh: [
    { word: '你好', translation: 'Hello' },
    { word: '家', translation: 'House' },
    { word: '水', translation: 'Water' },
    { word: '面包', translation: 'Bread' },
    { word: '爱', translation: 'Love' }
  ],
  ko: [
    { word: '안녕', translation: 'Hello' },
    { word: '집', translation: 'House' },
    { word: '물', translation: 'Water' },
    { word: '빵', translation: 'Bread' },
    { word: '사랑', translation: 'Love' }
  ],
  ro: [
    { word: 'SALUT', translation: 'Hello' },
    { word: 'CASĂ', translation: 'House' },
    { word: 'APĂ', translation: 'Water' },
    { word: 'PÂINE', translation: 'Bread' },
    { word: 'IUBIRE', translation: 'Love' }
  ]
} as const;

// Game constants
const GRAVITY = 0.6;
const JUMP_STRENGTH = -12;
const GAME_SPEED = 5;
const GROUND_HEIGHT = 60;

interface Letter {
  x: number;
  y: number;
  char: string;
  collected: boolean;
}

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CloudSprite {
  x: number;
  y: number;
  scale: number; // size multiplier
  speed: number; // parallax speed
  opacity: number;
}

interface CompletedWord {
  word: string;
  translation: string;
  timestamp: number;
}

function CuteCloud({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 60" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g>
        <path d="M25 45c-8 0-15-6-15-14s7-14 15-14c2 0 4 .4 6 1.1C33 11 40 6 48 6c10 0 18 8 18 18 0 .5 0 1-.1 1.5 2.2-1 4.6-1.5 7.1-1.5 9.9 0 18 8.1 18 18s-8.1 18-18 18H25z" fill="currentColor" />
      </g>
    </svg>
  );
}

function CuteStar({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M20 2l4.2 9.5L34 13l-7 6.8L28.4 34 20 28.6 11.6 34 13 19.8 6 13l9.8-1.5L20 2z" fill="currentColor" />
    </svg>
  );
}

function CrateSVG({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D4A373" />
          <stop offset="100%" stopColor="#B08968" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="4" fill="url(#wood)" stroke="#8B5E34" strokeWidth="2" />
      <path d="M6 10h20M6 16h20M6 22h20" stroke="#8B5E34" strokeWidth="1.5" opacity="0.6" />
      <path d="M8 24L24 8M8 8l16 16" stroke="#6F4518" strokeWidth="2" opacity="0.7" />
      <rect x="2" y="2" width="28" height="28" rx="4" stroke="#6F4518" strokeWidth="1" opacity="0.5" />
    </svg>
  );
}

export function LetterRunnerGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [collectedLetters, setCollectedLetters] = useState<string[]>([]);
  const [currentWord, setCurrentWord] = useState('');
  const [completedWords, setCompletedWords] = useState<CompletedWord[]>([]);
  const [showWordCompletion, setShowWordCompletion] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  
  const selectedLanguage = useUserProgressStore((state) => state.selectedLanguage);
  // Ensure we always have a vocabulary list (fallback to 'it')
  const vocabulary = (gameVocabulary[selectedLanguage as LanguageCode] ??
    gameVocabulary.it) as Array<{ word: string; translation: string }>;
  
  // Game state refs for animation loop
  const gameStateRef = useRef({
    playerY: 0,
    playerVelocity: 0,
    isJumping: false,
    letters: [] as Letter[],
    obstacles: [] as Obstacle[],
    clouds: [] as CloudSprite[],
    frameCount: 0,
    currentWordIndex: 0
  });

  // Get colors from CSS variables
  // Explicitly type the callback and provide an empty dependency list
  const getThemeColors = useCallback((): {
    background: string;
    foreground: string;
    primary: string;
    accentTeal: string;
    muted: string;
    border: string;
    groundTop: string;
    groundBottom: string;
    letterBg: string;
    skyTop: string;
    skyBottom: string;
  } => {
    const root = document.documentElement;
    const isDark = root.classList.contains('dark');
    return {
      background: isDark ? '#0b1020' : '#f8fafc',
      foreground: isDark ? '#E2E8F0' : '#0f172a',
      primary: isDark ? '#A5B4FC' : '#1e293b',
      accentTeal: '#5eead4',
      muted: isDark ? '#334155' : '#e2e8f0',
      border: isDark ? '#1f2937' : '#e5e7eb',
      groundTop: isDark ? '#0f172a' : '#e2e8f0',
      groundBottom: isDark ? '#111827' : '#cbd5e1',
      letterBg: isDark ? '#22d3ee' : '#06b6d4',
      skyTop: isDark ? '#0b1224' : '#e6f3ff',
      skyBottom: isDark ? '#0a0f1f' : '#cfe8ff'
    };
  }, []); // no dependencies, stable across renders

  // Initialize game
  const initGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const groundY = canvas.height - GROUND_HEIGHT;
    gameStateRef.current = {
      playerY: groundY - 40,
      playerVelocity: 0,
      isJumping: false,
      letters: [],
      obstacles: [],
      clouds: [],
      frameCount: 0,
      currentWordIndex: 0
    };
    
    setScore(0);
    setCollectedLetters([]);
    setCurrentWord((vocabulary && vocabulary.length > 0 ? vocabulary[0].word : 'WORD'));
    setCompletedWords([]);
    setGameOver(false);
  }, [vocabulary]);

  // Handle jump
  const handleJump = useCallback((): void => {
    if (!gameStateRef.current.isJumping && !gameOver) {
      gameStateRef.current.playerVelocity = JUMP_STRENGTH;
      gameStateRef.current.isJumping = true;
    }
  }, [gameOver]);

  // Generate letters and obstacles
  const generateGameElements = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const gameState = gameStateRef.current;
    const groundY = canvas.height - GROUND_HEIGHT;
    
    // Occasionally spawn clouds in the background
    if (gameState.frameCount % 90 === 0 && gameState.clouds.length < 12) {
      // Parallax cloud with random scale, speed, and height
      const scale = 0.6 + Math.random() * 0.9; // 0.6 - 1.5
      const speed = GAME_SPEED * (0.2 + Math.random() * 0.4); // slower than ground
      const opacity = 0.2 + Math.random() * 0.4;
      gameState.clouds.push({
        x: canvas.width + Math.random() * 200,
        y: 20 + Math.random() * (groundY - 140),
        scale,
        speed,
        opacity
      });
    }

    // Generate letters for current word
    if (gameState.frameCount % 120 === 0 && gameState.letters.length < 10) {
      const currentWordObj = vocabulary[(gameState.currentWordIndex % (vocabulary?.length || 1))] ?? { word: 'WORD', translation: '' };
      const wordChars = currentWordObj.word.split('');
      const charIndex = collectedLetters.length % wordChars.length;
      
      gameState.letters.push({
        x: canvas.width,
        y: groundY - 100 - Math.random() * 100,
        char: wordChars[charIndex],
        collected: false
      });
    }
    
    // Generate obstacles
    if (gameState.frameCount % 180 === 0 && gameState.obstacles.length < 3) {
      gameState.obstacles.push({
        x: canvas.width,
        y: groundY - 30,
        width: 30,
        height: 30
      });
    }
    
    // Move and clean up elements
    gameState.letters = gameState.letters.filter(letter => {
      letter.x -= GAME_SPEED;
      return letter.x > -50 && !letter.collected;
    });
    
    gameState.obstacles = gameState.obstacles.filter(obstacle => {
      obstacle.x -= GAME_SPEED;
      return obstacle.x > -50;
    });

    // Move and clean up clouds
    gameState.clouds = gameState.clouds.filter(cloud => {
      cloud.x -= cloud.speed;
      return cloud.x > -200;
    });
  }, [vocabulary, collectedLetters.length]);

  // Check collisions
  const checkCollisions = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const gameState = gameStateRef.current;
    const playerX = 100;
    const playerWidth = 30;
    const playerHeight = 40;
    
    // Check letter collection
    gameState.letters.forEach(letter => {
      if (
        !letter.collected &&
        playerX < letter.x + 20 &&
        playerX + playerWidth > letter.x &&
        gameState.playerY < letter.y + 20 &&
        gameState.playerY + playerHeight > letter.y
      ) {
        letter.collected = true;
        setCollectedLetters(prev => [...prev, letter.char]);
        setScore(prev => prev + 10);
      }
    });
    
    // Check obstacle collision
    gameState.obstacles.forEach(obstacle => {
      if (
        playerX < obstacle.x + obstacle.width &&
        playerX + playerWidth > obstacle.x &&
        gameState.playerY < obstacle.y + obstacle.height &&
        gameState.playerY + playerHeight > obstacle.y
      ) {
        setGameOver(true);
        setIsPlaying(false);
      }
    });
  }, []);

  // Check word completion
  useEffect(() => {
    if (collectedLetters.length > 0) {
      const currentWordObj = vocabulary[gameStateRef.current.currentWordIndex % vocabulary.length];
      const collected = collectedLetters.join('');
      
      if (collected === currentWordObj.word) {
        setCompletedWords(prev => [...prev, {
          word: currentWordObj.word,
          translation: currentWordObj.translation,
          timestamp: Date.now()
        }]);
        setShowWordCompletion(true);
        setScore(prev => prev + 100);
        setCollectedLetters([]);
        gameStateRef.current.currentWordIndex++;
        setCurrentWord((vocabulary && vocabulary.length > 0
          ? vocabulary[gameStateRef.current.currentWordIndex % vocabulary.length].word
          : 'WORD'));
        
        setTimeout(() => setShowWordCompletion(false), 2000);
      }
    }
  }, [collectedLetters, vocabulary]);

  // Game loop
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !isPlaying) return;
    
    const colors = getThemeColors();
    const gameState = gameStateRef.current;
    const groundY = canvas.height - GROUND_HEIGHT;
    
    // Draw sky gradient background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGrad.addColorStop(0, colors.skyTop);
    skyGrad.addColorStop(1, colors.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sun (replaces large blue glow)
    const sunX = canvas.width * 0.82;
    const sunY = 48;
    const sunR = 24;
    // Soft halo
    const haloGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 3);
    haloGrad.addColorStop(0, '#fde68a55'); // warm yellow, semi-transparent
    haloGrad.addColorStop(1, '#fde68a00');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 3, 0, Math.PI * 2);
    ctx.fill();
    // Sun core
    const sunGrad = ctx.createRadialGradient(sunX - 6, sunY - 6, 2, sunX, sunY, sunR);
    sunGrad.addColorStop(0, '#fff7ed'); // near white
    sunGrad.addColorStop(1, '#f59e0b'); // amber
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    
    // Update physics
    gameState.playerVelocity += GRAVITY;
    gameState.playerY += gameState.playerVelocity;
    
    // Ground collision
    if (gameState.playerY > groundY - 40) {
      gameState.playerY = groundY - 40;
      gameState.playerVelocity = 0;
      gameState.isJumping = false;
    }
    
    // Draw parallax clouds behind ground
    gameState.clouds.forEach(({ x, y, scale, opacity }) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = '#ffffff';
      // simple cloud puffs
      ctx.beginPath();
      ctx.arc(x, y, 12 * scale, 0, Math.PI * 2);
      ctx.arc(x + 14 * scale, y + 2 * scale, 10 * scale, 0, Math.PI * 2);
      ctx.arc(x + 28 * scale, y + 1 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.arc(x + 8 * scale, y - 6 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Road: layered ground with curb, shadows and dashed lane line
    // Base ground with subtle gradient
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, canvas.height);
    groundGrad.addColorStop(0, colors.groundTop);
    groundGrad.addColorStop(1, colors.groundBottom);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, canvas.width, GROUND_HEIGHT);

    // Curb lip
    ctx.fillStyle = '#00000014';
    ctx.fillRect(0, groundY - 3, canvas.width, 3);

    // Soft top shadow to separate sky from road
    const topShadow = ctx.createLinearGradient(0, groundY - 12, 0, groundY + 8);
    topShadow.addColorStop(0, '#00000018');
    topShadow.addColorStop(1, '#00000000');
    ctx.fillStyle = topShadow;
    ctx.fillRect(0, groundY - 12, canvas.width, 20);

    // Lane texture: light noise-like stripes
    ctx.strokeStyle = '#ffffff12';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 16) {
      ctx.beginPath();
      ctx.moveTo((i - (gameState.frameCount * (GAME_SPEED * 0.5))) % (canvas.width + 16), groundY + 28);
      ctx.lineTo(((i + 8) - (gameState.frameCount * (GAME_SPEED * 0.5))) % (canvas.width + 16), groundY + 28);
      ctx.stroke();
    }

    // Dashed center line
    ctx.strokeStyle = '#ffffff99';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 14]);
    ctx.beginPath();
    ctx.moveTo(0, groundY + 16);
    ctx.lineTo(canvas.width, groundY + 16);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tiny pebbles for texture
    ctx.fillStyle = '#00000015';
    for (let i = 0; i < 30; i++) {
      const px = (i * 40 - (gameState.frameCount * GAME_SPEED)) % (canvas.width + 40);
      const py = groundY + 20 + ((i * 7) % 18);
      ctx.fillRect(px, py, 2, 2);
    }

    // Player: rounded runner capsule with face
    const px = 100;
    const pw = 30;
    const ph = 40;
    const pr = 8;
    ctx.fillStyle = colors.primary;
    ctx.beginPath();
    ctx.moveTo(px + pr, gameState.playerY);
    ctx.arcTo(px + pw, gameState.playerY, px + pw, gameState.playerY + pr, pr);
    ctx.arcTo(px + pw, gameState.playerY + ph, px + pw - pr, gameState.playerY + ph, pr);
    ctx.arcTo(px, gameState.playerY + ph, px, gameState.playerY + ph - pr, pr);
    ctx.arcTo(px, gameState.playerY, px + pr, gameState.playerY, pr);
    ctx.closePath();
    ctx.fill();

    // Runner eye
    ctx.fillStyle = colors.background;
    ctx.beginPath();
    ctx.arc(px + 20, gameState.playerY + 12, 3, 0, Math.PI * 2);
    ctx.fill();

    // Runner headband
    ctx.fillStyle = colors.letterBg;
    ctx.fillRect(px + 4, gameState.playerY + 6, 22, 4);

    // Letters: soft glow pills
    ctx.font = 'bold 18px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
    gameState.letters.forEach(letter => {
      if (!letter.collected) {
        const cx = letter.x + 10;
        const cy = letter.y + 10;
        // Glow
        ctx.fillStyle = colors.letterBg + '44';
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.fill();
        // Pill
        ctx.fillStyle = colors.letterBg;
        ctx.beginPath();
        ctx.arc(cx - 10, cy, 10, Math.PI / 2, -Math.PI / 2);
        ctx.arc(cx + 10, cy, 10, -Math.PI / 2, Math.PI / 2);
        ctx.closePath();
        ctx.fill();
        // Text
        ctx.fillStyle = colors.background;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(letter.char, cx, cy + 1);
      }
    });

    // Obstacles: draw as wooden crates for cuteness
    ctx.fillStyle = '#B08968';
    ctx.strokeStyle = '#6F4518';
    ctx.lineWidth = 2;
    gameState.obstacles.forEach(obstacle => {
      const { x, y, width, height } = obstacle;
      const r = 4;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + width, y, x + width, y + r, r);
      ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
      ctx.arcTo(x, y + height, x, y + height - r, r);
      ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // crate rails
      ctx.strokeStyle = '#8B5E34';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 8); ctx.lineTo(x + width - 4, y + 8);
      ctx.moveTo(x + 4, y + height - 8); ctx.lineTo(x + width - 4, y + height - 8);
      ctx.stroke();
      // diagonals
      ctx.strokeStyle = '#6F4518';
      ctx.beginPath();
      ctx.moveTo(x + 6, y + height - 6); ctx.lineTo(x + width - 6, y + 6);
      ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + width - 6, y + height - 6);
      ctx.stroke();
    });
    
    // Generate new elements
    generateGameElements();
    
    // Check collisions
    checkCollisions();
    
    // Increment frame count
    gameState.frameCount++;
    
    // Continue game loop
    animationRef.current = requestAnimationFrame(gameLoop);
  }, [isPlaying, getThemeColors, generateGameElements, checkCollisions]);

  // Start/stop game
  useEffect(() => {
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(gameLoop);
    } else {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    }
    
    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isPlaying, gameLoop]);

  // Handle keyboard/touch events
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleJump();
      }
    };
    
    const handleTouch = (e: TouchEvent) => {
      e.preventDefault();
      handleJump();
    };
    
    if (isPlaying) {
      window.addEventListener('keydown', handleKeyPress);
      window.addEventListener('touchstart', handleTouch);
    }
    
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
      window.removeEventListener('touchstart', handleTouch);
    };
  }, [isPlaying, handleJump]);

  // Update high score
  useEffect(() => {
    const savedHighScore = localStorage.getItem(`letterRunner_highScore_${selectedLanguage}`);
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore));
    }
  }, [selectedLanguage]);

  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem(`letterRunner_highScore_${selectedLanguage}`, score.toString());
    }
  }, [score, highScore, selectedLanguage]);

  const handlePlayPause = () => {
    if (gameOver) {
      initGame();
      setIsPlaying(true);
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleRestart = () => {
    initGame();
    setIsPlaying(true);
  };

  const currentLanguage = getLanguageByCode(selectedLanguage as LanguageCode);

  return (
    <Card hover className="overflow-hidden relative">
      {/* Seamless background pattern (subtle grid + dots), plus sky glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          // two-layer seamless pattern that works in light/dark
          backgroundImage: `
            radial-gradient(circle at 1px 1px, rgba(148,163,184,0.15) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(148,163,184,0.07), rgba(148,163,184,0.07)),
            radial-gradient(1200px 400px at 50% -50px, rgba(94,234,212,0.15), transparent),
            radial-gradient(800px 300px at 80% 0, rgba(165,180,252,0.12), transparent)
          `,
          backgroundSize: '12px 12px, 100% 100%, 100% 100%, 100% 100%',
          backgroundPosition: '0 0, 0 0, 0 0, 0 0'
        }}
      />
      <CardHeader className="pb-4 relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center relative overflow-hidden">
              <Trophy className="h-5 w-5 text-primary" />
              <CuteStar className="absolute -right-1 -top-1 h-3 w-3 text-yellow-400 animate-pulse" />
            </div>
            <div>
              <CardTitle className="flex items-center gap-2">
                Letter Runner
                <Badge variant="secondary" className="text-[10px] rounded-full">404 mini-game</Badge>
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Collect letters to form {currentLanguage?.name} words!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1">
              Score: {score}
            </Badge>
            <Badge variant="secondary" className="gap-1">
              <Trophy className="h-3 w-3" />
              {highScore}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 relative">
        {/* seamless tiling background behind canvas (soft diagonal pattern) */}
        <div
          className="absolute inset-0 z-0 pointer-events-none opacity-60"
          aria-hidden="true"
          style={{
            backgroundImage: `
              linear-gradient(135deg, rgba(226,232,240,0.18) 25%, transparent 25%),
              linear-gradient(225deg, rgba(226,232,240,0.14) 25%, transparent 25%),
              linear-gradient(45deg, rgba(226,232,240,0.12) 25%, transparent 25%),
              linear-gradient(315deg, rgba(226,232,240,0.10) 25%, rgba(0,0,0,0) 25%)
            `,
            backgroundPosition: '10px 0, 10px 0, 0 0, 0 0',
            backgroundSize: '20px 20px',
          }}
        />
        {/* floating cute decorations */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <div className="absolute -top-2 left-6 text-sky-300/50 animate-[float_6s_ease-in-out_infinite]">
            <CuteCloud className="h-8 w-16" />
          </div>
          <div className="absolute top-4 right-8 text-sky-200/60 animate-[float_7s_ease-in-out_infinite] [animation-delay:1s]">
            <CuteCloud className="h-10 w-20" />
          </div>
          <div className="absolute top-8 left-1/2 -translate-x-1/2 text-yellow-300/60 animate-[twinkle_2.5s_ease-in-out_infinite]">
            <CuteStar className="h-4 w-4" />
          </div>
        </div>
        {/* Note: animations intentionally inline to avoid global CSS; reduced-motion respected below */}
        <style>{`
          @keyframes float { 0%,100%{transform: translateY(0)} 50%{transform: translateY(-6px)} }
          @keyframes twinkle { 0%,100%{opacity:.4; transform: scale(1)} 50%{opacity:1; transform: scale(1.1)} }
          @media (prefers-reduced-motion: reduce) {
            .animate-[float_6s_ease-in-out_infinite],
            .animate-[float_7s_ease-in-out_infinite],
            .animate-[twinkle_2.5s_ease-in-out_infinite] { animation: none !important; }
          }
        `}</style>
        <div className="relative z-10">
          <canvas
            ref={canvasRef}
            width={800}
            height={300}
            className="w-full bg-secondary/30 rounded-lg"
            style={{ imageRendering: 'pixelated' }}
          />
          
          {/* Current word display */}
          <div className="absolute top-4 left-4 bg-background/90 rounded-lg px-3 py-2 shadow-md border">
            <p className="text-sm font-semibold flex items-center gap-2">
              Target
              <Badge className="bg-accent-teal text-background">Word</Badge>: {currentWord}
            </p>
            <div className="flex gap-1 mt-2">
              {currentWord.split('').map((char, i) => (
                <span
                  key={i}
                  className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold border ${
                    collectedLetters[i] === char
                      ? 'bg-accent-teal text-background border-accent-teal shadow-[0_0_0_2px_rgba(94,234,212,0.4)]'
                      : 'bg-muted text-muted-foreground border-border'
                  }`}
                >
                  {collectedLetters[i] || char}
                </span>
              ))}
            </div>
          </div>
          
          {/* Game over overlay */}
          <AnimatePresence>
            {gameOver && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-background/90 flex items-center justify-center rounded-lg"
              >
                <div className="text-center">
                  <h3 className="text-2xl font-bold mb-2">Game Over!</h3>
                  <p className="text-muted-foreground mb-4">
                    Final Score: {score}
                  </p>
                  <Button onClick={handleRestart} className="gap-2">
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Word completion notification */}
          <AnimatePresence>
            {showWordCompletion && completedWords.length > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute inset-0 pointer-events-none flex items-center justify-center"
              >
                <div className="relative">
                  <div className="absolute -inset-2 rounded-2xl bg-accent-teal/30 blur-md" />
                  <div className="relative bg-accent-teal text-background px-6 py-4 rounded-2xl shadow-xl border border-background/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className="h-5 w-5" />
                      <span className="font-bold text-lg">Word Complete!</span>
                    </div>
                    <p className="text-center font-medium">
                      {completedWords[completedWords.length - 1].word} = {completedWords[completedWords.length - 1].translation}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Start screen */}
          {!isPlaying && !gameOver && (
            <div className="absolute inset-0 bg-background/90 flex items-center justify-center rounded-lg">
              <div className="text-center">
                <div className="mx-auto mb-3 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Play className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-2">Letter Runner</h3>
                <p className="text-muted-foreground mb-2">
                  Press SPACE or TAP to jump
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  Collect letters to spell {currentLanguage?.name} words!
                </p>
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <CrateSVG className="h-5 w-5" />
                  <span>Cute crates are obstacles. Jump over them!</span>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Controls */}
        <div className="p-4 border-t flex items-center justify-between relative z-10">
          <div className="flex gap-2">
            <Button
              variant={isPlaying ? 'outline' : 'default'}
              size="sm"
              onClick={handlePlayPause}
              className="gap-2"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {gameOver ? 'Play Again' : 'Play'}
                </>
              )}
            </Button>
            {(isPlaying || gameOver) && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRestart}
                className="gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Restart
              </Button>
            )}
          </div>
          
          {/* Completed words */}
          {completedWords.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Words:</span>
              <div className="flex gap-1">
                {completedWords.slice(-3).map((word, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">
                    {word.word}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {/* Decorative bottom-right crate cluster */}
          <div className="absolute -bottom-2 right-3 opacity-60 pointer-events-none hidden sm:block">
            <div className="flex items-end gap-1">
              <CrateSVG className="h-6 w-6" />
              <CrateSVG className="h-8 w-8" />
              <CrateSVG className="h-5 w-5" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
