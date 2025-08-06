import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'conversation' | 'vocabulary' | 'streak' | 'special';
  requirement: number;
  progress: number;
  unlocked: boolean;
  unlockedAt?: string;
}

interface AchievementsState {
  achievements: Achievement[];
  totalXp: number;
  currentStreak: number;
  lastPracticeDate: string | null;
  conversationCount: number;
  perfectConversations: number;
  wordsLearned: number;
  
  // Actions
  updateProgress: (achievementId: string, progress: number) => void;
  unlockAchievement: (achievementId: string) => void;
  incrementConversations: (wasPerfect: boolean) => void;
  updateStreak: () => void;
  addXp: (amount: number) => void;
  incrementWordsLearned: (count: number) => void;
}

const defaultAchievements: Achievement[] = [
  // Conversation achievements
  {
    id: 'first-chat',
    title: 'First Steps',
    description: 'Complete your first AI conversation',
    icon: '🗣️',
    category: 'conversation',
    requirement: 1,
    progress: 0,
    unlocked: false,
  },
  {
    id: 'chatty-10',
    title: 'Conversationalist',
    description: 'Complete 10 AI conversations',
    icon: '💬',
    category: 'conversation',
    requirement: 10,
    progress: 0,
    unlocked: false,
  },
  {
    id: 'chatty-50',
    title: 'Chatterbox',
    description: 'Complete 50 AI conversations',
    icon: '🎭',
    category: 'conversation',
    requirement: 50,
    progress: 0,
    unlocked: false,
  },
  {
    id: 'perfect-5',
    title: 'Perfectionist',
    description: 'Complete 5 conversations perfectly',
    icon: '✨',
    category: 'conversation',
    requirement: 5,
    progress: 0,
    unlocked: false,
  },
  
  // Vocabulary achievements
  {
    id: 'vocab-25',
    title: 'Word Collector',
    description: 'Learn 25 new words',
    icon: '📚',
    category: 'vocabulary',
    requirement: 25,
    progress: 0,
    unlocked: false,
  },
  {
    id: 'vocab-100',
    title: 'Vocabulary Master',
    description: 'Learn 100 new words',
    icon: '🎓',
    category: 'vocabulary',
    requirement: 100,
    progress: 0,
    unlocked: false,
  },
  
  // Streak achievements
  {
    id: 'streak-3',
    title: 'Getting Started',
    description: 'Practice 3 days in a row',
    icon: '🔥',
    category: 'streak',
    requirement: 3,
    progress: 0,
    unlocked: false,
  },
  {
    id: 'streak-7',
    title: 'Week Warrior',
    description: 'Practice 7 days in a row',
    icon: '💪',
    category: 'streak',
    requirement: 7,
    progress: 0,
    unlocked: false,
  },
  {
    id: 'streak-30',
    title: 'Dedicated Learner',
    description: 'Practice 30 days in a row',
    icon: '🏆',
    category: 'streak',
    requirement: 30,
    progress: 0,
    unlocked: false,
  },
  
  // Special achievements
  {
    id: 'restaurant-expert',
    title: 'Restaurant Expert',
    description: 'Complete all restaurant lessons',
    icon: '🍝',
    category: 'special',
    requirement: 1,
    progress: 0,
    unlocked: false,
  },
  {
    id: 'night-owl',
    title: 'Night Owl',
    description: 'Practice after midnight',
    icon: '🦉',
    category: 'special',
    requirement: 1,
    progress: 0,
    unlocked: false,
  },
  {
    id: 'early-bird',
    title: 'Early Bird',
    description: 'Practice before 6 AM',
    icon: '🐦',
    category: 'special',
    requirement: 1,
    progress: 0,
    unlocked: false,
  },
];

