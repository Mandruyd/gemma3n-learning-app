import { LanguageCode, getLanguageName } from './languages';

// Helper to get language-specific text
export function getLanguageText(lang: LanguageCode, texts: Record<LanguageCode, string>): string {
  return texts[lang] || texts['it'] || ''; // Fallback to Italian if not found
}

// Helper to get language name in a consistent way
export function getLanguageDisplayName(lang: LanguageCode): string {
  return getLanguageName(lang);
}

// Helper to get lowercase language name for dynamic prompts
export function getLanguageNameLowercase(lang: LanguageCode): string {
  return getLanguageName(lang).toLowerCase();
}

// Helper to get language code for speech synthesis
export function getSpeechLanguageCode(lang: LanguageCode): string {
  const speechCodes: Record<LanguageCode, string> = {
    'it': 'it-IT',
    'es': 'es-ES',
    'ro': 'ro-RO',
    'fr': 'fr-FR',
    'de': 'de-DE',
    'pt': 'pt-PT',
    'ja': 'ja-JP',
    'zh': 'zh-CN',
    'ko': 'ko-KR'
  };
  return speechCodes[lang] || 'en-US';
}

// Helper to get country name for a language
export function getCountryForLanguage(lang: LanguageCode): string {
  const countries: Record<LanguageCode, string> = {
    'it': 'Italy',
    'es': 'Spain',
    'ro': 'Romania',
    'fr': 'France',
    'de': 'Germany',
    'pt': 'Portugal',
    'ja': 'Japan',
    'zh': 'China',
    'ko': 'Korea'
  };
  return countries[lang] || 'Unknown';
}

// Alias for getCountryForLanguage
export const getCountryName = getCountryForLanguage;

// Helper to check if we have lesson content for a language
export function hasLessonContent(lang: LanguageCode): boolean {
  // Currently only Italian and Spanish have content
  return lang === 'it' || lang === 'es' || lang === 'ro';
}

// Helper to get the default lesson ID for a language
export function getDefaultLessonId(lang: LanguageCode): string {
  const defaultLessons: Record<LanguageCode, string> = {
    'it': 'greetings-essentials',
    'es': '01-greetings', // Updated to match actual Spanish lesson in DB
    'ro': 'common-numbers', // Updated to match actual Romanian lesson in DB
    'fr': 'basics-1',
    'de': 'basics-1',
    'pt': 'basics-1',
    'ja': 'basics-1',
    'zh': 'basics-1',
    'ko': 'basics-1'
  };
  return defaultLessons[lang] || 'basics-1';
}

// Helper for common phrases
export function getCommonPhrases(lang: LanguageCode): { phrase: string; translation: string; usage: string }[] {
  const phrases: Record<LanguageCode, { phrase: string; translation: string; usage: string }[]> = {
    'it': [
      { phrase: 'Piacere', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: 'Scusi', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: 'Grazie mille', translation: 'Thank you very much', usage: 'To express gratitude' }
    ],
    'es': [
      { phrase: 'Mucho gusto', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: 'Disculpe', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: 'Muchas gracias', translation: 'Thank you very much', usage: 'To express gratitude' }
    ],
    'ro': [
      { phrase: 'Îmi pare bine să vă cunosc', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: 'Scuzați-mă', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: 'Mulțumesc mult', translation: 'Thank you very much', usage: 'To express gratitude' }
    ],
    'fr': [
      { phrase: 'Enchanté', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: 'Excusez-moi', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: 'Merci beaucoup', translation: 'Thank you very much', usage: 'To express gratitude' }
    ],
    'de': [
      { phrase: 'Freut mich', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: 'Entschuldigung', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: 'Vielen Dank', translation: 'Thank you very much', usage: 'To express gratitude' }
    ],
    'pt': [
      { phrase: 'Prazer', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: 'Com licença', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: 'Muito obrigado', translation: 'Thank you very much', usage: 'To express gratitude' }
    ],
    'ja': [
      { phrase: 'はじめまして', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: 'すみません', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: 'ありがとうございます', translation: 'Thank you very much', usage: 'To express gratitude' }
    ],
    'zh': [
      { phrase: '很高兴认识你', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: '对不起', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: '非常感谢', translation: 'Thank you very much', usage: 'To express gratitude' }
    ],
    'ko': [
      { phrase: '만나서 반갑습니다', translation: 'Nice to meet you', usage: 'When meeting someone new' },
      { phrase: '실례합니다', translation: 'Excuse me', usage: 'To politely get attention' },
      { phrase: '감사합니다', translation: 'Thank you very much', usage: 'To express gratitude' }
    ]
  };
  return phrases[lang] || phrases['it'];
}

