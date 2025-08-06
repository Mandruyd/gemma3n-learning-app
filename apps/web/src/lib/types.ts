import { LanguageCode } from '@/lib/languages';

export interface ExerciseBase {
  id: string; // Unique ID for each exercise
  type: "multipleChoice" | "translation" | "matching" | "sentenceTranslation" | "fillInBlanks" | "aiConversation" | "aiPronunciation" | "aiGrammarCheck" | "errorCorrection" | "verbConjugation" | "dialogueCompletion" | "wordBuilding" | "sentenceScramble" | "contextClues" | "synonymAntonym" | "culturalQuiz" | "timedWordAssociation" | "storySequencing" | "aiStoryAdventure" | "aiDetectiveGame" | "aiCookingChallenge";
  question: string;
}

export interface MultipleChoiceExercise extends ExerciseBase {
  type: "multipleChoice";
  options: string[];
  correctAnswer: string;
}

export interface TranslationExercise extends ExerciseBase {
  type: "translation";
  options: string[]; // Options to choose from
  correctAnswer: string;
}

export interface MatchingPair {
  id: string; // Unique ID for the pair item (e.g., the word)
  content: string; // The actual word/phrase
  matchId: string; // ID of the corresponding item it should match with
}

export interface MatchingExercise extends ExerciseBase {
  type: "matching";
  pairs: Array<{ prompt: MatchingPair; answer: MatchingPair }>; // Array of pairs to match
}

export interface SentenceTranslationExercise extends ExerciseBase {
  type: "sentenceTranslation";
  promptSentence: string; // The sentence to be translated
  direction: "en-it" | "it-en" | "en-es" | "es-en"; // Translation direction
  correctAnswer: string; // The correct typed translation
  wordTranslations?: { [key: string]: string }; // Optional: Word -> Translation mapping
}

export interface FillInBlanksExercise extends ExerciseBase {
  type: "fillInBlanks";
  promptEnglish: string; // English sentence for context
  italianTemplate?: string; // Italian sentence with placeholders
  spanishTemplate?: string; // Spanish sentence with placeholders
  correctBlanks: string[]; // Array of correct words for the blanks, in order
  bankOptions: string[]; // Word bank options (correct words + distractors)
}

// AI-powered conversation exercise
export interface AIConversationExercise extends ExerciseBase {
  type: "aiConversation";
  context: string; // Conversation context/scenario for the student
  aiContext?: string; // Optional: Specific context/role for the AI
  targetLanguage: LanguageCode;
  expectedTopics: string[]; // Topics the student should try to include
  minResponseLength: number; // Minimum words in response
  vocabularyConstraints?: string[]; // Optional: Words the AI should limit itself to
  title?: string; // Optional title for the exercise
}

// AI-powered pronunciation exercise
export interface AIPronunciationExercise extends ExerciseBase {
  type: "aiPronunciation";
  targetPhrase: string; // Phrase to pronounce
  targetLanguage: LanguageCode;
  phonetics?: string; // Optional phonetic guide
}

// AI-powered grammar check exercise
export interface AIGrammarCheckExercise extends ExerciseBase {
  type: "aiGrammarCheck";
  sentences: string[]; // Sentences with potential grammar errors
  targetLanguage: LanguageCode;
  grammarFocus: string; // What grammar rule to focus on
}

// Error correction exercise
export interface ErrorCorrectionExercise extends ExerciseBase {
  type: "errorCorrection";
  incorrectSentence: string; // Sentence with errors
  correctSentence: string; // Correct version
  errorType: string; // Type of error (grammar, spelling, etc.)
  hints?: string[]; // Optional hints for the user
}

// Verb conjugation exercise
export interface VerbConjugationExercise extends ExerciseBase {
  type: "verbConjugation";
  verb: string; // Base verb to conjugate
  tense: string; // Tense to conjugate in
  person: string; // Person (1st, 2nd, 3rd) and number (singular, plural)
  correctAnswer: string; // Correct conjugation
  options?: string[]; // Multiple choice options (optional)
}

// Dialogue completion exercise
export interface DialogueCompletionExercise extends ExerciseBase {
  type: "dialogueCompletion";
  dialogue: Array<{
    speaker: string;
    text: string;
    isBlank?: boolean; // If true, this is what the user needs to fill
  }>;
  options: string[]; // Possible responses
  correctAnswer: string; // Correct response
  context: string; // Situation context
}

// Word building exercise
export interface WordBuildingExercise extends ExerciseBase {
  type: "wordBuilding";
  rootWord: string; // Base word
  targetWord: string; // Word to build
  availableParts: string[]; // Prefixes, suffixes, roots available
  correctParts: string[]; // Correct combination in order
  explanation?: string; // Optional explanation of word formation
}

// Sentence scramble exercise
export interface SentenceScrambleExercise extends ExerciseBase {
  type: "sentenceScramble";
  scrambledWords: string[]; // Words in random order
  correctSentence: string; // Correct sentence
  hint?: string; // Optional hint about sentence structure
}

