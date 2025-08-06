import { prisma } from '@/lib/prisma'
import { UserLessonProgress, Prisma } from '@prisma/client'

export type LessonStatus = 'locked' | 'unlocked' | 'completed'

export interface LessonProgressWithLesson extends UserLessonProgress {
  lesson: {
    id: string
    code: string
    title: string
    order: number
    chapter: {
      id: string
      code: string
      order: number
      section: {
        id: string
        code: string
        order: number
      }
    }
  }
}

export class UserLessonProgressService {
  /**
   * Get all lesson progress for a user in a specific course
   */
  static async getUserLessonProgress(
    userId: string,
    courseCode: string
  ): Promise<LessonProgressWithLesson[]> {
    try {
      return await prisma.userLessonProgress.findMany({
        where: {
          userId,
          courseCode
        },
        include: {
          lesson: {
            include: {
              chapter: {
                include: {
                  section: true
                }
              }
            }
          }
        },
        orderBy: [
          { lesson: { chapter: { section: { order: 'asc' } } } },
          { lesson: { chapter: { order: 'asc' } } },
          { lesson: { order: 'asc' } }
        ]
      })
    } catch (error) {
      console.error('Error fetching user lesson progress:', error)
      return []
    }
  }

  /**
   * Get completed lesson IDs for a user in a course
   */
  static async getCompletedLessonIds(
    userId: string,
    courseCode: string
  ): Promise<string[]> {
    try {
      const completed = await prisma.userLessonProgress.findMany({
        where: {
          userId,
          courseCode,
          status: 'completed'
        },
        select: {
          lessonId: true
        }
      })
      return completed.map(p => p.lessonId)
    } catch (error) {
      console.error('Error fetching completed lessons:', error)
      return []
    }
  }

  /**
   * Get unlocked lesson IDs for a user in a course
   */
  static async getUnlockedLessonIds(
    userId: string,
    courseCode: string
  ): Promise<string[]> {
    try {
      const unlocked = await prisma.userLessonProgress.findMany({
        where: {
          userId,
          courseCode,
          status: { in: ['unlocked', 'completed'] }
        },
        select: {
          lessonId: true
        }
      })
      return unlocked.map(p => p.lessonId)
    } catch (error) {
      console.error('Error fetching unlocked lessons:', error)
      return []
    }
  }

  /**
   * Check if a lesson is unlocked for a user
   */
  static async isLessonUnlocked(
    userId: string,
    lessonId: string
  ): Promise<boolean> {
    try {
      const progress = await prisma.userLessonProgress.findUnique({
        where: {
          userId_lessonId: {
            userId,
            lessonId
          }
        }
      })
      return progress?.status === 'unlocked' || progress?.status === 'completed'
    } catch (error) {
      console.error('Error checking lesson unlock status:', error)
      return false
    }
  }

  /**
   * Unlock a lesson for a user
   */
  static async unlockLesson(
    userId: string,
    lessonId: string,
    courseCode: string
  ): Promise<UserLessonProgress | null> {
    try {
      return await prisma.userLessonProgress.upsert({
        where: {
          userId_lessonId: {
            userId,
            lessonId
          }
        },
        update: {
          // If already exists, only update if currently locked
          status: 'unlocked',
          unlockedAt: new Date()
        },
        create: {
          userId,
          lessonId,
          courseCode,
          status: 'unlocked',
          unlockedAt: new Date()
        }
      })
    } catch (error) {
      console.error('Error unlocking lesson:', error)
      return null
    }
  }

  /**
   * Mark a lesson as completed for a user
   */
  static async completeLesson(
    userId: string,
    lessonId: string,
    courseCode: string,
    xpEarned: number = 15,
    score?: number
  ): Promise<UserLessonProgress | null> {
    try {
      return await prisma.userLessonProgress.upsert({
        where: {
          userId_lessonId: {
            userId,
            lessonId
          }
        },
        update: {
          status: 'completed',
          completedAt: new Date(),
          xpEarned,
          score,
          metadata: {
            lastAttempt: new Date().toISOString()
          }
        },
        create: {
          userId,
          lessonId,
          courseCode,
          status: 'completed',
          completedAt: new Date(),
          unlockedAt: new Date(),
          xpEarned,
          score
        }
      })
    } catch (error) {
      console.error('Error completing lesson:', error)
      return null
    }
  }

