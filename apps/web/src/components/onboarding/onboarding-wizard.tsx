'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronRight, 
  ChevronLeft, 
  Sparkles, 
  BookOpen, 
  Brain, 
  MessageCircle,
  Trophy,
  Target,
  Volume2,
  Check,
  Save
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOnboarding } from '@/hooks/use-onboarding';
import { useAIChat } from '@/hooks/use-ai-chat';
import { useUserProgressStore } from '@/store/user-progress';
import type { LanguageCode } from '@/lib/languages';

// Import actual components for interactive experience
import { SentenceScrambleExerciseComponent } from '@/components/exercises/sentence-scramble-exercise';
import AIStoryAdventureExercise from '@/components/exercises/ai-story-adventure-exercise';

// Import types
import { SentenceScrambleExercise } from '@/lib/types';

// Mock data for the actual components
const buildMockLesson = (lang: LanguageCode) => ({
  id: 'onboarding-lesson',
  title: 'Basic Greetings',
  description:
    lang === 'es'
      ? 'Aprende saludos y presentaciones esenciales en español'
      : lang === 'ro'
        ? 'Învață saluturi și prezentări esențiale în română'
        : 'Learn essential Italian greetings and introductions',
  progress: 75,
  level: 1,
  isCompleted: false,
  isLocked: false,
  icon: MessageCircle,
  xpReward: 50,
  language: lang
});

const buildMockScramble = (lang: LanguageCode): SentenceScrambleExercise => {
  if (lang === 'es') {
    return {
      id: 'onboarding-scramble',
      type: 'sentenceScramble',
      question: 'Rearrange these words to form a correct Spanish sentence:',
      scrambledWords: ['María', 'bebe', 'el', 'café'],
      correctSentence: 'María bebe el café',
      hint: 'Think about the subject-verb-object order in Spanish'
    };
  }
  if (lang === 'ro') {
    return {
      id: 'onboarding-scramble',
      type: 'sentenceScramble',
      question: 'Rearanjează cuvintele pentru a forma o propoziție corectă în română:',
      scrambledWords: ['Maria', 'bea', 'cafeaua'],
      correctSentence: 'Maria bea cafeaua',
      hint: 'Gândește-te la ordinea subiect-verb-obiect în română'
    };
  }
  return {
    id: 'onboarding-scramble',
    type: 'sentenceScramble',
    question: 'Rearrange these words to form a correct Italian sentence:',
    scrambledWords: ['Marco', 'beve', 'il', 'caffè'],
    correctSentence: 'Marco beve il caffè',
    hint: 'Think about the subject-verb-object order in Italian'
  };
};

const buildMockAIAdventure = (lang: LanguageCode) => ({
  id: 'onboarding-adventure',
  type: 'aiStoryAdventure' as const,
  question:
    lang === 'es'
      ? '¡Elige tu aventura en esta historia en español!'
      : lang === 'ro'
        ? 'Alege-ți aventura în această poveste în română!'
        : 'Choose your adventure in this Italian story!',
  targetLanguage: lang,
  theme: 'travel',
  difficulty: 'beginner' as const,
  minChoices: 2
});

// Demo lesson card component (non-navigating version for onboarding)
const DemoLessonCard = ({ title, description, progress, xpReward }: any) => (
  <Card className="w-full max-w-md border border-border/40 bg-card/30 backdrop-blur-sm transition-all duration-300 hover:border-primary/20 hover:shadow-xl hover:-translate-y-1">
    <CardContent className="p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <MessageCircle className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-sm">{title}</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex justify-between text-xs">
          <span>Progress</span>
          <span>{progress}%</span>
        </div>
        <Progress value={progress} className="h-2" />
        <div className="flex justify-between items-center">
          <Badge variant="secondary" className="text-xs">
            <Trophy className="w-3 h-3 mr-1" />
            {xpReward} XP
          </Badge>
          <Button
            size="sm"
            className="text-xs"
            onClick={() => {
              // Non-blocking inline banner (no browser alert)
              const banner = document.createElement('div');
              banner.className = 'fixed left-1/2 -translate-x-1/2 bottom-6 z-[60] px-4 py-3 rounded-md shadow-md border bg-amber-50 text-amber-800';
              banner.textContent = 'This is a demo. Complete onboarding to access real lessons.';
              document.body.appendChild(banner);
              setTimeout(() => {
                try { document.body.removeChild(banner); } catch {}
              }, 1800);
            }}
          >
            Continue
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
);

