export interface StoryTheme {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface Story {
  title: string;
  content: string[];
  translations?: string[];
  vocabulary: { word: string; translation: string }[];
  questions: { question: string; options: string[]; correct: number }[];
}

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type StoryType = 'narrative' | 'dialog';
