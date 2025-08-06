'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Lightbulb, LightbulbOff } from "lucide-react";
import { SentenceTranslationExercise } from "@/lib/types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  UniqueIdentifier,
  useDroppable,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor,
  closestCenter
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
  arrayMove
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface DraggableWord {
  id: UniqueIdentifier;
  word: string;
}

interface SentenceTranslationRendererProps {
  exercise: SentenceTranslationExercise;
  isWordBankEnabled: boolean;
  toggleWordBank: () => void;
  sentenceAnswerItems: DraggableWord[];
  availableBankItems: DraggableWord[];
  typedAnswer: string;
  setTypedAnswer: (value: string) => void;
  handleSentenceSubmit: (exercise: SentenceTranslationExercise) => void;
  handleBankItemClick: (itemId: UniqueIdentifier) => void;
  selectedAnswer: string | null;
  isCorrect: boolean | null;
  lives: number;
  typingBuffer: string;
  setSentenceAnswerItems: React.Dispatch<React.SetStateAction<DraggableWord[]>>;
  setAvailableBankItems: React.Dispatch<React.SetStateAction<DraggableWord[]>>;
}

// Droppable Area Component
function DroppableArea({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className="w-full">
      {children}
    </div>
  );
}

// Word Item Component
function WordItem({ 
  id, 
  word, 
  isDragging, 
  onClick, 
  highlightLength 
}: {
  id: UniqueIdentifier;
  word: string | undefined;
  isDragging?: boolean;
  onClick?: () => void;
  highlightLength?: number;
}) {
  if (!word) return null;

  return (
      <Button
        variant="outline"
        size="sm"
        className={cn(
          "shadow-sm bg-card/50 cursor-grab touch-none text-foreground",
          "h-8 sm:h-9 min-w-[50px] sm:min-w-[60px] px-2 sm:px-3 text-xs sm:text-sm",
          "transition-all duration-200 border-2 hover:scale-105",
          isDragging && "shadow-lg scale-110 z-50 opacity-90",
          onClick && !isDragging && "cursor-pointer border-accent-teal/30 hover:bg-accent-teal/5 hover:border-accent-teal/50 hover:shadow-accent-teal/20 hover:shadow-md",
          highlightLength && highlightLength > 0 && "border-accent-teal bg-accent-teal/10"
        )}
        onClick={onClick}
        disabled={isDragging}
      >
      {highlightLength && highlightLength > 0 ? (
        <>
          <span className="text-cyan-600">{word.substring(0, highlightLength)}</span>
          <span>{word.substring(highlightLength)}</span>
        </>
      ) : (
        <span>{word}</span>
      )}
    </Button>
  );
}

// Sortable Word Item
function SortableWordItem({ 
  id, 
  word, 
  onClick, 
  highlightLength,
  isInBank = false
}: {
  id: UniqueIdentifier;
  word: string;
  onClick?: () => void;
  highlightLength?: number;
  isInBank?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
    >
      <WordItem id={id} word={word} isDragging={isDragging} onClick={onClick} highlightLength={highlightLength} />
    </div>
  );
}

