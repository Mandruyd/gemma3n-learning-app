'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UserVocabulary } from '@/types/vocabulary';
import { MasteryBadge } from './mastery-badge';
import { Clock, Volume2, Trash2, Edit, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';

interface VocabularyCardProps {
  word: UserVocabulary;
  onDelete?: (id: string) => void;
  onEdit?: (word: UserVocabulary) => void;
  onClick?: (word: UserVocabulary) => void;
  isDeleting?: boolean;
}

export function VocabularyCard({ 
  word, 
  onDelete, 
  onEdit,
  onClick,
  isDeleting = false 
}: VocabularyCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const isDueForReview = word.nextReviewAt && new Date(word.nextReviewAt) <= new Date();

  const playAudio = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!word.audioUrl || isPlaying) return;

    setIsPlaying(true);
    const audio = new Audio(word.audioUrl);
    audio.onended = () => setIsPlaying(false);
    audio.onerror = () => setIsPlaying(false);
    
    try {
      await audio.play();
    } catch (error) {
      console.error('Error playing audio:', error);
      setIsPlaying(false);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete && !isDeleting) {
      onDelete(word.id);
    }
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEdit) {
      onEdit(word);
    }
  };

  return (
    <Card 
      className={cn(
        "group relative overflow-hidden transition-all duration-200 hover:shadow-lg cursor-pointer",
        isDueForReview && "ring-2 ring-amber-500 ring-offset-2"
      )}
      onClick={() => onClick?.(word)}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold">{word.word}</h3>
              {word.gender && (
                <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded">
                  {word.gender}
                </span>
              )}
              {word.partOfSpeech && (
                <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded">
                  {word.partOfSpeech}
                </span>
              )}
            </div>
            <p className="text-muted-foreground">{word.translation}</p>
          </div>
          
          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {word.audioUrl && (
              <Button
                size="icon"
                variant="ghost"
                onClick={playAudio}
                disabled={isPlaying}
                className="h-8 w-8"
              >
                <Volume2 className={cn("h-4 w-4", isPlaying && "animate-pulse")} />
              </Button>
            )}
            {onEdit && (
              <Button
                size="icon"
                variant="ghost"
                onClick={handleEdit}
                className="h-8 w-8"
              >
                <Edit className="h-4 w-4" />
              </Button>
            )}
            {onDelete && (
              <Button
                size="icon"
                variant="ghost"
                onClick={handleDelete}
                disabled={isDeleting}
                className="h-8 w-8 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <MasteryBadge level={word.masteryLevel} size="sm" />
          
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>Seen {word.timesSeen}x</span>
              <span>{Math.round(word.confidenceScore * 100)}% accuracy</span>
            </div>
            
            {isDueForReview && (
              <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Clock className="h-3 w-3" />
                <span>Review due</span>
              </div>
            )}
          </div>

          {word.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {word.tags.map((tag, i) => (
                <span
                  key={i}
                  className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {onClick && (
          <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        )}
      </CardContent>
    </Card>
  );
}
