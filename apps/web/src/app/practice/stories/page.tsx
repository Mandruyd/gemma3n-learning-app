'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button-el';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, BookOpen, Settings2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserProgressStore } from '@/store/user-progress';
import { useSettingsStore } from '@/store/settings';
import { aiServiceClient } from '@/lib/ai-service-client';
import { getLanguageDisplayName, getBasicVocabulary } from '@/lib/language-utils';
import {
  Story,
  StoryTheme,
  Difficulty,
  StoryType,
  storyThemes,
  StorySetup,
  StoryDisplay,
  StoryQuiz,
} from '@/components/story-generator';
import { z } from 'zod';

// Zod schema for AI-generated stories
const StoryVocabularySchema = z.object({
  word: z.string().describe('The word in the target language'),
  translation: z.string().describe('English translation of the word')
});

const StoryQuestionSchema = z.object({
  question: z.string().describe('Comprehension question about the story written in English language only - NOT in the target language'),
  options: z.array(z.string()).length(4).describe('Four multiple choice options written in English language only - NOT in the target language'),
  correct: z.number().min(0).max(3).describe('Index of the correct answer (0-3)')
});

const StoryGenerationSchema = z.object({
  title: z.string().describe('Title of the story in the target language'),
  content: z.array(z.string()).describe('Array of paragraphs or dialog lines written entirely in the target language'),
  vocabulary: z.array(StoryVocabularySchema).min(5).max(8).describe('5-8 key vocabulary words from the story with English translations'),
  questions: z.array(StoryQuestionSchema).length(3).describe('Exactly 3 comprehension questions about the story content - questions and options must be in English language only')
});

// Zod schema for translations
const TranslationResponseSchema = z.object({
  translations: z.array(z.string()).describe('Array of translated paragraphs in English, maintaining same order')
});

import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type OpenAIVoice, type LMNTVoice, type ElevenLabsVoice } from '@/lib/speech-service';

