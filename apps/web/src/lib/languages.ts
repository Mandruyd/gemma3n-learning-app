// Central language configuration
export interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  available: boolean;
  funFact?: string;
}

export const SUPPORTED_LANGUAGES: Language[] = [
  {
    code: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    flag: '🇮🇹',
    available: true,
    funFact: 'Italian has over 60 million native speakers and is the language of art, music, and cuisine. Did you know that Italian has more words for types of pasta than Inuit languages have for snow?'
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    available: true,
    funFact: 'Spanish is the world\'s second-most spoken native language with over 500 million speakers! It\'s the official language in 21 countries and the fastest language to pronounce - native speakers can fit in 7.8 syllables per second!'
  },
  {
    code: 'ro',
    name: 'Romanian',
    nativeName: 'Română',
    flag: '🇷🇴',
    available: true,
    funFact: 'Romanian is the only Romance language that developed in Eastern Europe! It\'s spoken by over 24 million people and is the closest living language to Latin, preserving many Latin grammatical features lost in other Romance languages.'
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    available: false, // Coming soon
    funFact: 'French is spoken on 5 continents and is known as the language of love. About 45% of modern English words have French origins, making it easier for English speakers to learn!'
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    available: false, // Coming soon
    funFact: 'German is famous for its compound words - the longest German word ever published is 79 letters long! It\'s also the most widely spoken native language in the European Union.'
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    flag: '🇵🇹',
    available: false, // Coming soon
    funFact: 'Portuguese is spoken by over 260 million people worldwide and is the official language of 9 countries. Only 5% of Portuguese speakers actually live in Portugal!'
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    flag: '🇯🇵',
    available: false, // Coming soon
    funFact: 'Japanese has 3 writing systems used simultaneously and over 50,000 kanji characters (though only about 2,000 are commonly used). It also has dozens of ways to say "I" depending on context!'
  },
  {
    code: 'zh',
    name: 'Chinese',
    nativeName: '中文',
    flag: '🇨🇳',
    available: false, // Coming soon
    funFact: 'Mandarin Chinese is the world\'s most spoken language with over 1 billion speakers! Chinese characters are over 3,000 years old, making it one of the oldest writing systems still in use.'
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    flag: '🇰🇷',
    available: false, // Coming soon
    funFact: 'Korean has 7 speech levels to show respect and formality. The Korean alphabet (Hangul) was scientifically designed in 1443 to be easy to learn - you can master it in just a few hours!'
  }
];

// Get available languages only
export const getAvailableLanguages = () => 
  SUPPORTED_LANGUAGES.filter(lang => lang.available);

// Get language by code
export const getLanguageByCode = (code: string): Language | undefined =>
  SUPPORTED_LANGUAGES.find(lang => lang.code === code);

// Get language name by code
export const getLanguageName = (code: string): string => {
  const lang = getLanguageByCode(code);
  return lang?.name || code.toUpperCase();
};

// Get native language name by code
export const getNativeLanguageName = (code: string): string => {
  const lang = getLanguageByCode(code);
  return lang?.nativeName || code.toUpperCase();
};

// Check if language is supported
export const isLanguageSupported = (code: string): boolean => {
  const lang = getLanguageByCode(code);
  return lang?.available || false;
};

// Type for language codes - will be extended as more languages are added
export type LanguageCode = 'it' | 'es' | 'ro' | 'fr' | 'de' | 'pt' | 'ja' | 'zh' | 'ko';

// Type guard to check if a string is a valid language code
export const isValidLanguageCode = (code: string): code is LanguageCode => {
  return SUPPORTED_LANGUAGES.some(lang => lang.code === code);
};

// Default language
export const DEFAULT_LANGUAGE: LanguageCode = 'it';
