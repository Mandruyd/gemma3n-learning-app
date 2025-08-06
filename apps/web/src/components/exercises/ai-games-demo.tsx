'use client';

import { useState, lazy, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Search, ChefHat, Gamepad2, Loader2, Languages } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { AIStoryAdventureExercise as StoryType, AIDetectiveGameExercise as DetectiveType, AICookingChallengeExercise as CookingType } from '@/lib/types';

// Lazy load game components for better performance
const AIStoryAdventureExercise = lazy(() => import('./ai-story-adventure-exercise'));
const AIDetectiveGameExercise = lazy(() => import('./ai-detective-game-exercise'));
const AICookingChallengeExercise = lazy(() => import('./ai-cooking-challenge-exercise'));

type GameType = 'story' | 'detective' | 'cooking' | null;
type LanguageType = 'it' | 'es';

const translations = {
  it: {
    title: 'Giochi Interattivi AI',
    subtitle: 'Vivi l\'apprendimento linguistico immersivo attraverso giochi interattivi basati su AI',
    storyTitle: 'Avventura Storia',
    storyDesc: 'Intraprendi storie a scelta multipla dove le tue decisioni modellano la narrazione. Pratica il vocabolario e la comprensione della lettura esplorando scenari emozionanti.',
    detectiveTitle: 'Mistero Investigativo',
    detectiveDesc: 'Risolvi misteri intervistando sospetti AI e raccogliendo prove. Pratica la formazione di domande e le abilità conversazionali risolvendo casi.',
    cookingTitle: 'Sfida di Cucina',
    cookingDesc: 'Segui le istruzioni dello chef AI per cucinare piatti virtuali. Impara il vocabolario alimentare, i verbi imperativi e la terminologia culinaria attraverso la pratica.',
    startAdventure: 'Inizia Avventura',
    solveMystery: 'Risolvi Mistero',
    startCooking: 'Inizia a Cucinare',
    features: 'Caratteristiche:',
    howItWorks: 'Come Funziona',
    aiIntegration: 'Integrazione SDK AI',
    learningFeatures: 'Funzionalità di Apprendimento',
    selectLanguage: 'Seleziona Lingua',
    italian: 'Italiano',
    spanish: 'Spagnolo'
  },
  es: {
    title: 'Juegos Interactivos de IA',
    subtitle: 'Experimenta el aprendizaje de idiomas inmersivo a través de juegos interactivos impulsados por IA',
    storyTitle: 'Aventura de Historia',
    storyDesc: 'Embárcate en historias de elige tu propia aventura donde tus decisiones dan forma a la narrativa. Practica vocabulario y comprensión lectora mientras exploras escenarios emocionantes.',
    detectiveTitle: 'Misterio Detectivesco',
    detectiveDesc: 'Resuelve misterios entrevistando sospechosos de IA y recopilando evidencia. Practica la formación de preguntas y habilidades conversacionales mientras resuelves casos.',
    cookingTitle: 'Desafío de Cocina',
    cookingDesc: 'Sigue las instrucciones del chef de IA para cocinar platos virtuales. Aprende vocabulario de alimentos, verbos imperativos y terminología culinaria a través de la práctica.',
    startAdventure: 'Comenzar Aventura',
    solveMystery: 'Resolver Misterio',
    startCooking: 'Empezar a Cocinar',
    features: 'Características:',
    howItWorks: 'Cómo Funciona',
    aiIntegration: 'Integración SDK de IA',
    learningFeatures: 'Características de Aprendizaje',
    selectLanguage: 'Seleccionar Idioma',
    italian: 'Italiano',
    spanish: 'Español'
  }
};

const getSampleExercises = (language: LanguageType) => ({
  story: {
    id: 'story-demo',
    type: 'aiStoryAdventure' as const,
    question: language === 'it' ? 'Avventura Storia Interattiva' : 'Aventura de Historia Interactiva',
    targetLanguage: language,
    theme: language === 'it' ? 'mistero' : 'misterio',
    difficulty: 'intermediate' as const,
    minChoices: 3
  },
  detective: {
    id: 'detective-demo',
    type: 'aiDetectiveGame' as const,
    question: language === 'it' ? 'Risolvi il Mistero' : 'Resuelve el Misterio',
    targetLanguage: language,
    mysteryTheme: language === 'it' ? 'furto d\'arte' : 'robo de arte',
    difficulty: 'intermediate' as const,
    minInterviews: 2
  },
  cooking: {
    id: 'cooking-demo',
    type: 'aiCookingChallenge' as const,
    question: language === 'it' ? 'Sfida di Cucina' : 'Desafío de Cocina',
    targetLanguage: language,
    dishName: language === 'it' ? 'Pasta Carbonara' : 'Paella Valenciana',
    difficulty: 'beginner' as const,
    timeLimit: 10
  }
});

