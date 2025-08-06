import { prisma } from '@/lib/prisma'
import { UserProgress, Prisma } from '@prisma/client'

export class UserProgressService {
  /**
   * Get the first lesson UUID for a course
   */
  static async getFirstLessonUuid(courseCode: string): Promise<string | null> {
    try {
      const firstLesson = await prisma.lesson.findFirst({
        where: {
          chapter: {
            section: {
              course: {
                code: courseCode
              }
            }
          }
        },
        orderBy: [
          { chapter: { section: { order: 'asc' } } },
          { chapter: { order: 'asc' } },
          { order: 'asc' }
        ]
      });
      return firstLesson?.id || null;
    } catch (error) {
      console.error(`Error fetching first lesson for ${courseCode}:`, error);
      return null;
    }
  }

  /**
   * Get user progress by user ID
   */
  static async getUserProgress(userId: string): Promise<UserProgress | null> {
    try {
      return await prisma.userProgress.findUnique({
        where: { userId },
        include: {
          profile: true
        }
      })
    } catch (error) {
      console.error('Error fetching user progress:', error)
      return null
    }
  }

  /**
   * Create or update user progress
   */
  static async upsertUserProgress(
    userId: string,
    data: Partial<Omit<UserProgress, 'userId' | 'createdAt'>>
  ): Promise<UserProgress> {
    // Map the data to match Prisma schema field names
    const updateData: any = {}
    
    if (data.selectedLanguage !== undefined) updateData.selectedLanguage = data.selectedLanguage
    if (data.totalXp !== undefined) updateData.totalXp = data.totalXp
    if (data.gems !== undefined) updateData.gems = data.gems
    if (data.streak !== undefined) updateData.streak = data.streak
    if (data.lastCompletedDate !== undefined) updateData.lastCompletedDate = data.lastCompletedDate
    if (data.availableSkips !== undefined) updateData.availableSkips = data.availableSkips
    if (data.isWordBankEnabled !== undefined) updateData.isWordBankEnabled = data.isWordBankEnabled
    if (data.completedLessonsIt !== undefined) updateData.completedLessonsIt = data.completedLessonsIt
    if (data.unlockedLessonsIt !== undefined) updateData.unlockedLessonsIt = data.unlockedLessonsIt
    if (data.completedLessonsEs !== undefined) updateData.completedLessonsEs = data.completedLessonsEs
    if (data.unlockedLessonsEs !== undefined) updateData.unlockedLessonsEs = data.unlockedLessonsEs
    if (data.completedLessonsRo !== undefined) updateData.completedLessonsRo = data.completedLessonsRo
    if (data.unlockedLessonsRo !== undefined) updateData.unlockedLessonsRo = data.unlockedLessonsRo
    if (data.activeBoostMultiplier !== undefined) updateData.activeBoostMultiplier = data.activeBoostMultiplier
    if (data.boostEndTime !== undefined) updateData.boostEndTime = data.boostEndTime
    if (data.lessonsCompletedToday !== undefined) updateData.lessonsCompletedToday = data.lessonsCompletedToday
    if (data.xpEarnedToday !== undefined) updateData.xpEarnedToday = data.xpEarnedToday
    if (data.dailyProgress !== undefined) updateData.dailyProgress = data.dailyProgress
    if (data.dailyQuests !== undefined) updateData.dailyQuests = data.dailyQuests
    if (data.lastLessonResult !== undefined) updateData.lastLessonResult = data.lastLessonResult
    if (data.lastQuestResetDate !== undefined) updateData.lastQuestResetDate = data.lastQuestResetDate
    if (data.currentCourse !== undefined) updateData.currentCourse = data.currentCourse
    if (data.coursesProgress !== undefined) updateData.coursesProgress = data.coursesProgress
    if (data.achievements !== undefined) updateData.achievements = data.achievements
    if (data.totalStudyTime !== undefined) updateData.totalStudyTime = data.totalStudyTime
    if (data.lastStudySession !== undefined) updateData.lastStudySession = data.lastStudySession
    if (data.preferredStudyTime !== undefined) updateData.preferredStudyTime = data.preferredStudyTime
    if (data.studyRemindersEnabled !== undefined) updateData.studyRemindersEnabled = data.studyRemindersEnabled

    updateData.updatedAt = new Date()

    // Get first lesson UUIDs for each course if creating new user
    const firstLessonIt = await this.getFirstLessonUuid('it');
    const firstLessonEs = await this.getFirstLessonUuid('es');
    const firstLessonRo = await this.getFirstLessonUuid('ro');

    return await prisma.userProgress.upsert({
      where: { userId },
      update: updateData,
      create: {
        userId,
        ...updateData,
        // Set defaults for required fields on create
        selectedLanguage: updateData.selectedLanguage || 'it',
        totalXp: updateData.totalXp || 0,
        gems: updateData.gems || 0,
        streak: updateData.streak || 0,
        availableSkips: updateData.availableSkips || 0,
        activeBoostMultiplier: updateData.activeBoostMultiplier || 1,
        lessonsCompletedToday: updateData.lessonsCompletedToday || 0,
        isWordBankEnabled: updateData.isWordBankEnabled ?? true,
        completedLessonsIt: updateData.completedLessonsIt || [],
        unlockedLessonsIt: updateData.unlockedLessonsIt || (firstLessonIt ? [firstLessonIt] : []),
        completedLessonsEs: updateData.completedLessonsEs || [],
        unlockedLessonsEs: updateData.unlockedLessonsEs || (firstLessonEs ? [firstLessonEs] : []),
        completedLessonsRo: updateData.completedLessonsRo || [],
        unlockedLessonsRo: updateData.unlockedLessonsRo || (firstLessonRo ? [firstLessonRo] : []),
        currentCourse: updateData.currentCourse || 'it',
        coursesProgress: updateData.coursesProgress || {},
        achievements: updateData.achievements || [],
        totalStudyTime: updateData.totalStudyTime || 0,
        preferredStudyTime: updateData.preferredStudyTime || 'anytime',
        studyRemindersEnabled: updateData.studyRemindersEnabled ?? true,
      },
    })
  }

