"use client"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useDroppable, UniqueIdentifier } from '@dnd-kit/core'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

// --- DnD Helper Components ---

// DroppableArea component
export function DroppableArea({ id, children }: { id: string, children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id });

  return (
    <div ref={setNodeRef} className="w-full">
      {children}
    </div>
  );
}

// Simple component to render the word chip
export function WordItem({ id, word, isDragging, onClick, highlightLength }: {
  id: UniqueIdentifier,
  word: string | undefined,
  isDragging?: boolean,
  onClick?: () => void,
  highlightLength?: number
}) {
  if (!word) return null;

  const highlightStyle = "text-cyan-600"; // Cyan color, removed font-bold

  return (
    <Button
      variant="outline"
      size="sm"
      className={cn(
        "shadow-sm bg-background cursor-grab touch-none",
        "h-9 min-w-[60px] px-3 text-sm", // Explicit size for touch target consistency
        isDragging && "shadow-lg scale-105 z-50 opacity-90",
        onClick && !isDragging && "cursor-pointer hover:bg-accent"
      )}
      onClick={onClick}
      disabled={isDragging}
    >
      {highlightLength && highlightLength > 0 ? (
        <>
          <span className={highlightStyle}>{word.substring(0, highlightLength)}</span>
          <span>{word.substring(highlightLength)}</span>
        </>
      ) : (
        <span>{word}</span>
      )}
    </Button>
  );
}

// Sortable wrapper for the word chip
export function SortableWordItem({ id, word, onClick, highlightLength }: {
  id: UniqueIdentifier,
  word: string,
  onClick?: () => void,
  highlightLength?: number
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <WordItem id={id} word={word} isDragging={isDragging} onClick={onClick} highlightLength={highlightLength} />
    </div>
  );
}
