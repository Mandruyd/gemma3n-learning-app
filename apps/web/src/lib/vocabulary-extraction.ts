import { Exercise } from '@/lib/types';

interface ExtractedVocabulary {
  word: string;
  translation: string;
  partOfSpeech?: string;
  gender?: string;
  exampleSentence?: string;
}

// Helper to extract vocabulary from a lesson's exercises
export function extractVocabularyFromExercises(exercises: Exercise[], languageCode: string): ExtractedVocabulary[] {
  const vocabularyMap = new Map<string, ExtractedVocabulary>();

  exercises.forEach(exercise => {
    switch (exercise.type) {
      case 'translation':
        // Extract from the question (which usually contains the word to translate)
        const translationParts = exercise.question.match(/['""](.+?)['""]|Translate:\s*(.+?)$/i);
        const wordToTranslate = translationParts?.[1] || translationParts?.[2];
        if (wordToTranslate && exercise.correctAnswer) {
          vocabularyMap.set(wordToTranslate.toLowerCase(), {
            word: wordToTranslate.trim(),
            translation: exercise.correctAnswer,
            exampleSentence: exercise.question
          });
        }
        break;

      case 'sentenceTranslation':
        // Extract from word translations if available
        if (exercise.wordTranslations) {
          Object.entries(exercise.wordTranslations).forEach(([word, translation]) => {
            if (typeof translation === 'string' && translation.length > 0) {
              vocabularyMap.set(word.toLowerCase(), {
                word,
                translation,
                exampleSentence: exercise.promptSentence
              });
            }
          });
        }
        break;

      case 'fillInBlanks':
        // Extract from correct blanks - try to pair with prompt
        if (exercise.correctBlanks && exercise.promptEnglish) {
          // This is a simplified approach - ideally we'd have translations
          exercise.correctBlanks.forEach((word) => {
            if (word && word.length > 2) {
              vocabularyMap.set(word.toLowerCase(), {
                word,
                translation: '[from fill-in-blanks]', // Placeholder
                exampleSentence: exercise.question
              });
            }
          });
        }
        break;

      case 'matching':
        // Extract from matching pairs
        if (exercise.pairs) {
          exercise.pairs.forEach(pair => {
            const word = pair.prompt.content.trim();
            const translation = pair.answer.content.trim();
            if (word && translation) {
              vocabularyMap.set(word.toLowerCase(), {
                word,
                translation
              });
            }
          });
        }
        break;

      case 'verbConjugation':
        // Extract the verb being conjugated
        if (exercise.verb) {
          vocabularyMap.set(exercise.verb.toLowerCase(), {
            word: exercise.verb,
            translation: exercise.question, // Often contains translation
            partOfSpeech: 'verb'
          });
        }
        break;
    }
  });

  // Convert map to array and filter out common words
  const commonWords = ['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'to', 'of', 'and', 'in', 'that', 'have', 'it'];
  const commonItalianWords = ['il', 'la', 'lo', 'gli', 'le', 'un', 'una', 'è', 'sono', 'di', 'da', 'che'];
  const commonSpanishWords = ['el', 'la', 'los', 'las', 'un', 'una', 'es', 'son', 'de', 'que'];
  
  const allCommonWords = [...commonWords, ...commonItalianWords, ...commonSpanishWords];
  
  return Array.from(vocabularyMap.values()).filter(
    vocab => !allCommonWords.includes(vocab.word.toLowerCase()) && 
             vocab.word.length > 1 &&
             vocab.translation !== '[from fill-in-blanks]' // Filter out placeholders
  );
}

// Mock vocabulary data for lessons (temporary until we have proper vocabulary in lessons)
export function getMockVocabularyForLesson(lessonId: string, languageCode: string): ExtractedVocabulary[] {
  // This is temporary mock data - in production, vocabulary should come from lesson data
  const mockVocabulary: Record<string, ExtractedVocabulary[]> = {
    'greetings-essentials': [
      { word: 'Ciao', translation: 'Hello/Goodbye', partOfSpeech: 'interjection' },
      { word: 'Buongiorno', translation: 'Good morning', partOfSpeech: 'noun' },
      { word: 'Arrivederci', translation: 'Goodbye', partOfSpeech: 'interjection' },
      { word: 'Piacere', translation: 'Pleasure/Nice to meet you', partOfSpeech: 'noun' },
    ],
    'food-vocabulary': [
      { word: 'Pizza', translation: 'Pizza', partOfSpeech: 'noun', gender: 'feminine' },
      { word: 'Pasta', translation: 'Pasta', partOfSpeech: 'noun', gender: 'feminine' },
      { word: 'Caffè', translation: 'Coffee', partOfSpeech: 'noun', gender: 'masculine' },
      { word: 'Gelato', translation: 'Ice cream', partOfSpeech: 'noun', gender: 'masculine' },
    ]
  };

  return mockVocabulary[lessonId] || [];
}
