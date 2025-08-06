import { useState } from 'react';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { BookOpen, RefreshCw, ChevronRight, Languages, X, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Story, StoryTheme, Difficulty, StoryType } from './types';
import { getDifficultyColor } from './constants';
import { StoryContent } from './story-content';
import { useSavedContent } from '@/hooks/use-saved-content';
import { useUserProgressStore } from '@/store/user-progress';
import { generateAllAudioForStory } from '@/lib/audio-storage';
import { toast } from 'sonner';

type SpeechProvider = 'openai' | 'lmnt' | 'elevenlabs';
type OpenAIVoice = 'nova' | 'alloy' | 'echo' | 'fable' | 'onyx' | 'shimmer';
type LMNTVoice = 'ava' | 'daniel' | 'maya';
type ElevenLabsVoice = 'rachel' | 'drew' | 'clyde' | 'paul' | 'domi' | 'dave' | 'fin' | 'sarah' | 'antoni';

interface StoryWithContentIds extends Story {
  contentWithIds?: Array<{ text: string; contentId: string | null }>;
}

interface StoryDisplayProps {
  story: StoryWithContentIds;
  selectedTheme: StoryTheme;
  difficulty: Difficulty;
  storyType: StoryType;
  showTranslations: boolean;
  isTranslating: boolean;
  onToggleTranslations: () => void;
  onNewStory: () => void;
  onTakeQuiz: () => void;
  speechProvider?: SpeechProvider;
  openaiVoice?: OpenAIVoice;
  lmntVoice?: LMNTVoice;
  elevenLabsVoice?: ElevenLabsVoice;
}

export function StoryDisplay({
  story,
  selectedTheme,
  difficulty,
  storyType,
  showTranslations,
  isTranslating,
  onToggleTranslations,
  onNewStory,
  onTakeQuiz,
  speechProvider = 'openai',
  openaiVoice = 'nova',
  lmntVoice = 'ava',
  elevenLabsVoice = 'rachel',
}: StoryDisplayProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [audioGenerationProgress, setAudioGenerationProgress] = useState<{ current: number; total: number } | null>(null);
  const { saveContent } = useSavedContent();
  const { selectedLanguage, user } = useUserProgressStore();

  const handleSaveStory = async () => {
    if (isSaving || isSaved || !user?.id) return;
    
    setIsSaving(true);
    try {
      // Generate audio URLs if we have content IDs
      let audioUrls: (string | null)[] | undefined;
      
      if (story.contentWithIds && story.contentWithIds.length > 0) {
        const contentIds = story.contentWithIds.map(item => item.contentId);
        const storyId = Math.random().toString(36).substr(2, 9);
        
        const voice = speechProvider === 'openai' ? openaiVoice : 
                     speechProvider === 'lmnt' ? lmntVoice : 
                     elevenLabsVoice;
        
        toast.info('Generating audio files...');
        
        audioUrls = await generateAllAudioForStory({
          contentIds,
          userId: user.id,
          storyId,
          speechProvider,
          voice,
          onProgress: (current, total) => {
            setAudioGenerationProgress({ current, total });
          }
        });
        
        setAudioGenerationProgress(null);
      }
      
      // Create a story object with audio URLs
      const storyWithAudio = {
        ...story,
        audioUrls: audioUrls?.filter((url): url is string => url !== null) || []
      };
      
      await saveContent(
        'story',
        story.title,
        storyWithAudio,
        {
          theme: selectedTheme,
          difficulty,
          storyType,
          language: selectedLanguage,
          speechSettings: {
            provider: speechProvider,
            voice: speechProvider === 'openai' ? openaiVoice : 
                   speechProvider === 'lmnt' ? lmntVoice : 
                   elevenLabsVoice
          }
        },
        [selectedTheme.id, difficulty, storyType, selectedLanguage]
      );
      
      setIsSaved(true);
      toast.success('Story saved with audio!');
    } catch (error) {
      console.error('Failed to save story:', error);
      toast.error('Failed to save story');
    } finally {
      setIsSaving(false);
      setAudioGenerationProgress(null);
    }
  };
  return (
    <Card hover>
      <CardHeader className="pb-3 sm:pb-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base sm:text-xl break-words">{story.title}</CardTitle>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <Badge variant="secondary" className="rounded-full text-[10px] sm:text-xs px-2 py-0.5">
                {selectedTheme.title}
              </Badge>
              <Badge className={cn("rounded-full text-[10px] sm:text-xs px-2 py-0.5", getDifficultyColor(difficulty))}>
                {difficulty}
              </Badge>
            </div>
          </div>
          <div className="flex gap-1.5 sm:gap-2">
            <Button
              variant={isSaved ? "default" : "outline"}
              size="sm"
              onClick={handleSaveStory}
              disabled={isSaving || isSaved}
              className="h-8 px-2 sm:px-3 text-xs rounded-full"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  {audioGenerationProgress && (
                    <span className="ml-1 text-xs">
                      {audioGenerationProgress.current}/{audioGenerationProgress.total}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <Save className="h-3 w-3 sm:mr-1" />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onToggleTranslations}
              disabled={isTranslating}
              className="h-8 px-2 sm:px-3 text-xs rounded-full"
            >
              {isTranslating ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : showTranslations ? (
                <>
                  <X className="h-3 w-3 sm:mr-1" />
                  <span className="hidden sm:inline">Hide</span>
                </>
              ) : (
                <>
                  <Languages className="h-3 w-3 sm:mr-1" />
                  <span className="hidden sm:inline">Translate</span>
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onNewStory}
              className="h-8 px-2 sm:px-3 text-xs rounded-full"
            >
              <RefreshCw className="h-3 w-3 sm:mr-1" />
              <span className="hidden sm:inline">New</span>
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 sm:px-6 space-y-6">
        {/* Story Content */}
        <StoryContent 
          story={story} 
          storyType={storyType} 
          showTranslations={showTranslations}
          speechProvider={speechProvider}
          openaiVoice={openaiVoice}
          lmntVoice={lmntVoice}
          elevenLabsVoice={elevenLabsVoice}
        />

        {/* Vocabulary */}
        {story.vocabulary.length > 0 && (
          <div className="border-t pt-4">
            <h3 className="font-medium mb-3 flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Key Vocabulary
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {story.vocabulary.map((vocab, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2 rounded-xl bg-secondary/50"
                >
                  <span className="font-medium text-sm">{vocab.word}</span>
                  <span className="text-sm text-foreground/70">
                    {vocab.translation}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Take Quiz Button */}
        <div className="flex justify-center pt-4">
          <Button
            onClick={onTakeQuiz}
            size="lg"
            variant="default"
          >
            Take Quiz
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
