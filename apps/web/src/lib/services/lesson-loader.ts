// Service for loading lessons from split files
import { LanguageCode } from '../languages';

export interface LessonData {
  id: string;
  title: string;
  icon: string;
  xpReward: number;
  gemRewardOnCompletion: number;
  exercises: any[];
}

export interface SectionData {
  id: string;
  title: string;
  description: string;
  lessonIds: string[];
  tooltipSentences: {
    english: string;
    italian?: string;
    spanish?: string;
  }[];
}

export class LessonLoaderService {
  private sectionsCache: Map<string, SectionData[]> = new Map();
  private lessonsCache: Map<string, LessonData> = new Map();

  // Load sections for a language
  async loadSections(language: LanguageCode): Promise<SectionData[]> {
    const cacheKey = `sections-${language}`;
    
    // Check cache first
    if (this.sectionsCache.has(cacheKey)) {
      return this.sectionsCache.get(cacheKey)!;
    }

    try {
      // Use the new API endpoint
      const response = await fetch(`/api/sections/${language}`);
      const data = await response.json();
      const sections = data.sections || [];
      
      this.sectionsCache.set(cacheKey, sections);
      return sections;
    } catch (error) {
      console.error(`Error loading sections for ${language}:`, error);
      return [];
    }
  }

  // Load a specific lesson
  async loadLesson(lessonId: string, language: LanguageCode): Promise<LessonData | null> {
    const cacheKey = `${language}-${lessonId}`;
    
    // Check cache first
    if (this.lessonsCache.has(cacheKey)) {
      return this.lessonsCache.get(cacheKey)!;
    }

    try {
      // Use the new API endpoint
      const response = await fetch(`/api/lessons/${language}/${lessonId}`);
      if (!response.ok) {
        // Try fallback to old integrated file for backward compatibility
        return await this.loadLessonFromIntegratedFile(lessonId, language);
      }
      
      const lesson = await response.json();
      this.lessonsCache.set(cacheKey, lesson);
      return lesson;
    } catch (error) {
      console.error(`Error loading lesson ${lessonId} for ${language}:`, error);
      // Try fallback to old integrated file
      return await this.loadLessonFromIntegratedFile(lessonId, language);
    }
  }

  // Fallback method for backward compatibility
  private async loadLessonFromIntegratedFile(lessonId: string, language: LanguageCode): Promise<LessonData | null> {
    try {
      const response = await fetch(`/data/lessons_${language}_structured.json`);
      const data = await response.json();
      const lesson = data.lessons.find((l: any) => l.id === lessonId);
      
      if (lesson) {
        const cacheKey = `${language}-${lessonId}`;
        this.lessonsCache.set(cacheKey, lesson);
        return lesson;
      }
      
      return null;
    } catch (error) {
      console.error('Error loading from integrated file:', error);
      return null;
    }
  }

  // Load multiple lessons
  async loadLessons(lessonIds: string[], language: LanguageCode): Promise<LessonData[]> {
    const lessons = await Promise.all(
      lessonIds.map(id => this.loadLesson(id, language))
    );
    
    return lessons.filter(lesson => lesson !== null) as LessonData[];
  }

  // Clear cache (useful for development)
  clearCache() {
    this.sectionsCache.clear();
    this.lessonsCache.clear();
  }

  // Get lesson metadata without loading exercises
  async getLessonMetadata(lessonId: string, language: LanguageCode): Promise<Omit<LessonData, 'exercises'> | null> {
    const lesson = await this.loadLesson(lessonId, language);
    if (!lesson) return null;

    return {
      id: lesson.id,
      title: lesson.title,
      icon: lesson.icon,
      xpReward: lesson.xpReward,
      gemRewardOnCompletion: lesson.gemRewardOnCompletion
    };
  }
}

// Export singleton instance
export const lessonLoader = new LessonLoaderService();
