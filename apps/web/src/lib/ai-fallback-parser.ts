import { AIResponse } from '@/types/ai-response';

// Fallback parsing for when AI returns text instead of JSON
export function createFallbackResponse(responseText: string, detectedType: string): AIResponse {
  const text = responseText.trim();
  
  switch (detectedType) {
    case 'grammar':
      return createGrammarFallback(text);
    case 'vocabulary':
      return createVocabularyFallback(text);
    case 'translation':
      return createTranslationFallback(text);
    case 'phrases':
      return createPhrasesFallback(text);
    case 'comparison':
      return createComparisonFallback(text);
    case 'cultural':
      return createCulturalFallback(text);
    case 'conjugation':
      return createConjugationFallback(text);
    default:
      return {
        type: 'error',
        confidence: 0.3,
        data: {
          message: 'Could not parse AI response into structured format',
          suggestions: ['Try rephrasing your question', 'Be more specific about what you want to learn']
        }
      };
  }
}

function createGrammarFallback(text: string): AIResponse {
  // Extract concept from common patterns
  let concept = 'Grammar Concept';
  const conceptPatterns = [
    /(?:about|learn|explain|understand)\s+([^.!?\n]+)/i,
    /Let's learn about\s+([^.!?\n]+)/i,
    /definite articles?/i,
    /indefinite articles?/i,
    /verb conjugation/i,
    /adjective agreement/i
  ];
  
  for (const pattern of conceptPatterns) {
    const match = text.match(pattern);
    if (match) {
      concept = match[1] ? match[1].trim() : match[0];
      break;
    }
  }
  
  // Special handling for definite articles
  if (text.toLowerCase().includes('definite article')) {
    concept = 'Definite Articles';
  }
  
  // Look for examples in the text with improved patterns
  const examples: any[] = [];
  
  // Pattern for "*example*" or "**example:**"
  const italicExamples = text.match(/\*([^*]+)\*/g);
  if (italicExamples) {
    italicExamples.slice(0, 5).forEach(match => {
      const example = match.replace(/\*/g, '').trim();
      if (example.includes('(') && example.includes(')')) {
        const parts = example.split('(');
        const italian = parts[0].trim();
        const english = parts[1] ? parts[1].replace(')', '').trim() : '';
        examples.push({
          correct: italian,
          explanation: `Example from text`,
          translation: english
        });
      }
    });
  }
  
  // Extract rules from numbered sections
  let rule = 'Grammar rule from explanation';
  const ruleMatch = text.match(/(?:rule|rules?)[:\s]*([^.\n]+)/i);
  if (ruleMatch) {
    rule = ruleMatch[1].trim();
  } else if (concept === 'Definite Articles') {
    rule = 'Definite articles must agree with the gender and number of the noun they modify';
  }
  
  // Extract related concepts if mentioned
  const relatedConcepts: string[] = [];
  if (text.includes('masculine') || text.includes('feminine')) relatedConcepts.push('Gender agreement');
  if (text.includes('singular') || text.includes('plural')) relatedConcepts.push('Number agreement');
  if (text.includes('vowel') || text.includes('consonant')) relatedConcepts.push('Phonetic rules');
  
  return {
    type: 'grammar',
    confidence: 0.6,
    data: {
      concept,
      rule,
      explanation: text.substring(0, 400) + (text.length > 400 ? '...' : ''),
      examples: examples.length > 0 ? examples : [
        {
          correct: 'Example not found in text',
          explanation: 'Please refer to the full explanation above',
          translation: ''
        }
      ],
      exceptions: [],
      relatedConcepts,
      difficulty: 'intermediate' as const
    }
  };
}