export const SentenceTranslationRenderer = React.memo((props: SentenceTranslationRendererProps) => {
  const {
    exercise,
    isWordBankEnabled,
    toggleWordBank,
    sentenceAnswerItems,
    availableBankItems,
    typedAnswer,
    setTypedAnswer,
    handleSentenceSubmit,
    handleBankItemClick,
    selectedAnswer,
    isCorrect,
    lives,
    typingBuffer,
    setSentenceAnswerItems,
    setAvailableBankItems
  } = props;

  const [activeId, setActiveId] = React.useState<UniqueIdentifier | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    const sourceContainer = sentenceAnswerItems.some(item => item.id === activeId) ? 'sentence' : 'bank';
    const destinationContainer = overId === 'sentence-droppable' || sentenceAnswerItems.some(item => item.id === overId) ? 'sentence' : 'bank';

    const activeItem = sourceContainer === 'sentence' 
      ? sentenceAnswerItems.find(item => item.id === activeId) 
      : availableBankItems.find(item => item.id === activeId);
    
    if (!activeItem) return;

    if (sourceContainer === destinationContainer) {
      if (sourceContainer === 'sentence') {
        const oldIndex = sentenceAnswerItems.findIndex(item => item.id === activeId);
        const newIndex = sentenceAnswerItems.findIndex(item => item.id === overId);
        if (oldIndex !== newIndex && newIndex !== -1) {
          setSentenceAnswerItems(items => arrayMove(items, oldIndex, newIndex));
        }
      } else {
        const oldIndex = availableBankItems.findIndex(item => item.id === activeId);
        const newIndex = availableBankItems.findIndex(item => item.id === overId);
        if (oldIndex !== newIndex && newIndex !== -1) {
          setAvailableBankItems(items => arrayMove(items, oldIndex, newIndex));
        }
      }
    } else {
      if (sourceContainer === 'sentence') {
        setSentenceAnswerItems(prev => prev.filter(item => item.id !== activeId));
        setAvailableBankItems(prev => {
          const overIndex = prev.findIndex(item => item.id === overId);
          const insertIndex = overIndex !== -1 ? overIndex : prev.length;
          return [...prev.slice(0, insertIndex), activeItem, ...prev.slice(insertIndex)];
        });
      } else {
        setAvailableBankItems(prev => prev.filter(item => item.id !== activeId));
        setSentenceAnswerItems(prev => {
          const overIndex = prev.findIndex(item => item.id === overId);
          const insertIndex = overIndex !== -1 ? overIndex : prev.length;
          return [...prev.slice(0, insertIndex), activeItem, ...prev.slice(insertIndex)];
        });
      }
    }
  };

  const findWordById = (id: UniqueIdentifier): string | undefined => {
    const itemInSentence = sentenceAnswerItems.find(item => item.id === id);
    if (itemInSentence) return itemInSentence.word;
    const itemInBank = availableBankItems.find(item => item.id === id);
    if (itemInBank) return itemInBank.word;
    return undefined;
  };

  const words = exercise.promptSentence.split(/(\s+)/);
  const labelText = exercise.direction === 'en-it' ? 'Translate into Italian:' : 'Translate into English:';

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col gap-4 sm:gap-6 items-center">
        {/* Prompt Sentence with Tooltips */}
        <div className="text-base sm:text-lg font-medium text-center my-3 sm:my-4 px-2 leading-relaxed">
          <TooltipProvider delayDuration={100}>
            {words.map((word, index) => {
              const cleanWord = word.replace(/[.,!?;:]$/, "");
              const translation = exercise.wordTranslations?.[cleanWord];

              if (/^\s+$/.test(word)) return <span key={index}>{word}</span>;
              if (translation) {
                return (
                  <Tooltip key={index}>
                    <TooltipTrigger asChild>
                      <span className="underline decoration-dashed decoration-sky-500 cursor-help">{word}</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs sm:text-sm">{translation}</p>
                    </TooltipContent>
                  </Tooltip>
                );
              }
              return <span key={index}>{word}</span>;
            })}
          </TooltipProvider>
        </div>

        {/* Conditional Rendering: DnD vs Input */}
        {isWordBankEnabled ? (
          <>
            {/* Sentence Construction Area */}
            <DroppableArea id="sentence-droppable">
              <div className="w-full max-w-xl mx-auto border-2 border-dashed border-accent-teal/30 rounded-lg p-3 sm:p-4 min-h-[60px] sm:min-h-[80px] bg-card/50 backdrop-blur flex flex-wrap gap-2 items-center justify-center shadow-inner">
                <SortableContext items={sentenceAnswerItems.map(item => item.id)} strategy={rectSortingStrategy}>
                  {sentenceAnswerItems.map(item => (
                    <SortableWordItem 
                      key={item.id} 
                      id={item.id} 
                      word={item.word}
                      onClick={() => {
                        // Move word back to bank when clicked
                        setSentenceAnswerItems(prev => prev.filter(i => i.id !== item.id));
                        setAvailableBankItems(prev => [...prev, item]);
                      }}
                    />
                  ))}
                </SortableContext>
                {sentenceAnswerItems.length === 0 && (
                  <span className="text-muted-foreground text-xs sm:text-sm">Drag words here to form the sentence</span>
                )}
              </div>
            </DroppableArea>

            {/* Word Bank Area */}
            <DroppableArea id="bank-droppable">
              <div className="mt-3 sm:mt-6 p-3 sm:p-4 border-t w-full">
                <div className="flex items-center justify-between mb-2 sm:mb-3">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                    Word Bank {typingBuffer && <span className="text-cyan-600">(typing: {typingBuffer})</span>}
                  </p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={toggleWordBank} 
                    className="text-muted-foreground text-xs sm:text-sm h-7 px-2"
                  >
                    <LightbulbOff className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                    Hide
                  </Button>
                </div>
                <div className="flex flex-wrap justify-center gap-2 min-h-[35px] sm:min-h-[50px]">
                  <SortableContext items={availableBankItems.map(item => item.id)} strategy={rectSortingStrategy}>
                    {availableBankItems.map(item => {
                      const lowerWord = item.word.toLowerCase();
                      const lowerBuffer = typingBuffer.toLowerCase();
                      const shouldHighlight = lowerBuffer.length > 0 && lowerWord.startsWith(lowerBuffer);
                      const highlightLen = shouldHighlight ? lowerBuffer.length : 0;

                      return (
                        <SortableWordItem
                          key={item.id}
                          id={item.id}
                          word={item.word}
                          onClick={() => handleBankItemClick(item.id)}
                          highlightLength={highlightLen}
                          isInBank={true}
                        />
                      );
                    })}
                  </SortableContext>
                </div>
              </div>
            </DroppableArea>
          </>
        ) : (
          <div className="w-full max-w-md">
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="sentence-input" className="text-xs sm:text-sm font-medium text-muted-foreground">
                {labelText}
              </Label>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={toggleWordBank} 
                className="text-muted-foreground text-xs sm:text-sm h-7 px-2"
              >
                <Lightbulb className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                Use Word Bank
              </Button>
            </div>
            <Input
              id="sentence-input"
              type="text"
              placeholder="Type your translation here..."
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && typedAnswer.trim() !== '' && selectedAnswer === null) {
                  e.preventDefault();
                  handleSentenceSubmit(exercise);
                }
              }}
              autoComplete="off"
              disabled={selectedAnswer !== null || lives <= 0}
              className={cn(
                "text-sm sm:text-base border-2 transition-all duration-200 bg-card/50",
                "focus:scale-[1.02] focus:shadow-md",
                !selectedAnswer && "border-accent-teal/30 focus:border-accent-teal focus:shadow-accent-teal/20",
                selectedAnswer && isCorrect === true && "border-accent-green focus-visible:ring-accent-green bg-accent-green/10",
                selectedAnswer && isCorrect === false && "border-destructive focus-visible:ring-destructive bg-destructive/10"
              )}
            />
          </div>
        )}

        {/* Check Answer Button */}
        <Button
          onClick={() => handleSentenceSubmit(exercise)}
          disabled={selectedAnswer !== null || lives <= 0 || (isWordBankEnabled ? sentenceAnswerItems.length === 0 : typedAnswer.trim() === '')}
          className="mt-3 sm:mt-4"
          size="sm"
        >
          Check Answer
        </Button>
      </div>

      {/* Drag Overlay */}
      <DragOverlay>
        {activeId ? (
          <WordItem id={activeId} word={findWordById(activeId)} isDragging />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
});

SentenceTranslationRenderer.displayName = 'SentenceTranslationRenderer';
