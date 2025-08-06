import { UniqueIdentifier } from '@dnd-kit/core';
import { v4 as uuidv4 } from 'uuid';
import { shuffleArray, formatTime, normalizeString } from '@repo/utils';

// Re-export shared utilities for backward compatibility
export { shuffleArray, formatTime, normalizeString };

// Types for DnD
export interface DraggableWord {
  id: UniqueIdentifier;
  word: string;
}

// Create draggable words from text
export const createDraggableWords = (text: string): DraggableWord[] => {
  const words = text.split(' ').filter(Boolean);
  return words.map(word => ({ id: uuidv4(), word }));
};

// Render highlighted explanation with keywords
export const renderHighlightedExplanation = (text: string) => {
  const parts = text.split(/(".*?"|'.*?'|\b\w+\b)/g);
  
  return parts.map((part, index) => {
    // Check if this part is quoted
    if ((part.startsWith('"') && part.endsWith('"')) || (part.startsWith("'") && part.endsWith("'"))) {
      const content = part.slice(1, -1);
      return (
        <span key={index} className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-1 rounded">
          "{content}"
        </span>
      );
    }
    
    // Keywords that indicate correctness/incorrectness
    const correctKeywords = ['correct', 'right', 'accurate', 'proper', 'yes'];
    const incorrectKeywords = ['incorrect', 'wrong', 'mistake', 'error', 'no'];
    const explanationKeywords = ['means', 'translates', 'because', 'since', 'refers', 'indicates'];
    
    // Common Italian words
    const italianWords = ['il', 'la', 'lo', 'gli', 'le', 'un', 'una', 'è', 'sono', 'di', 'da', 'per', 'con', 
                          'che', 'non', 'si', 'come', 'quando', 'dove', 'perché', 'questo', 'quello',
                          'menù', 'cameriere', 'ristorante', 'cibo', 'acqua', 'vino', 'pane', 'pasta'];
    
    // Common Spanish words
    const spanishWords = ['el', 'la', 'los', 'las', 'un', 'una', 'es', 'son', 'de', 'por', 'para', 'con',
                          'que', 'no', 'se', 'como', 'cuando', 'donde', 'porque', 'este', 'ese',
                          'menú', 'camarero', 'restaurante', 'comida', 'agua', 'vino', 'pan', 'paella'];
    
    const lowerWord = part.toLowerCase().trim();
    
    // Apply different styles based on word type
    if (correctKeywords.includes(lowerWord)) {
      return <span key={index} className="font-bold text-green-600 dark:text-green-400">{part}</span>;
    } else if (incorrectKeywords.includes(lowerWord)) {
      return <span key={index} className="font-bold text-red-600 dark:text-red-400">{part}</span>;
    } else if (explanationKeywords.includes(lowerWord)) {
      return <span key={index} className="font-semibold text-purple-600 dark:text-purple-400">{part}</span>;
    } else if (italianWords.includes(lowerWord) || spanishWords.includes(lowerWord)) {
      return (
        <span key={index} className="font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20 px-0.5 rounded">
          {part}
        </span>
      );
    }
    
    // Check for special characters
    if (/[àèéìòùáéíóúñ]/i.test(part)) {
      return (
        <span key={index} className="font-medium text-indigo-600 dark:text-indigo-400">
          {part}
        </span>
      );
    }
    
    return <span key={index}>{part}</span>;
  });
};

// Time extension config
export const TIME_EXTENSION_SECONDS = 30;
export const TIME_EXTENSION_COST = 5; // Gems