function createVocabularyFallback(text: string): AIResponse {
  // Extract theme
  const themeMatch = text.match(/(?:about|vocabulary|words?)\s+(?:for\s+)?([^.!?\n]+)/i);
  const theme = themeMatch ? themeMatch[1].trim() : 'General Vocabulary';
  
  // Try to extract words with simple patterns
  const words: any[] = [];
  const wordMatches = text.match(/["']([^"']+)["']\s*(?:means?|is|=|\-)\s*([^.\n]+)/gi);
  if (wordMatches) {
    wordMatches.slice(0, 5).forEach(match => {
      const parts = match.split(/\s*(?:means?|is|=|\-)\s*/);
      if (parts.length >= 2) {
        const word = parts[0].replace(/["']/g, '').trim();
        const translation = parts[1].replace(/["']/g, '').trim();
        words.push({
          word,
          translation,
          partOfSpeech: 'unknown',
          difficulty: 'beginner' as const,
          examples: [],
          synonyms: [],
          antonyms: [],
          pronunciation: '',
          gender: undefined
        });
      }
    });
  }
  
  return {
    type: 'vocabulary',
    confidence: 0.5,
    data: {
      theme,
      words,
      culturalNotes: text.length > 200 ? text.substring(0, 200) + '...' : text
    }
  };
}

function createTranslationFallback(text: string): AIResponse {
  // Try to extract translation pairs
  const translationMatch = text.match(/["']([^"']+)["']\s*(?:means?|is|=|\-|translates?\s+to)\s*["']([^"']+)["']/i);
  
  return {
    type: 'translation',
    confidence: 0.5,
    data: {
      original: translationMatch ? translationMatch[1] : 'Original text',
      translated: translationMatch ? translationMatch[2] : 'Translation',
      context: text.substring(0, 200) + (text.length > 200 ? '...' : ''),
      formality: 'neutral' as const,
      alternatives: [],
      examples: [],
      pronunciation: ''
    }
  };
}

function createPhrasesFallback(text: string): AIResponse {
  // Extract category
  const categoryMatch = text.match(/(?:phrases?|expressions?)\s+(?:for\s+)?([^.!?\n]+)/i);
  const category = categoryMatch ? categoryMatch[1].trim() : 'Common Phrases';
  
  return {
    type: 'phrases',
    confidence: 0.5,
    data: {
      category,
      phrases: [{
        phrase: 'Example phrase',
        translation: 'Example translation',
        formality: 'neutral' as const,
        context: 'General usage',
        usage: 'Common expression'
      }],
      culturalTips: [text.substring(0, 100) + (text.length > 100 ? '...' : '')]
    }
  };
}

function createComparisonFallback(text: string): AIResponse {
  return {
    type: 'comparison',
    confidence: 0.4,
    data: {
      items: [{
        word: 'Word 1',
        translation: 'Translation 1',
        usage: 'Usage explanation',
        examples: []
      }, {
        word: 'Word 2', 
        translation: 'Translation 2',
        usage: 'Usage explanation',
        examples: []
      }],
      mainDifferences: [{
        aspect: 'Usage',
        explanation: text.substring(0, 200) + (text.length > 200 ? '...' : ''),
        examples: []
      }]
    }
  };
}

function createCulturalFallback(text: string): AIResponse {
  // Extract topic
  const topicMatch = text.match(/(?:about|culture|custom|tradition)\s+([^.!?\n]+)/i);
  const topic = topicMatch ? topicMatch[1].trim() : 'Cultural Information';
  
  return {
    type: 'cultural',
    confidence: 0.6,
    data: {
      topic,
      description: text.substring(0, 300) + (text.length > 300 ? '...' : ''),
      keyPoints: [{
        title: 'Important Note',
        description: text.substring(0, 150) + (text.length > 150 ? '...' : '')
      }],
      doAndDonts: {
        dos: ['Follow local customs'],
        donts: ['Ignore cultural norms']
      }
    }
  };
}

function createConjugationFallback(text: string): AIResponse {
  // Extract verb
  const verbMatch = text.match(/(?:verb|conjugat)\s+["']?([^"'\s]+)["']?/i);
  const verb = verbMatch ? verbMatch[1] : 'essere';
  
  return {
    type: 'conjugation',
    confidence: 0.4,
    data: {
      verb,
      infinitive: verb,
      tense: 'Present',
      mood: 'Indicative',
      rows: [
        { pronoun: 'io', conjugation: '?', example: `io ${verb}`, translation: 'I...' },
        { pronoun: 'tu', conjugation: '?', example: `tu ${verb}`, translation: 'you...' }
      ],
      notes: text.substring(0, 200) + (text.length > 200 ? '...' : '')
    }
  };
}