export default function StoryGeneratorPage() {
  const { selectedLanguage } = useUserProgressStore();
  const { 
    speechProvider, 
    openaiVoice, 
    lmntVoice,
    elevenLabsVoice,
    aiProvider,
    selectedModel,
    setSpeechProvider,
    setOpenaiVoice,
    setLmntVoice,
    setElevenLabsVoice,
    setAIProvider
  } = useSettingsStore();
  
  const [selectedTheme, setSelectedTheme] = useState<StoryTheme>(storyThemes[0]);
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [storyType, setStoryType] = useState<StoryType>('narrative');
  const [story, setStory] = useState<Story | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [showTranslations, setShowTranslations] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [customTopic, setCustomTopic] = useState('');
  const [storyLength, setStoryLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [creativity, setCreativity] = useState(5);
  
  const targetLang = getLanguageDisplayName(selectedLanguage);

  const generateStory = async () => {
    setIsGenerating(true);
    setStory(null);
    setShowQuiz(false);
    setQuizAnswers([]);
    setShowResults(false);
    setShowTranslations(false);
    
    try {
      const topic = selectedTheme.id === 'custom' && customTopic 
        ? customTopic 
        : selectedTheme.title;
      
      // Determine story parameters based on settings
      const paragraphCount = storyLength === 'short' ? '2-3' : storyLength === 'medium' ? '3-4' : '4-6';
      const exchangeCount = storyLength === 'short' ? '4-6' : storyLength === 'medium' ? '6-8' : '8-12';
      const creativityDescription = creativity <= 3 ? 'straightforward and predictable' 
        : creativity <= 7 ? 'engaging with some creative elements' 
        : 'highly creative and imaginative';
      
      const prompt = storyType === 'dialog' 
        ? `Create a ${difficulty} level conversation dialog about ${topic} entirely in ${targetLang}.

IMPORTANT LANGUAGE INSTRUCTIONS:
- Write ALL dialog content in ${targetLang} language ONLY
- Write ALL questions and answer options in ENGLISH ONLY
- Do NOT translate questions into ${targetLang}

The dialog should:
1. Be appropriate for ${difficulty} language learners
2. Be ${creativityDescription} while remaining culturally relevant
3. Have ${exchangeCount} exchanges between 2-3 characters
4. Include 5-8 key vocabulary words with English translations
5. Have 3 comprehension questions with multiple choice answers written in ENGLISH
6. Questions must test understanding of the ${targetLang} dialog content
7. All questions and options must be in English for accessibility

Format each line as "Character Name: their dialogue"
For example: "Maria: Ciao! Come stai?"

REMEMBER: Dialog in ${targetLang}, Questions in English!`
        : `Create a ${difficulty} level story about ${topic} entirely in ${targetLang}.

IMPORTANT LANGUAGE INSTRUCTIONS:
- Write ALL story content in ${targetLang} language ONLY
- Write ALL questions and answer options in ENGLISH ONLY
- Do NOT translate questions into ${targetLang}

The story should:
1. Be appropriate for ${difficulty} language learners
2. Be ${creativityDescription} while remaining culturally relevant
3. Be split into ${paragraphCount} short paragraphs
4. Include 5-8 key vocabulary words with English translations
5. Have 3 comprehension questions with multiple choice answers written in ENGLISH
6. Questions must test understanding of the ${targetLang} story content
7. All questions and options must be in English for accessibility

REMEMBER: Story in ${targetLang}, Questions in English!`;

      // Calculate temperature based on creativity (0-10 maps to 0.3-0.9)
      const temperature = 0.3 + (creativity / 10) * 0.6;
      
      // Calculate max tokens based on story length
      const maxTokens = storyLength === 'long' ? 1200 : storyLength === 'medium' ? 1000 : 800;
      
      // Use structured generation with Zod schema
      const storyData = await aiServiceClient.generateWithSchema(prompt, StoryGenerationSchema, {
        temperature,
        max_tokens: maxTokens
      });

      // Store story content in Redis and get content IDs
      try {
        const contentResponse = await fetch('/api/stories/content', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            story: storyData,
            language: selectedLanguage
          }),
        });
        
        if (contentResponse.ok) {
          const { storyWithContentIds } = await contentResponse.json();
          setStory(storyWithContentIds);
        } else {
          // If content storage fails, still show the story but without TTS
          console.error('Failed to store story content');
          setStory(storyData);
        }
      } catch (contentError) {
        console.error('Error storing story content:', contentError);
        setStory(storyData);
      }
    } catch (error) {
      console.error('Error generating story:', error);
      // Create a proper fallback story
      const vocab = getBasicVocabulary(selectedLanguage);
      const fallbackContent = {
        it: {
          content: [
            `C'era una volta una persona che amava ${selectedTheme.title.toLowerCase()}. Un giorno, ha deciso di iniziare una nuova avventura...`,
            `Durante il viaggio, ha scoperto molte cose interessanti e ha imparato nuove parole.`,
            `Alla fine, è tornato a casa con bellissimi ricordi e nuove conoscenze.`
          ],
          vocabulary: [
            { word: 'avventura', translation: 'adventure' },
            { word: 'viaggio', translation: 'journey' },
            { word: 'scoprire', translation: 'to discover' },
            { word: 'imparare', translation: 'to learn' },
            { word: 'ricordi', translation: 'memories' }
          ],
          questions: [
            {
              question: 'What did the person in the story love?',
              options: [selectedTheme.title, 'Sleeping', 'Eating', 'Running'],
              correct: 0
            },
            {
              question: 'What did they do during the journey?',
              options: ['Slept', 'Discovered interesting things', 'Cooked', 'Drove'],
              correct: 1
            },
            {
              question: 'How did they return home?',
              options: ['Sad', 'Angry', 'With beautiful memories', 'Tired'],
              correct: 2
            }
          ]
        },
        es: {
          content: [
            `Había una vez una persona que amaba ${selectedTheme.title.toLowerCase()}. Un día, decidió comenzar una nueva aventura...`,
            `Durante el viaje, descubrió muchas cosas interesantes y aprendió nuevas palabras.`,
            `Al final, regresó a casa con hermosos recuerdos y nuevos conocimientos.`
          ],
          vocabulary: [
            { word: 'aventura', translation: 'adventure' },
            { word: 'viaje', translation: 'journey' },
            { word: 'descubrir', translation: 'to discover' },
            { word: 'aprender', translation: 'to learn' },
            { word: 'recuerdos', translation: 'memories' }
          ],
          questions: [
            {
              question: 'What did the person in the story love?',
              options: [selectedTheme.title, 'Sleeping', 'Eating', 'Running'],
              correct: 0
            },
            {
              question: 'What did they do during the journey?',
              options: ['Slept', 'Discovered interesting things', 'Cooked', 'Drove'],
              correct: 1
            },
            {
              question: 'How did they return home?',
              options: ['Sad', 'Angry', 'With beautiful memories', 'Tired'],
              correct: 2
            }
          ]
        }
      };

      const langContent = fallbackContent[selectedLanguage as keyof typeof fallbackContent] || fallbackContent.it;
      const fallbackStory: Story = {
        title: `${selectedTheme.title} Adventure`,
        content: langContent.content,
        vocabulary: langContent.vocabulary,
        questions: langContent.questions
      };
      setStory(fallbackStory);
    } finally {
      setIsGenerating(false);
    }
  };

  const fetchTranslations = async () => {
    if (!story || story.translations) return;
    
    setIsTranslating(true);
    try {
      const prompt = `Translate the following ${targetLang} text sections to English. Maintain the same structure and provide one English translation for each section.

Sections to translate:
${story.content.map((paragraph, index) => `${index + 1}. ${paragraph}`).join('\n')}

Provide accurate, natural English translations while preserving the meaning and tone of the original text.`;

      // Use structured generation for translations
      const result = await aiServiceClient.generateWithSchema(prompt, TranslationResponseSchema, {
        temperature: 0.3,
        max_tokens: 600
      });

      setStory({ ...story, translations: result.translations });
    } catch (error) {
      console.error('Error fetching translations:', error);
      // Fallback to simple translation if structured output fails
      try {
        const paragraphs = story.content.join('\n\n');
        const fallbackPrompt = `Translate the following ${targetLang} paragraphs to English, maintaining the same paragraph breaks:

${paragraphs}

Provide only the English translations, separated by double line breaks.`;

        const response = await aiServiceClient.generate(fallbackPrompt, {
          temperature: 0.3,
          max_tokens: 500
        });

        const translations = response.split('\n\n').filter(t => t.trim());
        setStory({ ...story, translations });
      } catch (fallbackError) {
        console.error('Fallback translation also failed:', fallbackError);
      }
    } finally {
      setIsTranslating(false);
    }
  };

  const toggleTranslations = async () => {
    if (!showTranslations && !story?.translations) {
      await fetchTranslations();
    }
    setShowTranslations(!showTranslations);
  };

  const handleQuizAnswer = (questionIndex: number, answerIndex: number) => {
    const newAnswers = [...quizAnswers];
    newAnswers[questionIndex] = answerIndex;
    setQuizAnswers(newAnswers);
  };

  const handleReadAgain = () => {
    setShowQuiz(false);
    setShowResults(false);
    setQuizAnswers([]);
  };

  const handleNewStory = () => {
    setStory(null);
    setShowTranslations(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/practice">
              <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:h-9 sm:w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">AI Story Generator</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                Custom {targetLang} stories for your level
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {story && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:h-9 sm:w-9">
                    <Settings2 className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel>Settings</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  
                  <div className="p-2 space-y-4">
                    {/* AI Provider Selection */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium">AI Provider</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant={aiProvider === 'google' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setAIProvider('google')}
                        >
                          Google
                        </Button>
                        <Button
                          variant={aiProvider === 'openai' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setAIProvider('openai')}
                        >
                          OpenAI
                        </Button>
                      </div>
                    </div>

                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Speech Settings</DropdownMenuLabel>

                    {/* Provider Selection */}
                    <div className="space-y-2">
                      <Label className="text-xs">Provider</Label>
                      <div className="grid grid-cols-3 gap-2">
                        <Button
                          variant={speechProvider === 'openai' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSpeechProvider('openai')}
                        >
                          OpenAI
                        </Button>
                        <Button
                          variant={speechProvider === 'lmnt' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSpeechProvider('lmnt')}
                        >
                          LMNT
                        </Button>
                        <Button
                          variant={speechProvider === 'elevenlabs' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSpeechProvider('elevenlabs')}
                        >
                          11Labs
                        </Button>
                      </div>
                    </div>
                    
                    {/* Voice Selection */}
                    {speechProvider === 'openai' && (
                      <div className="space-y-2">
                        <Label className="text-xs">OpenAI Voice</Label>
                        <Select value={openaiVoice} onValueChange={(value) => setOpenaiVoice(value as OpenAIVoice)}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="alloy">Alloy</SelectItem>
                            <SelectItem value="echo">Echo</SelectItem>
                            <SelectItem value="fable">Fable</SelectItem>
                            <SelectItem value="onyx">Onyx</SelectItem>
                            <SelectItem value="nova">Nova</SelectItem>
                            <SelectItem value="shimmer">Shimmer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    
                    {speechProvider === 'lmnt' && (
                      <div className="space-y-2">
                        <Label className="text-xs">LMNT Voice</Label>
                        <Select value={lmntVoice} onValueChange={(value) => setLmntVoice(value as LMNTVoice)}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ava">Ava</SelectItem>
                            <SelectItem value="morgan">Morgan</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    
                    {speechProvider === 'elevenlabs' && (
                      <div className="space-y-2">
                        <Label className="text-xs">ElevenLabs Voice</Label>
                        <Select value={elevenLabsVoice} onValueChange={(value) => setElevenLabsVoice(value as ElevenLabsVoice)}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectLabel>Female Voices</SelectLabel>
                              <SelectItem value="rachel">Rachel</SelectItem>
                              <SelectItem value="domi">Domi</SelectItem>
                              <SelectItem value="bella">Bella</SelectItem>
                              <SelectItem value="emily">Emily</SelectItem>
                              <SelectItem value="elli">Elli</SelectItem>
                              <SelectItem value="dorothy">Dorothy</SelectItem>
                              <SelectItem value="charlotte">Charlotte</SelectItem>
                              <SelectItem value="matilda">Matilda</SelectItem>
                              <SelectItem value="gigi">Gigi</SelectItem>
                              <SelectItem value="freya">Freya</SelectItem>
                              <SelectItem value="grace">Grace</SelectItem>
                              <SelectItem value="lily">Lily</SelectItem>
                              <SelectItem value="serena">Serena</SelectItem>
                              <SelectItem value="nicole">Nicole</SelectItem>
                              <SelectItem value="jessie">Jessie</SelectItem>
                              <SelectItem value="glinda">Glinda</SelectItem>
                              <SelectItem value="mimi">Mimi</SelectItem>
                            </SelectGroup>
                            <SelectGroup>
                              <SelectLabel>Male Voices</SelectLabel>
                              <SelectItem value="clyde">Clyde</SelectItem>
                              <SelectItem value="dave">Dave</SelectItem>
                              <SelectItem value="fin">Fin</SelectItem>
                              <SelectItem value="antoni">Antoni</SelectItem>
                              <SelectItem value="thomas">Thomas</SelectItem>
                              <SelectItem value="charlie">Charlie</SelectItem>
                              <SelectItem value="callum">Callum</SelectItem>
                              <SelectItem value="patrick">Patrick</SelectItem>
                              <SelectItem value="harry">Harry</SelectItem>
                              <SelectItem value="liam">Liam</SelectItem>
                              <SelectItem value="josh">Josh</SelectItem>
                              <SelectItem value="arnold">Arnold</SelectItem>
                              <SelectItem value="matthew">Matthew</SelectItem>
                              <SelectItem value="james">James</SelectItem>
                              <SelectItem value="joseph">Joseph</SelectItem>
                              <SelectItem value="jeremy">Jeremy</SelectItem>
                              <SelectItem value="michael">Michael</SelectItem>
                              <SelectItem value="ethan">Ethan</SelectItem>
                              <SelectItem value="daniel">Daniel</SelectItem>
                              <SelectItem value="adam">Adam</SelectItem>
                              <SelectItem value="ryan">Ryan</SelectItem>
                              <SelectItem value="sam">Sam</SelectItem>
                              <SelectItem value="giovanni">Giovanni</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
              <BookOpen className="h-3 w-3" />
              Interactive Stories
            </Badge>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-4xl">
        {!story ? (
          <StorySetup
            selectedTheme={selectedTheme}
            setSelectedTheme={setSelectedTheme}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            storyType={storyType}
            setStoryType={setStoryType}
            isGenerating={isGenerating}
            onGenerateStory={generateStory}
            customTopic={customTopic}
            setCustomTopic={setCustomTopic}
            storyLength={storyLength}
            setStoryLength={setStoryLength}
            creativity={creativity}
            setCreativity={setCreativity}
          />
        ) : (
          <div className="space-y-6">
            {/* Story Display */}
            <AnimatePresence mode="wait">
              {!showQuiz ? (
                <motion.div
                  key="story"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <StoryDisplay
                    story={story}
                    selectedTheme={selectedTheme}
                    difficulty={difficulty}
                    storyType={storyType}
                    showTranslations={showTranslations}
                    isTranslating={isTranslating}
                    onToggleTranslations={toggleTranslations}
                    onNewStory={handleNewStory}
                    onTakeQuiz={() => setShowQuiz(true)}
                    speechProvider={speechProvider}
                    openaiVoice={openaiVoice}
                    lmntVoice={lmntVoice}
                    elevenLabsVoice={elevenLabsVoice}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="quiz"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <StoryQuiz
                    story={story}
                    quizAnswers={quizAnswers}
                    showResults={showResults}
                    onAnswerSelect={handleQuizAnswer}
                    onCheckAnswers={() => setShowResults(true)}
                    onReadAgain={handleReadAgain}
                    onNewStory={handleNewStory}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
