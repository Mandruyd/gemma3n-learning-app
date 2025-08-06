import { Button } from '@/components/ui/button-el';
import { StatefulButton } from '@/components/ui/stateful-button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card-el';
import { BookOpen, Sparkles, MessageSquare, ScrollText, Sliders, Clock, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StoryTheme, Difficulty, StoryType } from './types';
import { storyThemes, getDifficultyColor } from './constants';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface StorySetupProps {
  selectedTheme: StoryTheme;
  setSelectedTheme: (theme: StoryTheme) => void;
  difficulty: Difficulty;
  setDifficulty: (difficulty: Difficulty) => void;
  storyType: StoryType;
  setStoryType: (type: StoryType) => void;
  isGenerating: boolean;
  onGenerateStory: () => void;
  customTopic: string;
  setCustomTopic: (topic: string) => void;
  storyLength: 'short' | 'medium' | 'long';
  setStoryLength: (length: 'short' | 'medium' | 'long') => void;
  creativity: number;
  setCreativity: (creativity: number) => void;
}

export function StorySetup({
  selectedTheme,
  setSelectedTheme,
  difficulty,
  setDifficulty,
  storyType,
  setStoryType,
  isGenerating,
  onGenerateStory,
  customTopic,
  setCustomTopic,
  storyLength,
  setStoryLength,
  creativity,
  setCreativity,
}: StorySetupProps) {
  return (
    <div className="space-y-6">
      {/* Theme Selection */}
      <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
        <CardHeader>
          <CardTitle className="text-xl">Choose Your Story</CardTitle>
          <CardDescription>Select a theme or create your own</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Themes Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {storyThemes.map(theme => (
              <button
                key={theme.id}
                onClick={() => setSelectedTheme(theme)}
                className={cn(
                  'p-4 rounded-xl border-2 transition-all text-left hover:shadow-md',
                  selectedTheme.id === theme.id
                    ? 'border-accent-teal bg-accent-teal/10 text-foreground'
                    : 'border-border hover:border-border hover:bg-secondary/50 text-foreground'
                )}
              >
                <div className="text-2xl mb-2">{theme.icon}</div>
                <h3 className="font-medium text-sm text-foreground">{theme.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {theme.description}
                </p>
              </button>
            ))}
          </div>

          {/* Custom Topic Input */}
          {selectedTheme.id === 'custom' && (
            <div className="space-y-2">
              <Label htmlFor="custom-topic" className="text-sm font-medium">
                Enter Your Topic
              </Label>
              <Input
                id="custom-topic"
                type="text"
                placeholder="e.g., car racing, space travel, cooking pasta..."
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="w-full rounded-xl text-foreground"
              />
              <p className="text-xs text-muted-foreground">
                Be specific! The AI will create a story based on your topic.
              </p>
            </div>
          )}

          {/* Difficulty Selection */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">Difficulty Level</h3>
            <div className="flex gap-2">
              {(['beginner', 'intermediate', 'advanced'] as const).map(level => (
                <Button
                  key={level}
                  size="sm"
                  variant={difficulty === level ? 'default' : 'outline'}
                  onClick={() => setDifficulty(level)}
                  className={cn(
                    "rounded-full",
                    difficulty !== level && getDifficultyColor(level)
                  )}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Story Type Selection */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">Story Format</h3>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant={storyType === 'narrative' ? 'default' : 'outline'}
                onClick={() => setStoryType('narrative')}
                className="rounded-full"
              >
                <ScrollText className="h-4 w-4 mr-2" />
                Narrative
              </Button>
              <Button
                size="sm"
                variant={storyType === 'dialog' ? 'default' : 'outline'}
                onClick={() => setStoryType('dialog')}
                className="rounded-full"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Dialog
              </Button>
            </div>
          </div>

          {/* Advanced Options */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="advanced-options" className="border-muted">
              <AccordionTrigger className="text-sm font-medium hover:no-underline">
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4" />
                  Advanced Options
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-3">
                {/* Story Length */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <Label className="text-sm font-medium">Story Length</Label>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['short', 'medium', 'long'] as const).map(length => (
                      <Button
                        key={length}
                        size="sm"
                        variant={storyLength === length ? 'default' : 'outline'}
                        onClick={() => setStoryLength(length)}
                        className="rounded-full"
                      >
                        {length === 'short' && '2-3 paragraphs'}
                        {length === 'medium' && '3-4 paragraphs'}
                        {length === 'long' && '4-6 paragraphs'}
                      </Button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {storyType === 'dialog' 
                      ? storyLength === 'short' ? '4-6 exchanges' 
                        : storyLength === 'medium' ? '6-8 exchanges' 
                        : '8-12 exchanges'
                      : 'Controls the length of your story'}
                  </p>
                </div>

                {/* Creativity Level */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    <Label className="text-sm font-medium">Creativity Level</Label>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Conservative</span>
                      <span>Balanced</span>
                      <span>Creative</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      value={creativity}
                      onChange={(e) => setCreativity(Number(e.target.value))}
                      className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, hsl(var(--accent-teal)) 0%, hsl(var(--accent-teal)) ${creativity * 10}%, hsl(var(--muted)) ${creativity * 10}%, hsl(var(--muted)) 100%)`
                      }}
                    />
                    <p className="text-xs text-muted-foreground text-center">
                      {creativity <= 3 ? 'Predictable and educational' 
                        : creativity <= 7 ? 'Balanced mix of familiar and new' 
                        : 'Imaginative and surprising'}
                    </p>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* Generate Button */}
          <div className="flex justify-center pt-2">
            <StatefulButton
              onClick={onGenerateStory}
              disabled={selectedTheme.id === 'custom' && !customTopic.trim()}
              isLoading={isGenerating}
              loadingText="Generating..."
              icon={<Sparkles className="h-4 w-4" />}
            >
              Generate Story
            </StatefulButton>
          </div>
        </CardContent>
      </Card>

      {/* Tips */}
      <Card className="border-dashed">
        <CardContent className="p-6 text-center">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-accent-teal/10 mb-4">
            <BookOpen className="h-6 w-6 text-accent-teal" />
          </div>
          <h3 className="font-semibold mb-2 text-foreground">How it works</h3>
          <p className="text-sm text-muted-foreground">
            Choose a theme and difficulty level, then our AI will create a unique story
            just for you. Each story includes vocabulary help and comprehension questions!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