// Helper for basic vocabulary
export function getBasicVocabulary(lang: LanguageCode): Record<string, string> {
  const vocabulary: Record<LanguageCode, Record<string, string>> = {
    'it': {
      'hello': 'ciao',
      'goodbye': 'arrivederci',
      'thank you': 'grazie',
      'book': 'libro',
      'house': 'casa',
      'friend': 'amico',
      'water': 'acqua',
      'good morning': 'buongiorno',
      'nice to meet you': 'piacere',
      'excuse me': 'scusi'
    },
    'es': {
      'hello': 'hola',
      'goodbye': 'adiós',
      'thank you': 'gracias',
      'book': 'libro',
      'house': 'casa',
      'friend': 'amigo',
      'water': 'agua',
      'good morning': 'buenos días',
      'nice to meet you': 'mucho gusto',
      'excuse me': 'disculpe'
    },
    'ro': {
      'hello': 'bună',
      'goodbye': 'la revedere',
      'thank you': 'mulțumesc',
      'book': 'carte',
      'house': 'casă',
      'friend': 'prieten',
      'water': 'apă',
      'good morning': 'bună dimineața',
      'nice to meet you': 'îmi pare bine să vă cunosc',
      'excuse me': 'scuzați-mă'
    },
    'fr': {
      'hello': 'bonjour',
      'goodbye': 'au revoir',
      'thank you': 'merci',
      'book': 'livre',
      'house': 'maison',
      'friend': 'ami',
      'water': 'eau',
      'good morning': 'bonjour',
      'nice to meet you': 'enchanté',
      'excuse me': 'excusez-moi'
    },
    'de': {
      'hello': 'hallo',
      'goodbye': 'auf wiedersehen',
      'thank you': 'danke',
      'book': 'buch',
      'house': 'haus',
      'friend': 'freund',
      'water': 'wasser',
      'good morning': 'guten morgen',
      'nice to meet you': 'freut mich',
      'excuse me': 'entschuldigung'
    },
    'pt': {
      'hello': 'olá',
      'goodbye': 'adeus',
      'thank you': 'obrigado',
      'book': 'livro',
      'house': 'casa',
      'friend': 'amigo',
      'water': 'água',
      'good morning': 'bom dia',
      'nice to meet you': 'prazer',
      'excuse me': 'com licença'
    },
    'ja': {
      'hello': 'こんにちは',
      'goodbye': 'さようなら',
      'thank you': 'ありがとう',
      'book': '本',
      'house': '家',
      'friend': '友達',
      'water': '水',
      'good morning': 'おはよう'
    },
    'zh': {
      'hello': '你好',
      'goodbye': '再见',
      'thank you': '谢谢',
      'book': '书',
      'house': '房子',
      'friend': '朋友',
      'water': '水',
      'good morning': '早上好'
    },
    'ko': {
      'hello': '안녕하세요',
      'goodbye': '안녕히 가세요',
      'thank you': '감사합니다',
      'book': '책',
      'house': '집',
      'friend': '친구',
      'water': '물',
      'good morning': '좋은 아침'
    }
  };
  return vocabulary[lang] || vocabulary['it'];
}

