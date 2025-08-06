'use client';

import { useState } from 'react';
import { UserVocabulary, UpdateVocabularyParams } from '@/types/vocabulary';
import { MasteryBadge } from './mastery-badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Volume2, Calendar, Eye, Check, Edit2, Save, X, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface VocabularyDetailModalProps {
  word: UserVocabulary;
  onClose: () => void;
  onUpdate: (params: UpdateVocabularyParams) => void;
  onDelete: (id: string) => void;
}

export function VocabularyDetailModal({
  word,
  onClose,
  onUpdate,
  onDelete
}: VocabularyDetailModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [notes, setNotes] = useState(word.notes || '');
  const [tags, setTags] = useState(word.tags.join(', '));
  const [isPlaying, setIsPlaying] = useState(false);

  const playAudio = async () => {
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

  const handleSave = () => {
    const newTags = tags
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    onUpdate({
      id: word.id,
      notes: notes || undefined,
      tags: newTags
    });

    setIsEditing(false);
  };

  const handleCancel = () => {
    setNotes(word.notes || '');
    setTags(word.tags.join(', '));
    setIsEditing(false);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-2xl">{word.word}</DialogTitle>
              <DialogDescription className="text-lg mt-1">
                {word.translation}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              {word.audioUrl && (
                <Button
                  size="icon"
                  variant="outline"
                  onClick={playAudio}
                  disabled={isPlaying}
                >
                  <Volume2 className={cn("h-4 w-4", isPlaying && "animate-pulse")} />
                </Button>
              )}
              {!isEditing ? (
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
              ) : (
                <>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={handleSave}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={handleCancel}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Linguistic Details */}
          <div className="flex items-center gap-4 text-sm">
            {word.partOfSpeech && (
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded">
                {word.partOfSpeech}
              </span>
            )}
            {word.gender && (
              <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded">
                {word.gender}
              </span>
            )}
            {word.pronunciation && (
              <span className="text-muted-foreground italic">
                [{word.pronunciation}]
              </span>
            )}
          </div>

          {/* Mastery & Stats */}
          <div className="space-y-3">
            <MasteryBadge level={word.masteryLevel} size="lg" />
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Times Seen</p>
                <p className="font-semibold">{word.timesSeen}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Accuracy</p>
                <p className="font-semibold">{Math.round(word.confidenceScore * 100)}%</p>
              </div>
              <div>
                <p className="text-muted-foreground">Next Review</p>
                <p className="font-semibold">
                  {word.nextReviewAt
                    ? format(new Date(word.nextReviewAt), 'MMM d, yyyy')
                    : 'Not scheduled'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Added</p>
                <p className="font-semibold">
                  {format(new Date(word.createdAt), 'MMM d, yyyy')}
                </p>
              </div>
            </div>
          </div>

          {/* Notes Section */}
          <div className="space-y-2">
            <Label htmlFor="notes">Personal Notes</Label>
            {isEditing ? (
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add your notes about this word..."
                className="min-h-[100px]"
              />
            ) : (
              <div className="min-h-[100px] p-3 rounded-md border bg-muted/50">
                {word.notes || <span className="text-muted-foreground italic">No notes yet</span>}
              </div>
            )}
          </div>

          {/* Tags Section */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            {isEditing ? (
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Enter tags separated by commas..."
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                {word.tags.length > 0 ? (
                  word.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded text-sm"
                    >
                      {tag}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground italic">No tags</span>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-between pt-4 border-t">
            <Button
              variant="destructive"
              onClick={() => onDelete(word.id)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Word
            </Button>
            <Button onClick={onClose}>Close</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
