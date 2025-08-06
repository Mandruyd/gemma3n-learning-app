import { StoryTheme } from './types';

export const storyThemes: StoryTheme[] = [
  { id: 'adventure', title: 'Adventure', description: 'Exciting journeys and discoveries', icon: '🗺️' },
  { id: 'daily-life', title: 'Daily Life', description: 'Everyday situations and routines', icon: '🏠' },
  { id: 'travel', title: 'Travel', description: 'Exploring new places and cultures', icon: '✈️' },
  { id: 'food', title: 'Food & Cooking', description: 'Culinary adventures and recipes', icon: '🍝' },
  { id: 'mystery', title: 'Mystery', description: 'Puzzles and detective stories', icon: '🔍' },
  { id: 'history', title: 'History', description: 'Tales from the past', icon: '🏛️' },
  { id: 'custom', title: 'Custom Topic', description: 'Create your own story topic', icon: '✨' },
];

export const getDifficultyColor = (level: string) => {
  switch (level) {
    case 'beginner': return 'text-accent-green bg-accent-green/10';
    case 'intermediate': return 'text-yellow-600 bg-yellow-600/10';
    case 'advanced': return 'text-red-600 bg-red-600/10';
    default: return '';
  }
};
