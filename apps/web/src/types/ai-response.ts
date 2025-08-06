// Types for structured AI responses in the reference page

export interface BaseAIResponse {
  type: string;
  confidence: number; // 0-1 scale
  metadata?: Record<string, any>;
}

export interface ConjugationResponse extends BaseAIResponse {
  type: 'conjugation';
  data: {
    verb: string;
    infinitive: string;
    tense: string;
    mood: string;
    rows: Array<{
      pronoun: string;
      conjugation: string;
      example: string;
      translation: string;
      pronunciation?: string;
    }>;
    notes?: string;
    irregularities?: string[];
  };
}

export interface TranslationResponse extends BaseAIResponse {
  type: 'translation';
  data: {
    original: string;
    translated: string;
    context: string;
    formality: 'formal' | 'informal' | 'neutral';
    alternatives: Array<{
      text: string;
      context: string;
      usage: string;
    }>;
    examples: Array<{
      original: string;
      translated: string;
      context: string;
    }>;
    pronunciation?: string;
  };
}

export interface GrammarResponse extends BaseAIResponse {
  type: 'grammar';
  data: {
    concept: string;
    rule: string;
    explanation: string;
    examples: Array<{
      correct: string;
      incorrect?: string;
      explanation: string;
      translation?: string;
    }>;
    exceptions?: Array<{
      rule: string;
      examples: string[];
    }>;
    relatedConcepts?: string[];
    difficulty: 'beginner' | 'intermediate' | 'advanced';
  };
}

export interface VocabularyResponse extends BaseAIResponse {
  type: 'vocabulary';
  data: {
    theme: string;
    words: Array<{
      word: string;
      translation: string;
      pronunciation?: string;
      partOfSpeech: string;
      gender?: 'masculine' | 'feminine' | 'neuter';
      difficulty: 'beginner' | 'intermediate' | 'advanced';
      examples: Array<{
        sentence: string;
        translation: string;
      }>;
      synonyms?: string[];
      antonyms?: string[];
    }>;
    culturalNotes?: string;
  };
}

export interface PhrasesResponse extends BaseAIResponse {
  type: 'phrases';
  data: {
    category: string;
    phrases: Array<{
      phrase: string;
      translation: string;
      pronunciation?: string;
      formality: 'formal' | 'informal' | 'neutral';
      context: string;
      usage: string;
      alternatives?: string[];
    }>;
    culturalTips?: string[];
    relatedCategories?: string[];
  };
}

export interface CulturalResponse extends BaseAIResponse {
  type: 'cultural';
  data: {
    topic: string;
    description: string;
    keyPoints: Array<{
      title: string;
      description: string;
      examples?: string[];
    }>;
    doAndDonts: {
      dos: string[];
      donts: string[];
    };
    regionalDifferences?: Array<{
      region: string;
      differences: string[];
    }>;
    modernContext?: string;
  };
}

export interface ComparisonResponse extends BaseAIResponse {
  type: 'comparison';
  data: {
    items: Array<{
      word: string;
      translation: string;
      usage: string;
      examples: string[];
    }>;
    mainDifferences: Array<{
      aspect: string;
      explanation: string;
      examples: Array<{
        word: string;
        example: string;
        translation: string;
      }>;
    }>;
    memoryTips?: string[];
    commonMistakes?: string[];
  };
}

export interface ErrorResponse extends BaseAIResponse {
  type: 'error';
  data: {
    message: string;
    suggestions?: string[];
  };
}

export type AIResponse = 
  | ConjugationResponse 
  | TranslationResponse 
  | GrammarResponse 
  | VocabularyResponse 
  | PhrasesResponse 
  | CulturalResponse 
  | ComparisonResponse 
  | ErrorResponse;

export interface AIResponseContainer {
  success: boolean;
  response: AIResponse;
  rawText?: string; // Fallback for parsing failures
}
