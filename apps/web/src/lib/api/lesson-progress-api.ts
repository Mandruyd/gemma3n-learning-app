import { UserLessonProgress } from '@prisma/client';
import { LessonProgressWithLesson } from '@/lib/services/user-lesson-progress-db';

export interface LessonProgressResponse {
  progress: LessonProgressWithLesson[];
  completedLessonIds: string[];
  unlockedLessonIds: string[];
}

export class LessonProgressAPI {
  private static async fetchWithAuth(url: string, options?: RequestInit) {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Not authenticated - throw specific error
        throw new Error('Unauthorized: 401');
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response;
  }

  /**
   * Get lesson progress for a specific course
   */
  static async getLessonProgress(courseCode: string): Promise<LessonProgressResponse> {
    try {
      const response = await this.fetchWithAuth(`/api/lesson-progress/${courseCode}`);
      const data = await response.json();
      return data.data;
    } catch (error: any) {
      if (!error.message?.includes('401')) {
        console.error('Error fetching lesson progress:', error);
      }
      throw error;
    }
  }

  /**
   * Unlock a lesson
   */
  static async unlockLesson(lessonId: string, courseCode: string): Promise<UserLessonProgress> {
    try {
      const response = await this.fetchWithAuth('/api/lesson-progress/unlock', {
        method: 'POST',
        body: JSON.stringify({ lessonId, courseCode }),
      });
      const data = await response.json();
      return data.data;
    } catch (error: any) {
      if (!error.message?.includes('401')) {
        console.error('Error unlocking lesson:', error);
      }
      throw error;
    }
  }

  /**
   * Complete a lesson
   */
  static async completeLesson(
    lessonId: string,
    courseCode: string,
    xpEarned?: number,
    score?: number
  ): Promise<{ progress: UserLessonProgress; nextLessonUnlocked: string | null }> {
    try {
      const response = await this.fetchWithAuth('/api/lesson-progress/complete', {
        method: 'POST',
        body: JSON.stringify({ lessonId, courseCode, xpEarned, score }),
      });
      const data = await response.json();
      return data.data;
    } catch (error: any) {
      if (!error.message?.includes('401')) {
        console.error('Error completing lesson:', error);
      }
      throw error;
    }
  }

  /**
   * Check if a lesson is unlocked (client-side check)
   */
  static async isLessonUnlocked(lessonId: string, courseCode: string): Promise<boolean> {
    try {
      const progressData = await this.getLessonProgress(courseCode);
      return progressData.unlockedLessonIds.includes(lessonId);
    } catch (error: any) {
      if (!error.message?.includes('401')) {
        console.error('Error checking lesson unlock status:', error);
      }
      return false;
    }
  }

  /**
   * Get completed lesson count for a course
   */
  static async getCompletedLessonCount(courseCode: string): Promise<number> {
    try {
      const progressData = await this.getLessonProgress(courseCode);
      return progressData.completedLessonIds.length;
    } catch (error: any) {
      if (!error.message?.includes('401')) {
        console.error('Error getting completed lesson count:', error);
      }
      return 0;
    }
  }

  /**
   * Get unlocked lesson count for a course
   */
  static async getUnlockedLessonCount(courseCode: string): Promise<number> {
    try {
      const progressData = await this.getLessonProgress(courseCode);
      return progressData.unlockedLessonIds.length;
    } catch (error: any) {
      if (!error.message?.includes('401')) {
        console.error('Error getting unlocked lesson count:', error);
      }
      return 0;
    }
  }
}