interface WizardStep {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  component: React.ComponentType;
}

export default function OnboardingWizard() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const { hasCompletedOnboarding, completeOnboarding, resetOnboarding, isLoading } = useOnboarding();
  const selectedLanguage = useUserProgressStore((s) => s.selectedLanguage);
  const lang = (selectedLanguage || 'it') as LanguageCode;

  useEffect(() => {
    if (!isLoading && hasCompletedOnboarding === false) {
      setIsOpen(true);
    }
  }, [hasCompletedOnboarding, isLoading]);

  const handleCompleteOnboarding = () => {
    completeOnboarding();
    setIsOpen(false);
  };

  const handleResetOnboarding = () => {
    resetOnboarding();
    setIsOpen(true);
    setCurrentStep(0);
  };

  // Step components
  const WelcomeStep = () => {
    const [hoveredFeature, setHoveredFeature] = useState<number | null>(null);
    
    return (
      <div className="text-center space-y-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", duration: 0.6 }}
          className="mx-auto w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center relative"
        >
          <Sparkles className="w-12 h-12 text-white" />
          {/* Animated rings */}
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 border-2 border-blue-400/30 rounded-full"
          />
          <motion.div
            animate={{ scale: [1, 1.4, 1] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
            className="absolute inset-0 border-2 border-purple-400/20 rounded-full"
          />
        </motion.div>
        
        <div className="space-y-4">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"
          >
            Welcome to Your Learning Journey!
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="text-lg text-muted-foreground max-w-md mx-auto"
          >
            Discover how our AI-powered platform makes learning Italian and Spanish engaging and effective.
          </motion.p>
        </div>

        <div className="grid grid-cols-3 gap-6 mt-12">
          {[
            { 
              icon: BookOpen, 
              label: 'Interactive Lessons',
              description: 'Structured learning paths',
              color: 'from-green-500 to-emerald-600'
            },
            { 
              icon: Brain, 
              label: 'AI Stories',
              description: 'Personalized content',
              color: 'from-blue-500 to-indigo-600'
            },
            { 
              icon: MessageCircle, 
              label: 'Smart Assistant',
              description: '24/7 AI tutor support',
              color: 'from-purple-500 to-pink-600'
            }
          ].map((feature, index) => (
            <motion.div
              key={feature.label}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + index * 0.1, duration: 0.6 }}
              className="group cursor-pointer"
              onMouseEnter={() => setHoveredFeature(index)}
              onMouseLeave={() => setHoveredFeature(null)}
            >
              <div className={cn(
                "p-6 rounded-xl border transition-all duration-300",
                "hover:border-primary/50 hover:shadow-lg hover:-translate-y-2",
                hoveredFeature === index ? "bg-gradient-to-br from-primary/5 to-primary/10 border-primary/30" : "bg-muted/50"
              )}>
                <motion.div
                  animate={hoveredFeature === index ? { scale: 1.1, rotate: 5 } : { scale: 1, rotate: 0 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    "w-12 h-12 mx-auto mb-3 rounded-lg flex items-center justify-center",
                    `bg-gradient-to-br ${feature.color}`
                  )}
                >
                  <feature.icon className="w-6 h-6 text-white" />
                </motion.div>
                <p className="text-sm font-semibold mb-1">{feature.label}</p>
                <p className="text-xs text-muted-foreground">{feature.description}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Call to action */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 0.6 }}
          className="pt-6"
        >
          <Badge variant="secondary" className="text-sm px-4 py-2">
            <Sparkles className="w-4 h-4 mr-2" />
            Ready to explore? Let's start the tour!
          </Badge>
        </motion.div>
      </div>
    );
  };

  const LessonDemoStep = () => {
    const mockLesson = buildMockLesson(lang);
    return (
    <div className="space-y-6">
      <div className="text-center space-y-3">
        <BookOpen className="w-12 h-12 mx-auto text-primary" />
        <h2 className="text-2xl font-bold">Interactive Lessons</h2>
        <p className="text-muted-foreground">
          Progress through structured lessons with instant feedback and XP rewards.
        </p>
      </div>

      <div className="flex justify-center">
        <DemoLessonCard {...mockLesson} />
      </div>

      <div className="text-center">
        <Badge variant="secondary" className="text-sm">
          <Trophy className="w-4 h-4 mr-1" />
          Earn XP and unlock new content
        </Badge>
      </div>
    </div>
    );
  };

  const ExerciseDemoStep = () => {
    const SCRAMBLE = buildMockScramble(lang);
    return (
    <div className="space-y-6">
      <div className="text-center space-y-3">
        <Target className="w-12 h-12 mx-auto text-primary" />
        <h2 className="text-2xl font-bold">Engaging Exercises</h2>
        <p className="text-muted-foreground">
          Practice with interactive exercises that adapt to your learning style.
        </p>
      </div>

      <div className="bg-muted/30 rounded-lg p-4 overflow-visible">
        <div className="mb-4">
              <h3 className="font-semibold mb-3 text-center">Try this interactive exercise:</h3>
          <div className="max-w-2xl mx-auto overflow-visible">
            <SentenceScrambleExerciseComponent
              exercise={SCRAMBLE}
              onComplete={() => {
                // No-op: rely on the exercise's built-in visual feedback
              }}
              disabled={false}
            />
          </div>
        </div>
      </div>

      <div className="text-center">
        <Badge variant="secondary" className="text-sm">
          <Check className="w-4 h-4 mr-1" />
          Try dragging the words above!
        </Badge>
      </div>
    </div>
  );
  };

  const AIStoryDemoStep = () => {
    return (
    <div className="space-y-6">
      <div className="text-center space-y-3">
        <Brain className="w-12 h-12 mx-auto text-primary" />
        <h2 className="text-2xl font-bold">AI-Generated Stories</h2>
        <p className="text-muted-foreground">
          Immerse yourself in personalized stories that adapt to your level and interests.
        </p>
      </div>

      <div className="bg-muted/30 rounded-lg p-6">
        <Card>
          <CardContent className="p-4">
            <div className="space-y-4">
              <h3 className="font-semibold">
                {lang === 'es' ? 'Un Café en el Bar' : lang === 'ro' ? 'O Cafea la Bar' : 'Un Caffè al Bar'}
              </h3>
              <div className="space-y-3">
                {(lang === 'es'
                  ? [
                      {
                        native: 'María entra al bar local todas las mañanas a las ocho en punto...',
                        en: "María enters the local bar every morning at exactly eight o'clock..."
                      },
                      {
                        native: 'José, el camarero, la conoce desde hace años y ya ha preparado su cappuccino favorito...',
                        en: 'José, the bartender, has known her for years and has already prepared her favorite cappuccino...'
                      }
                    ]
                  : lang === 'ro'
                  ? [
                      {
                        native: 'Maria intră în barul local în fiecare dimineață la ora opt fix...',
                        en: "Maria enters the local bar every morning at exactly eight o'clock..."
                      },
                      {
                        native: 'Gheorghe, barmanul, o cunoaște de ani de zile și i-a pregătit deja cappuccino-ul preferat...',
                        en: 'George, the bartender, has known her for years and has already prepared her favorite cappuccino...'
                      }
                    ]
                  : [
                      {
                        native:
                          "Marco entra nel bar locale ogni mattina alle otto precise. È un uomo di routine che apprezza la tranquillità del momento mattutino, quando la città si sveglia lentamente e i primi raggi di sole illuminano le strade ancora vuote.",
                        en: "Marco enters the local bar every morning at exactly eight o'clock. He's a man of routine who appreciates the tranquility..."
                      },
                      {
                        native:
                          "Giuseppe, il barista, lo conosce da anni e ha già preparato il suo cappuccino preferito. La loro amicizia è nata attraverso questi piccoli rituali quotidiani...",
                        en: 'Giuseppe, the barista, has known him for years and has already prepared his favorite cappuccino...'
                      }
                    ]
                ).map((sentence, index) => (
                  <div key={index} className="space-y-1 p-3 rounded border">
                    <div className="flex items-start gap-2">
                      <p className="text-sm leading-relaxed flex-1">{sentence.native}</p>
                      <Button
                        variant="ghost"
                        size="default"
                        aria-label="Play sentence audio"
                        className="mt-1 flex-shrink-0 px-3 py-2 min-h-[44px] min-w-[44px]"
                        onClick={() => {
                          try {
                            const utterance = new SpeechSynthesisUtterance(sentence.native);
                            // Choose language voice based on selected lang
                            const langCode = ((): string => {
                              if (lang === 'es') return 'es-ES';
                              if (lang === 'ro') return 'ro-RO';
                              return 'it-IT';
                            })();
                            utterance.lang = langCode;
                            // Slight rate reduction for clarity in onboarding
                            utterance.rate = 0.95;
                            // Attempt to pick a voice matching lang
                            const voices = window.speechSynthesis.getVoices();
                            const match = voices.find(v => v.lang?.toLowerCase().startsWith(langCode.toLowerCase()));
                            if (match) utterance.voice = match;
                            window.speechSynthesis.cancel(); // stop any ongoing speech
                            window.speechSynthesis.speak(utterance);
                          } catch (e) {
                            // Lightweight inline banner fallback
                            const banner = document.createElement('div');
                            banner.className = 'fixed left-1/2 -translate-x-1/2 bottom-6 z-[60] px-4 py-3 rounded-md shadow-md border bg-amber-50 text-amber-800';
                            banner.textContent = 'Audio not available in this browser.';
                            document.body.appendChild(banner);
                            setTimeout(() => {
                              try { document.body.removeChild(banner); } catch {}
                            }, 1500);
                          }
                        }}
                      >
                        <Volume2 className="w-5 h-5" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground italic leading-relaxed">{sentence.en}</p>
                  </div>
                ))}
              </div>
              <div className="text-center pt-2">
                <Badge variant="outline" className="text-xs">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Generated by AI for your level
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Badge variant="secondary" className="text-sm justify-center p-2">
          <Volume2 className="w-4 h-4 mr-1" />
          Audio narration
        </Badge>
        <Badge variant="secondary" className="text-sm justify-center p-2">
          <Sparkles className="w-4 h-4 mr-1" />
          Personalized content
        </Badge>
      </div>
    </div>
  );
  };

  const AIExerciseDemoStep = () => {
    const [currentStory, setCurrentStory] = useState(0);
    const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

    const mockStorySegments =
      lang === 'es'
        ? [
            {
              id: 'intro',
              text:
                'Has llegado a la estación de Atocha. Es tu primera vez en España y necesitas comprar un billete para el tren local. Ves dos opciones delante de ti.',
              translation:
                "You've arrived at Atocha station. It's your first time in Spain and you need to buy a ticket for the local train. You see two options in front of you.",
              choices: [
                { id: 'choice1', text: 'Vas a la máquina expendedora', translation: 'Go to the ticket machine' },
                { id: 'choice2', text: 'Pides ayuda a alguien', translation: 'Ask someone for help' }
              ]
            },
            {
              id: 'machine',
              text:
                'Te acercas a la máquina expendedora. La pantalla muestra varias opciones en español. También hay una bandera inglesa en la esquina para cambiar el idioma. ¿Qué haces?',
              translation:
                "You approach the ticket machine. The screen shows various options in Spanish. There's also an English flag in the corner to change the language. What do you do?",
              choices: [
                { id: 'choice3', text: 'Intentas usar el español', translation: 'Try to use Spanish' },
                { id: 'choice4', text: 'Cambias el idioma a inglés', translation: 'Change the language to English' }
              ]
            }
          ]
        : lang === 'ro'
        ? [
            {
              id: 'intro',
              text:
                'Ai ajuns la gara București Nord. Este prima ta dată în România și trebuie să cumperi un bilet pentru trenul local. Vezi două opțiuni în fața ta.',
              translation:
                "You've arrived at Bucharest North station. It's your first time in Romania and you need to buy a ticket for the local train. You see two options in front of you.",
              choices: [
                { id: 'choice1', text: 'Mergi la automatul de bilete', translation: 'Go to the ticket machine' },
                { id: 'choice2', text: 'Ceri ajutor unei persoane', translation: 'Ask a person for help' }
              ]
            },
            {
              id: 'machine',
              text:
                'Te apropii de automatul de bilete. Ecranul arată mai multe opțiuni în română. Observi că există și un steag britanic în colț pentru a schimba limba. Ce faci?',
              translation:
                "You approach the ticket machine. The screen shows various options in Romanian. You notice there is also a British flag in the corner to change the language. What do you do?",
              choices: [
                { id: 'choice3', text: 'Încerci să folosești româna', translation: 'Try to use Romanian' },
                { id: 'choice4', text: 'Schimbi limba în engleză', translation: 'Change the language to English' }
              ]
            }
          ]
        : [
            {
              id: 'intro',
              text:
                'Sei arrivato alla stazione di Roma Termini. È la tua prima volta in Italia e hai bisogno di comprare un biglietto per il treno locale. Vedi due opzioni davanti a te.',
              translation:
                "You've arrived at Rome Termini station. It's your first time in Italy and you need to buy a ticket for the local train. You see two options in front of you.",
              choices: [
                { id: 'choice1', text: 'Vai alla biglietteria automatica', translation: 'Go to the automatic ticket machine' },
                { id: 'choice2', text: 'Chiedi aiuto a una persona', translation: 'Ask a person for help' }
              ]
            },
            {
              id: 'machine',
              text:
                "Ti avvicini alla biglietteria automatica. Lo schermo mostra diverse opzioni in italiano. Noti che c'è anche una bandiera inglese nell'angolo per cambiare lingua. Cosa fai?",
              translation:
                "You approach the automatic ticket machine. The screen shows various options in Italian. You notice there's also an English flag in the corner to change language. What do you do?",
              choices: [
                { id: 'choice3', text: "Provi a usare l'italiano", translation: 'Try to use Italian' },
                { id: 'choice4', text: 'Cambi la lingua in inglese', translation: 'Change the language to English' }
              ]
            }
          ];

    const handleChoiceSelect = (choiceId: string) => {
      setSelectedChoice(choiceId);
      
      // Simulate story progression
      setTimeout(() => {
        if (currentStory < mockStorySegments.length - 1) {
          setCurrentStory(currentStory + 1);
          setSelectedChoice(null);
        } else {
          // Story completed, show completion message and advance
          // Replace blocking alert with a lightweight non-blocking banner inside the step
          const banner = document.createElement('div');
          banner.className = 'fixed left-1/2 -translate-x-1/2 bottom-6 z-[60] px-4 py-3 rounded-md shadow-md border bg-green-50 text-green-700';
          banner.textContent = '🎭 Great story adventure! You\'ve experienced how AI creates dynamic, choice-driven content!';
          document.body.appendChild(banner);
          setTimeout(() => {
            try { document.body.removeChild(banner); } catch {}
            nextStep();
          }, 1800);
        }
      }, 1500);
    };

    const currentSegment = mockStorySegments[currentStory];

    return (
      <div className="space-y-6">
        <div className="text-center space-y-3">
          <Sparkles className="w-12 h-12 mx-auto text-primary" />
          <h2 className="text-2xl font-bold">AI-Powered Adventures</h2>
          <p className="text-muted-foreground">
            Choose your own adventure in interactive AI stories that adapt to your choices.
          </p>
        </div>

        <div className="bg-muted/30 rounded-lg p-4">
          <div className="max-w-2xl mx-auto">
            <Card className="w-full border-primary/20 bg-card/50 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="space-y-6">
                  {/* Header */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <BookOpen className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold">La Tua Avventura Italiana</h3>
                      <p className="text-sm text-muted-foreground">Interactive story adventure</p>
                    </div>
                  </div>

                  {/* Story Content */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg border bg-muted/30">
                      <div className="flex items-start gap-2 mb-2">
                        <p className="text-sm leading-relaxed flex-1">{currentSegment.text}</p>
                        <Button
                          variant="ghost"
                          size="default"
                          aria-label="Play sentence audio"
                          className="mt-1 flex-shrink-0 px-3 py-2 min-h-[44px] min-w-[44px]"
                          onClick={() => {
                            try {
                              const utterance = new SpeechSynthesisUtterance(currentSegment.text);
                              // Best effort language; story is localized by lang
                              const langCode = ((): string => {
                                if (lang === 'es') return 'es-ES';
                                if (lang === 'ro') return 'ro-RO';
                                return 'it-IT';
                              })();
                              utterance.lang = langCode;
                              utterance.rate = 0.95;
                              const voices = window.speechSynthesis.getVoices();
                              const match = voices.find(v => v.lang?.toLowerCase().startsWith(langCode.toLowerCase()));
                              if (match) utterance.voice = match;
                              window.speechSynthesis.cancel();
                              window.speechSynthesis.speak(utterance);
                            } catch {
                              const banner = document.createElement('div');
                              banner.className = 'fixed left-1/2 -translate-x-1/2 bottom-6 z-[60] px-4 py-3 rounded-md shadow-md border bg-amber-50 text-amber-800';
                              banner.textContent = 'Audio not available in this browser.';
                              document.body.appendChild(banner);
                              setTimeout(() => {
                                try { document.body.removeChild(banner); } catch {}
                              }, 1500);
                            }
                          }}
                        >
                          <Volume2 className="w-5 h-5" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground italic leading-relaxed">
                        {currentSegment.translation}
                      </p>
                    </div>

                    {/* Choices */}
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">Choose your next action:</h4>
                      {currentSegment.choices.map((choice) => (
                        <Button
                          key={choice.id}
                          variant={selectedChoice === choice.id ? "default" : "outline"}
                          className="w-full justify-start text-left h-auto p-4 min-h-[52px] rounded-lg"
                          onClick={() => handleChoiceSelect(choice.id)}
                          disabled={selectedChoice !== null}
                        >
                          <div className="space-y-1">
                            <div className="font-medium">{choice.text}</div>
                            <div className="text-xs opacity-70">{choice.translation}</div>
                          </div>
                          {selectedChoice === choice.id && (
                            <ChevronRight className="w-4 h-4 ml-auto animate-pulse" />
                          )}
                        </Button>
                      ))}
                    </div>

                    {/* Progress indicator */}
                    <div className="flex justify-center pt-2">
                      <div className="flex gap-2">
                        {mockStorySegments.map((_, index) => (
                          <div
                            key={index}
                            className={`w-2 h-2 rounded-full transition-colors ${
                              index === currentStory 
                                ? 'bg-primary' 
                                : index < currentStory 
                                  ? 'bg-primary/50' 
                                  : 'bg-muted'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-2 pt-4 border-t">
                    <Button
                      variant="outline"
                      size="default"
                      onClick={nextStep}
                      className="flex-1 min-h-[44px]"
                    >
                      Skip Story
                    </Button>
                    <Button
                      variant="ghost"
                      size="default"
                      aria-label="Save story"
                      onClick={() => {
                        // Non-blocking inline banner (no browser alert)
                        const banner = document.createElement('div');
                        banner.className = 'fixed left-1/2 -translate-x-1/2 bottom-6 z-[60] px-4 py-3 rounded-md shadow-md border bg-green-50 text-green-700';
                        banner.textContent = '💾 Story saved! You can continue later from your profile.';
                        document.body.appendChild(banner);
                        setTimeout(() => {
                          try { document.body.removeChild(banner); } catch {}
                        }, 1800);
                      }}
                      className="px-3 py-2 min-h-[44px] min-w-[44px]"
                    >
                      <Save className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="text-center">
          <Badge variant="secondary" className="text-sm">
            <Brain className="w-4 h-4 mr-1" />
            Try making a choice above!
          </Badge>
        </div>
      </div>
    );
  };

  const AIAssistantDemoStep = () => {
    const { messages, isLoading, error, sendMessage, addInitialMessage } = useAIChat({
      language: lang,
      systemPrompt:
        lang === 'es'
          ? 'Eres un asistente útil para aprender español para nuevos usuarios. Proporciona explicaciones claras y alentadoras sobre gramática, vocabulario y pronunciación. Mantén respuestas concisas con ejemplos prácticos.'
          : lang === 'ro'
            ? 'Ești un asistent util pentru învățarea limbii române pentru utilizatorii noi. Oferă explicații clare și încurajatoare despre gramatică, vocabular și pronunție. Păstrează răspunsurile concise cu exemple practice.'
            : 'You are a helpful Italian language learning assistant for new users trying the demo. Provide clear, encouraging explanations about Italian grammar, vocabulary, and pronunciation. Keep responses concise with practical examples.'
    });

    const [inputValue, setInputValue] = useState('');
    const messagesEndRef = React.useRef<HTMLDivElement>(null);

    // Add initial welcome message when component mounts
    useEffect(() => {
      if (messages.length === 0) {
        addInitialMessage("Ciao! Welcome to your AI learning assistant! I'm here to help you with Italian grammar, vocabulary, pronunciation, and any questions you have. Try asking me something like 'How do I conjugate essere?' or 'What's the difference between ser and essere?'");
      }
    }, [messages.length, addInitialMessage]);

    // Auto-scroll to bottom when messages change
    useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    const handleSendMessage = async () => {
      if (!inputValue.trim() || isLoading) return;
      
      await sendMessage(inputValue);
      setInputValue('');
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    };

    const quickQuestions = [
      "How do I conjugate 'essere' in present tense?",
      "What's the difference between 'c'è' and 'ci sono'?",
      "How do I pronounce 'gnocchi'?",
      "When do I use 'di' vs 'da'?"
    ];

    return (
      <div className="space-y-6">
        <div className="text-center space-y-3">
          <MessageCircle className="w-12 h-12 mx-auto text-primary" />
          <h2 className="text-2xl font-bold">Your AI Learning Assistant</h2>
          <p className="text-muted-foreground">
            {lang === 'es'
              ? 'Obtén ayuda instantánea, explicaciones y práctica con tu tutor de IA personal.'
              : lang === 'ro'
                ? 'Primește ajutor instant, explicații și practică cu tutorul tău personal bazat pe IA.'
                : 'Get instant help, explanations, and practice with your personal AI tutor powered by real AI.'}
          </p>
        </div>

        <div className="bg-muted/30 rounded-lg p-6">
          <Card>
            <CardContent className="p-4">
              <div className="space-y-4">
                {/* Message history */}
                <div className="max-h-80 overflow-y-auto space-y-4">
                  {messages.map((message) => (
                    <div key={message.id} className="flex items-start gap-3">
                      <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                        message.type === 'user' 
                          ? "bg-primary/10" 
                          : "bg-gradient-to-br from-blue-500 to-purple-600"
                      )}>
                        {message.type === 'user' ? (
                          <MessageCircle className="w-4 h-4 text-primary" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-muted-foreground mb-1">
                          {message.type === 'user' ? 'You' : 'AI Assistant'}
                        </p>
                        <div className={cn(
                          "rounded-lg p-3 break-words",
                          message.type === 'user' 
                            ? "bg-primary/5" 
                            : "bg-muted/50"
                        )}>
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Loading indicator */}
                  {isLoading && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-muted-foreground mb-1">AI Assistant</p>
                        <div className="bg-muted/50 rounded-lg p-3">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Error state */}
                  {error && (
                    <div className="text-center py-4">
                      <div className="text-sm text-red-500 bg-red-50 rounded-lg p-3">
                        ⚠️ {error}
                      </div>
                    </div>
                  )}

                  {/* Invisible element to scroll to */}
                  <div ref={messagesEndRef} />
                </div>
                
                {/* Quick question buttons */}
                {messages.length <= 1 && !isLoading && (
                  <div className="border-t pt-4">
                    <p className="text-sm font-medium mb-3 text-muted-foreground">Try asking:</p>
                    <div className="grid grid-cols-1 gap-2">
                      {quickQuestions.map((question, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            sendMessage(question);
                          }}
                          className="justify-start text-left h-auto p-3 text-sm"
                          disabled={isLoading}
                        >
                          {question}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Interactive input */}
                <div className="border-t pt-4">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder={
                        lang === 'es'
                          ? 'Pregúntame cualquier cosa sobre gramática española...'
                          : lang === 'ro'
                            ? 'Întreabă-mă orice despre gramatica română...'
                            : 'Ask me anything about Italian grammar...'
                      }
                      className="flex-1 px-3 py-3 border rounded-lg text-sm bg-background min-h-[44px]"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyPress={handleKeyPress}
                      disabled={isLoading}
                    />
                    <Button 
                      size="default"
                      aria-label="Send message"
                      className="px-4 min-h-[44px]"
                      onClick={handleSendMessage}
                      disabled={!inputValue.trim() || isLoading}
                    >
                      <MessageCircle className="w-5 h-5" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {isLoading
                      ? 'AI is thinking...'
                      : lang === 'es'
                        ? '¡Intenta preguntar sobre gramática, vocabulario o pronunciación!'
                        : lang === 'ro'
                          ? 'Încearcă să întrebi despre gramatică, vocabular sau pronunție!'
                          : 'Try asking about grammar, vocabulary, or pronunciation!'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Badge variant="secondary" className="text-sm justify-center p-2">
            <Brain className="w-4 h-4 mr-1" />
            Real AI powered
          </Badge>
          <Badge variant="secondary" className="text-sm justify-center p-2">
            <MessageCircle className="w-4 h-4 mr-1" />
            Instant responses
          </Badge>
        </div>
      </div>
    );
  };

  const CompleteStep = () => (
    <div className="text-center space-y-6">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 20, mass: 0.6 }}
        className="mx-auto w-24 h-24 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center shadow-md"
      >
        <Check className="w-12 h-12 text-white" />
      </motion.div>
      
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-3"
      >
        <h2 className="text-3xl font-bold">You're All Set!</h2>
        <p className="text-lg text-muted-foreground max-w-md mx-auto">
          Ready to start your language learning adventure? Your AI-powered journey awaits!
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.18 }}
        >
          <Button 
            onClick={handleCompleteOnboarding}
            size="lg"
            className="w-full max-w-sm mx-auto bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
          >
            Start Learning <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </motion.div>
        
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.9 }}
          transition={{ duration: 0.3, delay: 0.22 }}
          className="text-sm text-muted-foreground"
        >
          You can always replay this tour from your settings
        </motion.p>
      </motion.div>
    </div>
  );


  const steps: WizardStep[] = [
    { id: 'welcome', title: 'Welcome', description: 'Welcome to your learning journey', icon: Sparkles, component: WelcomeStep },
    { id: 'lessons', title: 'Lessons', description: 'Interactive structured lessons', icon: BookOpen, component: LessonDemoStep },
    { id: 'exercises', title: 'Exercises', description: 'Engaging practice exercises', icon: Target, component: ExerciseDemoStep },
    { id: 'ai-stories', title: 'AI Stories', description: 'Personalized reading content', icon: Brain, component: AIStoryDemoStep },
    { id: 'ai-exercises', title: 'AI Adventures', description: 'Interactive story choices', icon: Sparkles, component: AIExerciseDemoStep },
    { id: 'ai-assistant', title: 'AI Assistant', description: 'Your personal tutor', icon: MessageCircle, component: AIAssistantDemoStep },
    { id: 'complete', title: 'Complete', description: 'Ready to start learning', icon: Check, component: CompleteStep }
  ];

  const CurrentStepComponent = steps[currentStep]?.component;
  const progressPercentage = ((currentStep + 1) / steps.length) * 100;

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const skipToEnd = () => {
    setCurrentStep(steps.length - 1);
  };

  const StepIcon = steps[currentStep]?.icon;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={() => {}}>
        <DialogContent className="max-w-5xl w-[95vw] max-h-[90vh] p-0 flex flex-col" style={{ overflow: 'hidden' }}>
          {/* Header */}
          <div className="px-6 pt-6 pb-2 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                  {StepIcon && <StepIcon className="w-5 h-5 text-white" />}
                </div>
                <div>
                  <h1 className="text-xl font-bold">{steps[currentStep]?.title}</h1>
                  <p className="text-sm text-muted-foreground">
                    Step {currentStep + 1} of {steps.length}
                  </p>
                </div>
              </div>
              {/* Removed top-right Skip to avoid proximity to the close (X) control */}
              <div />
            </div>
          </div>

          {/* Progress bar */}
          <div className="px-6 pb-4 shrink-0">
            <Progress value={progressPercentage} className="h-2" />
          </div>

          {/* Content (single scroll region) */}
          <div className="flex-1 min-h-0 overflow-y-auto px-6">
            <div className="py-2">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={
                    currentStep === steps.length - 1
                      ? { opacity: 0, scale: 0.96, y: 20 }
                      : { opacity: 0, x: 24 }
                  }
                  animate={
                    currentStep === steps.length - 1
                      ? { opacity: 1, scale: 1, y: 0 }
                      : { opacity: 1, x: 0 }
                  }
                  exit={
                    currentStep === steps.length - 1
                      ? { opacity: 0, scale: 0.98, y: -12 }
                      : { opacity: 0, x: -20 }
                  }
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1] // easeOutCubic-like
                  }}
                  className="w-full"
                >
                  {CurrentStepComponent && <CurrentStepComponent />}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Footer */}
          {currentStep < steps.length - 1 && (
            <div className="px-6 py-4 border-t shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={prevStep}
                    disabled={currentStep === 0}
                    className="min-h-[44px] px-4"
                  >
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Previous
                  </Button>
                  {/* Move Skip tour to footer, left side next to Previous for safer placement */}
                  <Button
                    variant="ghost"
                    onClick={skipToEnd}
                    className="min-h-[44px] px-3"
                    aria-label="Skip tour"
                  >
                    Skip tour
                  </Button>
                </div>

                <div className="flex gap-2">
                  {steps.slice(0, -1).map((_, index) => (
                    <div
                      key={index}
                      className={cn(
                        "w-2 h-2 rounded-full transition-colors",
                        index === currentStep ? "bg-primary" : 
                        index < currentStep ? "bg-primary/50" : "bg-muted"
                      )}
                    />
                  ))}
                </div>

                <Button onClick={nextStep} className="min-h-[44px] px-4">
                  Next
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