  /**
   * Get the next lesson to unlock for a user in a course
   */
  static async getNextLessonToUnlock(
    userId: string,
    courseCode: string
  ): Promise<string | null> {
    try {
      // Get all lessons in the course in order
      const allLessons = await prisma.lesson.findMany({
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
        ],
        select: {
          id: true
        }
      })

      // Get user's progress
      const userProgress = await prisma.userLessonProgress.findMany({
        where: {
          userId,
          courseCode
        },
        select: {
          lessonId: true,
          status: true
        }
      })

      const progressMap = new Map(
        userProgress.map(p => [p.lessonId, p.status])
      )

      // Find first lesson that's not unlocked
      for (const lesson of allLessons) {
        const status = progressMap.get(lesson.id)
        if (!status || status === 'locked') {
          return lesson.id
        }
      }

      return null // All lessons unlocked
    } catch (error) {
      console.error('Error getting next lesson to unlock:', error)
      return null
    }
  }

  /**
   * Unlock first lesson in a course for a user (when starting a new language)
   */
  static async unlockFirstLesson(
    userId: string,
    courseCode: string
  ): Promise<UserLessonProgress | null> {
    try {
      // Get first lesson in the course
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
      })

      if (!firstLesson) {
        console.error(`No lessons found for course ${courseCode}`)
        return null
      }

      return await this.unlockLesson(userId, firstLesson.id, courseCode)
    } catch (error) {
      console.error('Error unlocking first lesson:', error)
      return null
    }
  }

  /**
   * Migrate language-specific progress to new structure
   */
  static async migrateUserProgress(
    userId: string,
    courseCode: 'it' | 'es' | 'ro',
    completedLessonCodes: string[],
    unlockedLessonCodes: string[]
  ): Promise<void> {
    try {
      // Get lesson IDs from codes
      const lessons = await prisma.lesson.findMany({
        where: {
          code: { in: [...completedLessonCodes, ...unlockedLessonCodes] },
          chapter: {
            section: {
              course: {
                code: courseCode
              }
            }
          }
        },
        select: {
          id: true,
          code: true
        }
      })

      const lessonMap = new Map(lessons.map(l => [l.code, l.id]))

      // Create progress records
      const progressRecords: Prisma.UserLessonProgressCreateManyInput[] = []

      // Add completed lessons
      for (const code of completedLessonCodes) {
        const lessonId = lessonMap.get(code)
        if (lessonId) {
          progressRecords.push({
            userId,
            lessonId,
            courseCode,
            status: 'completed',
            completedAt: new Date(),
            unlockedAt: new Date(),
            xpEarned: 15
          })
        }
      }

      // Add unlocked but not completed lessons
      for (const code of unlockedLessonCodes) {
        if (!completedLessonCodes.includes(code)) {
          const lessonId = lessonMap.get(code)
          if (lessonId) {
            progressRecords.push({
              userId,
              lessonId,
              courseCode,
              status: 'unlocked',
              unlockedAt: new Date()
            })
          }
        }
      }

      // Insert all records (skip duplicates)
      if (progressRecords.length > 0) {
        await prisma.userLessonProgress.createMany({
          data: progressRecords,
          skipDuplicates: true
        })
      }
    } catch (error) {
      console.error('Error migrating user progress:', error)
    }
  }

  /**
   * Delete all progress for a user (for cleanup)
   */
  static async deleteUserProgress(userId: string): Promise<boolean> {
    try {
      await prisma.userLessonProgress.deleteMany({
        where: { userId }
      })
      return true
    } catch (error) {
      console.error('Error deleting user lesson progress:', error)
      return false
    }
  }
}
