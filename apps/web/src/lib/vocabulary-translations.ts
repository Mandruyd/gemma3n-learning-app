import { LanguageCode } from './languages';

// Type for vocabulary translations
type VocabularyTranslations = {
  [word: string]: string;
};

// Language-specific vocabulary translations
const translations: Partial<Record<LanguageCode, VocabularyTranslations>> = {
  it: {
    // Restaurant vocabulary
    "menù": "menu",
    "cameriere": "waiter",
    "tavolo": "table",
    "conto": "bill",
    "vorrei": "I would like",
    "prendo": "I'll take",
    "antipasto": "appetizer",
    "primo": "first course",
    "secondo": "second course",
    "contorno": "side dish",
    "quanto": "how much",
    "costa": "costs",
    "per favore": "please",
    "posso": "can I",
    "avere": "have",
    
    // Greetings
    "ciao": "hello/bye",
    "buongiorno": "good morning",
    "buonasera": "good evening",
    "piacere": "nice to meet you",
    "mi chiamo": "my name is",
    "come stai": "how are you",
    "bene": "well",
    "grazie": "thank you",
    
    // Food items
    "pasta": "pasta",
    "pizza": "pizza",
    "pane": "bread",
    "formaggio": "cheese",
    "pomodoro": "tomato",
    "insalata": "salad",
    "acqua": "water",
    "vino": "wine",
    "caffè": "coffee",
    
    // Common phrases
    "scusi": "excuse me",
    "mi dispiace": "I'm sorry",
    "non": "not",
    "problema": "problem",
    "ordinato": "ordered",
    "sbagliato": "wrong",
    "giusto": "right",
    "molto": "very",
    "buono": "good",
    "ottimo": "excellent",
    
    // Actions
    "mangiare": "to eat",
    "bere": "to drink",
    "pagare": "to pay",
    "aspettare": "to wait",
    "arrivare": "to arrive",
    
    // Directions
    "dove": "where",
    "destra": "right",
    "sinistra": "left",
    "dritto": "straight",
    "vicino": "near",
    "lontano": "far"
  },
  es: {
    // Restaurant vocabulary
    "menú": "menu",
    "camarero": "waiter",
    "mesa": "table",
    "cuenta": "bill",
    "quisiera": "I would like",
    "tomo": "I'll take",
    "entrada": "appetizer",
    "plato principal": "main course",
    "postre": "dessert",
    "guarnición": "side dish",
    "cuánto": "how much",
    "cuesta": "costs",
    "por favor": "please",
    "puedo": "can I",
    "tener": "have",
    
    // Greetings
    "hola": "hello",
    "buenos días": "good morning",
    "buenas tardes": "good afternoon/evening",
    "mucho gusto": "nice to meet you",
    "me llamo": "my name is",
    "cómo estás": "how are you",
    "bien": "well",
    "gracias": "thank you",
    
    // Common phrases
    "disculpe": "excuse me",
    "lo siento": "I'm sorry",
    "no": "not",
    "problema": "problem",
    "correcto": "correct",
    "muy": "very",
    "bueno": "good",
    "excelente": "excellent"
  },
  ro: {
    // Restaurant vocabulary
    "meniu": "menu",
    "chelner": "waiter",
    "masă": "table",
    "notă de plată": "bill",
    "aș dori": "I would like",
    "iau": "I'll take",
    "aperitiv": "appetizer",
    "fel principal": "main course",
    "desert": "dessert",
    "garnitură": "side dish",
    "cât": "how much",
    "costă": "costs",
    "vă rog": "please",
    "pot": "can I",
    "avea": "have",
    
    // Greetings
    "salut": "hello",
    "bună dimineața": "good morning",
    "bună seara": "good evening",
    "îmi pare bine": "nice to meet you",
    "mă numesc": "my name is",
    "ce faci": "how are you",
    "bine": "well",
    "mulțumesc": "thank you",
    
    // Common phrases
    "scuzați-mă": "excuse me",
    "îmi pare rău": "I'm sorry",
    "nu": "not",
    "problemă": "problem",
    "corect": "correct",
    "foarte": "very",
    "bun": "good",
    "excelent": "excellent"
  }
};

// Function to get vocabulary translations for a language
export function getVocabularyTranslations(language: LanguageCode): VocabularyTranslations {
  return translations[language] || {};
}

// Function to check if vocabulary tooltips are available for a language
export function hasVocabularySupport(language: LanguageCode): boolean {
  return language in translations;
}