export const useAchievementsStore = create<AchievementsState>()(
  persist(
    (set, get) => ({
      achievements: defaultAchievements,
      totalXp: 0,
      currentStreak: 0,
      lastPracticeDate: null,
      conversationCount: 0,
      perfectConversations: 0,
      wordsLearned: 0,
      
      updateProgress: (achievementId, progress) => {
        set((state) => ({
          achievements: state.achievements.map(achievement => 
            achievement.id === achievementId
              ? { ...achievement, progress: Math.min(progress, achievement.requirement) }
              : achievement
          ),
        }));
      },
      
      unlockAchievement: (achievementId) => {
        set((state) => ({
          achievements: state.achievements.map(achievement => 
            achievement.id === achievementId
              ? { ...achievement, unlocked: true, unlockedAt: new Date().toISOString() }
              : achievement
          ),
        }));
        
        // Award bonus XP for unlocking
        get().addXp(100);
      },
      
      incrementConversations: (wasPerfect) => {
        set((state) => {
          const newCount = state.conversationCount + 1;
          const newPerfectCount = wasPerfect ? state.perfectConversations + 1 : state.perfectConversations;
          
          // Update achievements
          const updatedAchievements = state.achievements.map(achievement => {
            if (achievement.id === 'first-chat' && newCount >= 1 && !achievement.unlocked) {
              return { ...achievement, progress: 1, unlocked: true, unlockedAt: new Date().toISOString() };
            }
            if (achievement.id === 'chatty-10') {
              return { ...achievement, progress: Math.min(newCount, achievement.requirement) };
            }
            if (achievement.id === 'chatty-50') {
              return { ...achievement, progress: Math.min(newCount, achievement.requirement) };
            }
            if (achievement.id === 'perfect-5' && wasPerfect) {
              return { ...achievement, progress: Math.min(newPerfectCount, achievement.requirement) };
            }
            return achievement;
          });
          
          // Check for newly unlocked achievements
          updatedAchievements.forEach(achievement => {
            if (achievement.progress >= achievement.requirement && !achievement.unlocked) {
              get().unlockAchievement(achievement.id);
            }
          });
          
          return {
            conversationCount: newCount,
            perfectConversations: newPerfectCount,
            achievements: updatedAchievements,
          };
        });
      },
      
      updateStreak: () => {
        const today = new Date().toDateString();
        const lastPractice = get().lastPracticeDate;
        
        if (lastPractice === today) return; // Already practiced today
        
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayString = yesterday.toDateString();
        
        set((state) => {
          let newStreak = state.currentStreak;
          
          if (lastPractice === yesterdayString) {
            newStreak = state.currentStreak + 1;
          } else if (lastPractice !== today) {
            newStreak = 1; // Reset streak
          }
          
          // Update streak achievements
          const updatedAchievements = state.achievements.map(achievement => {
            if (achievement.id === 'streak-3' || achievement.id === 'streak-7' || achievement.id === 'streak-30') {
              return { ...achievement, progress: Math.min(newStreak, achievement.requirement) };
            }
            return achievement;
          });
          
          // Check for newly unlocked achievements
          updatedAchievements.forEach(achievement => {
            if (achievement.progress >= achievement.requirement && !achievement.unlocked) {
              get().unlockAchievement(achievement.id);
            }
          });
          
          return {
            currentStreak: newStreak,
            lastPracticeDate: today,
            achievements: updatedAchievements,
          };
        });
      },
      
      addXp: (amount) => {
        set((state) => ({ totalXp: state.totalXp + amount }));
      },
      
      incrementWordsLearned: (count) => {
        set((state) => {
          const newTotal = state.wordsLearned + count;
          
          // Update vocabulary achievements
          const updatedAchievements = state.achievements.map(achievement => {
            if (achievement.id === 'vocab-25' || achievement.id === 'vocab-100') {
              return { ...achievement, progress: Math.min(newTotal, achievement.requirement) };
            }
            return achievement;
          });
          
          // Check for newly unlocked achievements
          updatedAchievements.forEach(achievement => {
            if (achievement.progress >= achievement.requirement && !achievement.unlocked) {
              get().unlockAchievement(achievement.id);
            }
          });
          
          return {
            wordsLearned: newTotal,
            achievements: updatedAchievements,
          };
        });
      },
    }),
    {
      name: 'learning-app-achievements',
    }
  )
);