  /**
   * Update specific fields of user progress
   */
  static async updateUserProgress(
    userId: string,
    data: Partial<Omit<UserProgress, 'userId' | 'createdAt' | 'profileId'>>
  ): Promise<UserProgress | null> {
    try {
      // Remove any fields that shouldn't be updated directly
      const { profileId, ...updateData } = data as any
      
      return await prisma.userProgress.update({
        where: { userId },
        data: {
          ...updateData,
          updatedAt: new Date()
        }
      })
    } catch (error) {
      console.error('Error updating user progress:', error)
      return null
    }
  }

  /**
   * Increment XP
   */
  static async incrementXP(userId: string, amount: number): Promise<UserProgress | null> {
    try {
      return await prisma.userProgress.update({
        where: { userId },
        data: {
          totalXp: { increment: amount },
          xpEarnedToday: { increment: amount },
          updatedAt: new Date()
        }
      })
    } catch (error) {
      console.error('Error incrementing XP:', error)
      return null
    }
  }

  /**
   * Increment gems
   */
  static async incrementGems(userId: string, amount: number): Promise<UserProgress | null> {
    try {
      return await prisma.userProgress.update({
        where: { userId },
        data: {
          gems: { increment: amount },
          updatedAt: new Date()
        }
      })
    } catch (error) {
      console.error('Error incrementing gems:', error)
      return null
    }
  }

  /**
   * Delete user progress (for cleanup)
   */
  static async deleteUserProgress(userId: string): Promise<boolean> {
    try {
      await prisma.userProgress.delete({
        where: { userId }
      })
      return true
    } catch (error) {
      console.error('Error deleting user progress:', error)
      return false
    }
  }
}
