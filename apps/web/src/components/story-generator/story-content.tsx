import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button-el';
import { Card } from '@/components/ui/card-el';
import { Play, Pause, Volume2, Languages } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Story, StoryType } from './types';
import { useUserProgressStore } from '@/store/user-progress';

type SpeechProvider = 'openai' | 'lmnt' | 'elevenlabs';
type OpenAIVoice = 'nova' | 'alloy' | 'echo' | 'fable' | 'onyx' | 'shimmer';
type LMNTVoice = 'ava' | 'daniel' | 'maya';
type ElevenLabsVoice = 'rachel' | 'drew' | 'clyde' | 'paul' | 'domi' | 'dave' | 'fin' | 'sarah' | 'antoni';

interface StoryContentProps {
  story: Story;
  storyType: StoryType;
  showTranslations: boolean;
  speechProvider?: SpeechProvider;
  openaiVoice?: OpenAIVoice;
  lmntVoice?: LMNTVoice;
  elevenLabsVoice?: ElevenLabsVoice;
}

export function StoryContent({
  story,
  storyType,
  showTranslations,
  speechProvider = 'openai',
  openaiVoice = 'nova',
  lmntVoice = 'ava',
  elevenLabsVoice = 'rachel',
}: StoryContentProps) {
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [audioUrls, setAudioUrls] = useState<Record<number, string>>({});
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<Record<number, boolean>>({});
  const audioRefs = useRef<Record<number, HTMLAudioElement>>({});
  const { selectedLanguage } = useUserProgressStore();

  const generateAudio = async (text: string, language: string, provider: SpeechProvider, voice: string) => {
    try {
      const response = await fetch('/api/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          language,
          provider,
          voice,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate audio');
      }

      const data = await response.json();
      return data.audioUrl;
    } catch (error) {
      console.error('Error generating audio:', error);
      return null;
    }
  };

  const handleAudioPlay = async (index: number, text: string) => {
    try {
      // Stop any currently playing audio
      if (playingIndex !== null && audioRefs.current[playingIndex]) {
        audioRefs.current[playingIndex].pause();
        audioRefs.current[playingIndex].currentTime = 0;
      }

      // If clicking the same paragraph that's playing, stop it
      if (playingIndex === index) {
        setPlayingIndex(null);
        return;
      }

      // Check if we already have audio for this text
      if (audioUrls[index]) {
        const audio = audioRefs.current[index] || new Audio(audioUrls[index]);
        audioRefs.current[index] = audio;
        
        audio.onended = () => setPlayingIndex(null);
        audio.onpause = () => setPlayingIndex(null);
        
        setPlayingIndex(index);
        await audio.play();
        return;
      }

      // Generate new audio
      setIsGeneratingAudio(prev => ({ ...prev, [index]: true }));
      
      const voice = speechProvider === 'openai' ? openaiVoice : speechProvider === 'lmnt' ? lmntVoice : elevenLabsVoice;
      const audioUrl = await generateAudio(text, selectedLanguage || 'it', speechProvider, voice);

      if (audioUrl) {
        setAudioUrls(prev => ({ ...prev, [index]: audioUrl }));
        
        const audio = new Audio(audioUrl);
        audioRefs.current[index] = audio;
        
        audio.onended = () => setPlayingIndex(null);
        audio.onpause = () => setPlayingIndex(null);
        
        setPlayingIndex(index);
        await audio.play();
      }
    } catch (error) {
      console.error('Error playing audio:', error);
      setPlayingIndex(null);
    } finally {
      setIsGeneratingAudio(prev => ({ ...prev, [index]: false }));
    }
  };

  const renderParagraph = (text: string, index: number) => {
    const translation = story.translations?.[index];
    const isPlaying = playingIndex === index;
    const isGenerating = isGeneratingAudio[index];

    return (
      <Card 
        key={index} 
        className={cn(
          "p-4 transition-all duration-200 hover:shadow-md",
          storyType === 'dialog' && "border-l-4 border-l-primary/30"
        )}
      >
        <div className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleAudioPlay(index, text)}
            disabled={isGenerating}
            className="shrink-0 h-8 w-8 p-0 hover:bg-primary/10"
          >
            {isGenerating ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </Button>
          
          <div className="flex-1 space-y-2">
            <p className={cn(
              "text-base leading-relaxed",
              storyType === 'dialog' && "italic"
            )}>
              {text}
            </p>
            
            {showTranslations && translation && (
              <p className="text-sm text-muted-foreground border-l-2 border-muted pl-3">
                <Languages className="h-3 w-3 inline mr-1" />
                {translation}
              </p>
            )}
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Volume2 className="h-4 w-4" />
        <span>Click the play button to hear each paragraph</span>
      </div>
      
      <div className="space-y-3">
        {story.content.map((paragraph, index) => renderParagraph(paragraph, index))}
      </div>
    </div>
  );
}
