import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type AIProvider = 'ollama';

interface SettingsState {
  // Difficulty settings
  difficulty: DifficultyLevel;
  vocabularyConstraints: boolean;
  showHints: boolean;
  autoTranslate: boolean;
  
  // Display settings
  fontSize: 'small' | 'medium' | 'large';
  showTypingIndicator: boolean;
  
  // Learning preferences
  dailyGoal: number; // minutes per day
  reminderEnabled: boolean;
  reminderTime: string; // HH:MM format
  
  // AI settings
  aiProvider: AIProvider;
  selectedModel: string; // For Ollama models like 'gemma3n:e4b', 'gemma2:2b', etc.
  
  // Assistant settings
  autoSaveChats: boolean;
  
  // Actions
  setDifficulty: (difficulty: DifficultyLevel) => void;
  toggleVocabularyConstraints: () => void;
  toggleShowHints: () => void;
  toggleAutoTranslate: () => void;
  setFontSize: (size: 'small' | 'medium' | 'large') => void;
  toggleTypingIndicator: () => void;
  setDailyGoal: (minutes: number) => void;
  toggleReminder: () => void;
  setReminderTime: (time: string) => void;
  setSelectedModel: (model: string) => void;
  toggleAutoSaveChats: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      // Default values
      difficulty: 'beginner',
      vocabularyConstraints: true,
      showHints: true,
      autoTranslate: false,
      fontSize: 'medium',
      showTypingIndicator: true,
      dailyGoal: 30,
      reminderEnabled: false,
      reminderTime: '18:00',
      
      // AI settings defaults
      aiProvider: 'ollama', // Use Ollama as default since we have gemma3n:e4b available
      selectedModel: 'gemma3n:e4b', // Correct model name for Ollama
      
      // Assistant settings defaults
      autoSaveChats: false,
      
      // Actions
      setDifficulty: (difficulty) => set({ difficulty }),
      toggleVocabularyConstraints: () => set((state) => ({ 
        vocabularyConstraints: !state.vocabularyConstraints 
      })),
      toggleShowHints: () => set((state) => ({ 
        showHints: !state.showHints 
      })),
      toggleAutoTranslate: () => set((state) => ({ 
        autoTranslate: !state.autoTranslate 
      })),
      setFontSize: (fontSize) => set({ fontSize }),
      toggleTypingIndicator: () => set((state) => ({ 
        showTypingIndicator: !state.showTypingIndicator 
      })),
      setDailyGoal: (dailyGoal) => set({ dailyGoal }),
      toggleReminder: () => set((state) => ({ 
        reminderEnabled: !state.reminderEnabled 
      })),
      setReminderTime: (reminderTime) => set({ reminderTime }),
      
      // AI actions
      setSelectedModel: (selectedModel) => set({ selectedModel }),
      
      // Assistant actions
      toggleAutoSaveChats: () => set((state) => ({ 
        autoSaveChats: !state.autoSaveChats 
      })),
    }),
    {
      name: 'learning-app-settings',
    }
  )
);