// Helper for roleplay scenarios
export function getRoleplayScenarios(lang: LanguageCode) {
  const scenarios: Partial<Record<LanguageCode, any>> = {
    'it': {
      cafeOrder: {
        title: 'Ordering at a Café',
        description: 'Practice ordering coffee and pastries at an Italian café',
        systemPrompt: 'You are a friendly barista at a traditional Italian café. Help the customer order drinks and food. Be patient with beginners and offer suggestions.',
        suggestedPhrases: ['Un caffè, per favore', 'Quanto costa?', 'Vorrei un cornetto'],
        vocabulary: ['caffè', 'cappuccino', 'cornetto', 'brioche', 'zucchero', 'latte']
      },
      shoppingClothes: {
        title: 'Shopping for Clothes',
        description: 'Buy clothes and ask about sizes, colors, and prices',
        systemPrompt: 'You are a helpful shop assistant in an Italian clothing store. Help customers find the right size and style, discuss colors and prices.',
        suggestedPhrases: ['Che taglia porta?', 'Posso provarlo?', 'Avete questo in blu?'],
        vocabulary: ['taglia', 'colore', 'provare', 'cassa', 'sconto', 'camerino']
      },
      askingDirections: {
        title: 'Asking for Directions',
        description: 'Find your way around an Italian city',
        systemPrompt: 'You are a helpful local resident in an Italian city. Give clear directions and suggest interesting places to visit.',
        suggestedPhrases: ['Scusi, dov\'è...?', 'Come arrivo a...?', 'È lontano?'],
        vocabulary: ['strada', 'piazza', 'museo', 'stazione', 'destra', 'sinistra']
      },
      doctorVisit: {
        title: 'At the Doctor\'s Office',
        description: 'Describe symptoms and understand medical advice',
        systemPrompt: 'You are a caring Italian doctor. Listen to symptoms, ask follow-up questions, and give simple medical advice. Be reassuring and clear.',
        suggestedPhrases: ['Mi fa male...', 'Ho la febbre', 'Da quanto tempo?'],
        vocabulary: ['dolore', 'medicina', 'ricetta', 'sintomi', 'febbre', 'mal di testa']
      },
      jobInterview: {
        title: 'Job Interview',
        description: 'Practice common job interview questions in Italian',
        systemPrompt: 'You are a professional Italian hiring manager. Conduct a friendly job interview, ask about experience and skills.',
        suggestedPhrases: ['Parlami di te', 'Quali sono le tue competenze?', 'Perché vuoi questo lavoro?'],
        vocabulary: ['lavoro', 'esperienza', 'competenze', 'stipendio', 'orario', 'colloquio']
      }
    },
    'es': {
      cafeOrder: {
        title: 'Ordering at a Café',
        description: 'Practice ordering coffee and pastries at a Spanish café',
        systemPrompt: 'You are a friendly barista at a traditional Spanish café. Help the customer order drinks and food. Be patient with beginners and offer suggestions.',
        suggestedPhrases: ['Un café, por favor', '¿Cuánto cuesta?', 'Quisiera un croissant'],
        vocabulary: ['café', 'cortado', 'croissant', 'tostada', 'azúcar', 'leche']
      },
      shoppingClothes: {
        title: 'Shopping for Clothes',
        description: 'Buy clothes and ask about sizes, colors, and prices',
        systemPrompt: 'You are a helpful shop assistant in a Spanish clothing store. Help customers find the right size and style, discuss colors and prices.',
        suggestedPhrases: ['¿Qué talla usa?', '¿Puedo probármelo?', '¿Tienen esto en azul?'],
        vocabulary: ['talla', 'color', 'probar', 'caja', 'descuento', 'probador']
      },
      askingDirections: {
        title: 'Asking for Directions',
        description: 'Find your way around a Spanish city',
        systemPrompt: 'You are a helpful local resident in a Spanish city. Give clear directions and suggest interesting places to visit.',
        suggestedPhrases: ['Disculpe, ¿dónde está...?', '¿Cómo llego a...?', '¿Está lejos?'],
        vocabulary: ['calle', 'plaza', 'museo', 'estación', 'derecha', 'izquierda']
      },
      doctorVisit: {
        title: 'At the Doctor\'s Office',
        description: 'Describe symptoms and understand medical advice',
        systemPrompt: 'You are a caring Spanish doctor. Listen to symptoms, ask follow-up questions, and give simple medical advice. Be reassuring and clear.',
        suggestedPhrases: ['Me duele...', 'Tengo fiebre', '¿Desde cuándo?'],
        vocabulary: ['dolor', 'medicina', 'receta', 'síntomas', 'fiebre', 'dolor de cabeza']
      },
      jobInterview: {
        title: 'Job Interview',
        description: 'Practice common job interview questions in Spanish',
        systemPrompt: 'You are a professional Spanish hiring manager. Conduct a friendly job interview, ask about experience and skills.',
        suggestedPhrases: ['Cuéntame sobre ti', '¿Cuáles son tus habilidades?', '¿Por qué quieres este trabajo?'],
        vocabulary: ['trabajo', 'experiencia', 'habilidades', 'salario', 'horario', 'entrevista']
      }
    },
    'ro': {
      cafeOrder: {
        title: 'Ordering at a Café',
        description: 'Practice ordering coffee and pastries at a Romanian café',
        systemPrompt: 'You are a friendly barista at a traditional Romanian café. Help the customer order drinks and food. Be patient with beginners and offer suggestions.',
        suggestedPhrases: ['O cafea, vă rog', 'Cât costă?', 'Aș vrea un croissant'],
        vocabulary: ['cafea', 'cappuccino', 'croissant', 'prăjitură', 'zahăr', 'lapte']
      },
      shoppingClothes: {
        title: 'Shopping for Clothes',  
        description: 'Buy clothes and ask about sizes, colors, and prices',
        systemPrompt: 'You are a helpful shop assistant in a Romanian clothing store. Help customers find the right size and style, discuss colors and prices.',
        suggestedPhrases: ['Ce mărime purtați?', 'Pot să o probez?', 'Aveți aceasta în albastru?'],
        vocabulary: ['mărime', 'culoare', 'a proba', 'casă', 'reducere', 'cabină de probă']
      },
      askingDirections: {
        title: 'Asking for Directions',
        description: 'Find your way around a Romanian city',
        systemPrompt: 'You are a helpful local resident in a Romanian city. Give clear directions and suggest interesting places to visit.',
        suggestedPhrases: ['Scuzați-mă, unde este...?', 'Cum ajung la...?', 'Este departe?'],
        vocabulary: ['stradă', 'piață', 'muzeu', 'gară', 'dreapta', 'stânga']
      },
      doctorVisit: {
        title: 'At the Doctor\'s Office',
        description: 'Describe symptoms and understand medical advice',
        systemPrompt: 'You are a caring Romanian doctor. Listen to symptoms, ask follow-up questions, and give simple medical advice. Be reassuring and clear.',
        suggestedPhrases: ['Mă doare...', 'Am febră', 'De când?'],
        vocabulary: ['durere', 'medicament', 'rețetă', 'simptome', 'febră', 'durere de cap']
      },
      jobInterview: {
        title: 'Job Interview',
        description: 'Practice common job interview questions in Romanian',
        systemPrompt: 'You are a professional Romanian hiring manager. Conduct a friendly job interview, ask about experience and skills.',
        suggestedPhrases: ['Spune-mi despre tine', 'Care sunt abilitățile tale?', 'De ce vrei această slujbă?'],
        vocabulary: ['muncă', 'experiență', 'abilități', 'salariu', 'program', 'interviu']
      }
    }
  };

  // Return scenarios for the selected language, fallback to Italian if not found
  return scenarios[lang] || scenarios['it'];
}