export default function AIGamesDemo() {
  const [currentGame, setCurrentGame] = useState<GameType>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageType>('it');
  
  const t = translations[selectedLanguage];
  const sampleExercises = getSampleExercises(selectedLanguage);

  const handleGameComplete = (correct: boolean) => {
    console.log('Game completed:', correct);
    setCurrentGame(null);
  };

  const handleSkip = () => {
    setCurrentGame(null);
  };

  if (currentGame) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Suspense
          fallback={
            <div className="flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          }
        >
          {currentGame === 'story' && (
            <AIStoryAdventureExercise
              exercise={sampleExercises.story}
              onComplete={handleGameComplete}
              onSkip={handleSkip}
            />
          )}
          {currentGame === 'detective' && (
            <AIDetectiveGameExercise
              exercise={sampleExercises.detective}
              onComplete={handleGameComplete}
              onSkip={handleSkip}
            />
          )}
          {currentGame === 'cooking' && (
            <AICookingChallengeExercise
              exercise={sampleExercises.cooking}
              onComplete={handleGameComplete}
              onSkip={handleSkip}
            />
          )}
        </Suspense>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto p-6">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Gamepad2 className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">{t.title}</h1>
        </div>
        <p className="text-muted-foreground mb-4">
          {t.subtitle}
        </p>
        
        {/* Language Selector */}
        <div className="flex items-center justify-center gap-2">
          <Languages className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedLanguage} onValueChange={(value: LanguageType) => setSelectedLanguage(value)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={t.selectLanguage} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="it">🇮🇹 {t.italian}</SelectItem>
              <SelectItem value="es">🇪🇸 {t.spanish}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Story Adventure Game */}
        <Card className="hover:shadow-lg transition-shadow cursor-pointer group flex flex-col h-full">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <BookOpen className="h-6 w-6 text-blue-500" />
              <CardTitle className="text-lg">{t.storyTitle}</CardTitle>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline">
                {selectedLanguage === 'it' ? 'Interattivo' : 'Interactivo'}
              </Badge>
              <Badge variant="secondary">
                {selectedLanguage === 'it' ? 'Narrazione' : 'Narración'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col flex-1">
            <p className="text-sm text-muted-foreground mb-4">
              {t.storyDesc}
            </p>
            <div className="space-y-2 mb-4 flex-1">
              <div className="text-xs">
                <strong>{t.features}</strong>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• {selectedLanguage === 'it' ? 'Trame generate dinamicamente dall\'AI' : 'Tramas generadas dinámicamente por IA'}</li>
                <li>• {selectedLanguage === 'it' ? 'Scelte di difficoltà multiple' : 'Múltiples opciones de dificultad'}</li>
                <li>• {selectedLanguage === 'it' ? 'Supporto narrazione audio' : 'Soporte de narración de audio'}</li>
                <li>• {selectedLanguage === 'it' ? 'Assistenza traduzione' : 'Asistencia de traducción'}</li>
                <li>• {selectedLanguage === 'it' ? 'Punteggio basato sulle scelte' : 'Puntuación basada en elecciones'}</li>
              </ul>
            </div>
            <Button 
              onClick={() => setCurrentGame('story')} 
              className="w-full group-hover:bg-primary/90 mt-auto"
            >
              {t.startAdventure}
            </Button>
          </CardContent>
        </Card>

        {/* Detective Game */}
        <Card className="hover:shadow-lg transition-shadow cursor-pointer group flex flex-col h-full">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <Search className="h-6 w-6 text-amber-500" />
              <CardTitle className="text-lg">{t.detectiveTitle}</CardTitle>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline">
                {selectedLanguage === 'it' ? 'Investigazione' : 'Investigación'}
              </Badge>
              <Badge variant="secondary">
                {selectedLanguage === 'it' ? 'Risoluzione Problemi' : 'Resolución de Problemas'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col flex-1">
            <p className="text-sm text-muted-foreground mb-4">
              {t.detectiveDesc}
            </p>
            <div className="space-y-2 mb-4 flex-1">
              <div className="text-xs">
                <strong>{t.features}</strong>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• {selectedLanguage === 'it' ? 'Casi misteriosi generati dall\'AI' : 'Casos misteriosos generados por IA'}</li>
                <li>• {selectedLanguage === 'it' ? 'Interviste interattive ai sospetti' : 'Entrevistas interactivas con sospechosos'}</li>
                <li>• {selectedLanguage === 'it' ? 'Sistema di raccolta prove' : 'Sistema de recolección de evidencia'}</li>
                <li>• {selectedLanguage === 'it' ? 'Sistema di suggerimenti' : 'Sistema de pistas'}</li>
                <li>• {selectedLanguage === 'it' ? 'Valutazione della soluzione' : 'Evaluación de la solución'}</li>
              </ul>
            </div>
            <Button 
              onClick={() => setCurrentGame('detective')} 
              className="w-full group-hover:bg-primary/90 mt-auto"
            >
              {t.solveMystery}
            </Button>
          </CardContent>
        </Card>

        {/* Cooking Challenge */}
        <Card className="hover:shadow-lg transition-shadow cursor-pointer group flex flex-col h-full">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <ChefHat className="h-6 w-6 text-green-500" />
              <CardTitle className="text-lg">{t.cookingTitle}</CardTitle>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline">
                {selectedLanguage === 'it' ? 'A Tempo' : 'Cronometrado'}
              </Badge>
              <Badge variant="secondary">
                {selectedLanguage === 'it' ? 'Istruzioni' : 'Instrucciones'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col flex-1">
            <p className="text-sm text-muted-foreground mb-4">
              {t.cookingDesc}
            </p>
            <div className="space-y-2 mb-4 flex-1">
              <div className="text-xs">
                <strong>{t.features}</strong>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• {selectedLanguage === 'it' ? 'Istruzioni di cucina passo-passo' : 'Instrucciones de cocina paso a paso'}</li>
                <li>• {selectedLanguage === 'it' ? 'Sistema di tracciamento ingredienti' : 'Sistema de seguimiento de ingredientes'}</li>
                <li>• {selectedLanguage === 'it' ? 'Sfide basate sul tempo' : 'Desafíos basados en tiempo'}</li>
                <li>• {selectedLanguage === 'it' ? 'Validazione delle azioni' : 'Validación de acciones'}</li>
                <li>• {selectedLanguage === 'it' ? 'Punteggio completamento ricetta' : 'Puntuación de finalización de receta'}</li>
              </ul>
            </div>
            <Button 
              onClick={() => setCurrentGame('cooking')} 
              className="w-full group-hover:bg-primary/90 mt-auto"
            >
              {t.startCooking}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Technical Implementation Info */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-lg">{t.howItWorks}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">{t.aiIntegration}</h4>
              <p className="text-sm text-muted-foreground mb-4">
                {selectedLanguage === 'it' 
                  ? 'Questi giochi sfruttano l\'architettura SDK AI esistente con provider Google Gemini e OpenAI:'
                  : 'Estos juegos aprovechan la arquitectura SDK de IA existente con proveedores Google Gemini y OpenAI:'}
              </p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• <code>generateText</code> {selectedLanguage === 'it' ? 'per creazione contenuti dinamici' : 'para creación de contenido dinámico'}</li>
                <li>• <code>generateObject</code> {selectedLanguage === 'it' ? 'per risposte strutturate' : 'para respuestas estructuradas'}</li>
                <li>• {selectedLanguage === 'it' ? 'Route API lato server per chiamate AI sicure' : 'Rutas API del lado del servidor para llamadas AI seguras'}</li>
                <li>• {selectedLanguage === 'it' ? 'Servizio lato client per integrazione fluida' : 'Servicio del lado del cliente para integración fluida'}</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">{t.learningFeatures}</h4>
              <p className="text-sm text-muted-foreground mb-4">
                {selectedLanguage === 'it' 
                  ? 'Ogni gioco incorpora tecniche di apprendimento linguistico comprovate:'
                  : 'Cada juego incorpora técnicas probadas de aprendizaje de idiomas:'}
              </p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• {selectedLanguage === 'it' ? 'Apprendimento vocabolario contestuale' : 'Aprendizaje de vocabulario contextual'}</li>
                <li>• {selectedLanguage === 'it' ? 'Pratica conversazione interattiva' : 'Práctica de conversación interactiva'}</li>
                <li>• {selectedLanguage === 'it' ? 'Feedback e suggerimenti in tempo reale' : 'Retroalimentación y pistas en tiempo real'}</li>
                <li>• {selectedLanguage === 'it' ? 'Scala di difficoltà progressiva' : 'Escala de dificultad progresiva'}</li>
                <li>• {selectedLanguage === 'it' ? 'Supporto pronuncia audio' : 'Soporte de pronunciación de audio'}</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