// Context clues exercise
export interface ContextCluesExercise extends ExerciseBase {
  type: "contextClues";
  passage: string; // Text passage with unknown word
  unknownWord: string; // Word to guess meaning of
  options: string[]; // Possible meanings
  correctAnswer: string; // Correct meaning
  contextHints: string[]; // Specific clues in the text
}

// Synonym/Antonym matching exercise
export interface SynonymAntonymExercise extends ExerciseBase {
  type: "synonymAntonym";
  mode: "synonym" | "antonym"; // Whether to find synonyms or antonyms
  targetWord: string; // Word to find synonym/antonym for
  options: string[]; // Possible matches
  correctAnswer: string; // Correct synonym/antonym
  difficulty: "beginner" | "intermediate" | "advanced";
}

// Cultural knowledge quiz
export interface CulturalQuizExercise extends ExerciseBase {
  type: "culturalQuiz";
  category: string; // Category (food, customs, history, etc.)
  options: string[]; // Multiple choice options
  correctAnswer: string; // Correct answer
  explanation: string; // Cultural explanation
  imageUrl?: string; // Optional image
}

// Timed word association exercise
export interface TimedWordAssociationExercise extends ExerciseBase {
  type: "timedWordAssociation";
  triggerWord: string; // Word to associate with
  timeLimit: number; // Time limit in seconds
  expectedAssociations: string[]; // Acceptable associations
  category?: string; // Optional category hint
  minAssociations: number; // Minimum number of associations needed
}

// Story sequencing exercise
export interface StorySequencingExercise extends ExerciseBase {
  type: "storySequencing";
  storyEvents: Array<{
    id: string;
    text: string;
    correctOrder: number; // 1-based ordering
  }>;
  title: string; // Story title
  theme: string; // Story theme/context
}

// AI Story Adventure exercise
export interface AIStoryAdventureExercise extends ExerciseBase {
  type: "aiStoryAdventure";
  targetLanguage: LanguageCode;
  theme: string; // Story theme (mystery, adventure, romance, etc.)
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  minChoices: number; // Minimum choices to make before ending
}

// AI Detective Game exercise
export interface AIDetectiveGameExercise extends ExerciseBase {
  type: "aiDetectiveGame";
  targetLanguage: LanguageCode;
  mysteryTheme: string; // Type of mystery (theft, disappearance, etc.)
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  minInterviews: number; // Minimum suspects to interview
}

// AI Cooking Challenge exercise
export interface AICookingChallengeExercise extends ExerciseBase {
  type: "aiCookingChallenge";
  targetLanguage: LanguageCode;
  dishName: string; // Name of dish to cook
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  timeLimit: number; // Total time limit in minutes
}

export type Exercise =
  | MultipleChoiceExercise
  | TranslationExercise
  | MatchingExercise
  | SentenceTranslationExercise
  | FillInBlanksExercise
  | AIConversationExercise
  | AIPronunciationExercise
  | AIGrammarCheckExercise
  | ErrorCorrectionExercise
  | VerbConjugationExercise
  | DialogueCompletionExercise
  | WordBuildingExercise
  | SentenceScrambleExercise
  | ContextCluesExercise
  | SynonymAntonymExercise
  | CulturalQuizExercise
  | TimedWordAssociationExercise
  | StorySequencingExercise
  | AIStoryAdventureExercise
  | AIDetectiveGameExercise
  | AICookingChallengeExercise;

export interface Lesson {
  id: string; // Unique ID for the lesson (e.g., "basics-1")
  title: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; // Icon component
  exercises: Exercise[];
  xpReward: number;
  gemRewardOnCompletion?: number; // Optional gems awarded for completing the lesson
  challengeType?: 'timed'; // Optional: Mark lesson as a special challenge
  timeLimitSeconds?: number; // Optional: Time limit for timed challenges
}

// Type for sentences in the section tooltip
export interface TranslationPair {
  english: string;
  italian: string;
  spanish?: string;
}

// Type for a section containing lessons
export interface Section {
  id: string; // Unique ID for the section
  title: string;
  description?: string; // Optional description for the section
  lessonIds: string[]; // Array of lesson IDs belonging to this section
  tooltipSentences?: TranslationPair[]; // Sentences for the overview tooltip
}

// New types for Duolingo-style chapters
export interface Chapter {
  id: string; // Unique ID for the chapter
  title: string; // Chapter title
  description: string; // Chapter description
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; // Icon component
  lessons: Lesson[]; // Regular lessons in the chapter
  aiExercises: AIConversationExercise[]; // AI exercises at the end of the chapter
}

// For the integrated lessons structure
export interface IntegratedLessonsData {
  chapters: Array<Omit<Chapter, 'icon' | 'lessons'> & {
    icon: string; // Icon name as string in JSON
    lessons: Array<Omit<Lesson, 'icon'> & { icon: string }>; // Lessons with string icons
    aiExercises: AIConversationExercise[];
  }>;
}
