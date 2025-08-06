import { prisma } from '@/lib/prisma'
import { ConceptReview, Prisma } from '@prisma/client'

export class SpacedRepetitionService {
  /**
   * Get concept reviews for a user
   */
  static async getConceptReviews(userId: string, conceptId?: string): Promise<ConceptReview[]> {
    try {
      const where: Prisma.ConceptReviewWhereInput = { userId }
      if (conceptId) {
        where.conceptId = conceptId
      }
      
      return await prisma.conceptReview.findMany({
        where,
        orderBy: { nextReviewAt: 'asc' }
      })
    } catch (error) {
      console.error('Error fetching concept reviews:', error)
      return []
    }
  }

  /**
   * Get reviews due for a user
   */
  static async getDueReviews(userId: string): Promise<ConceptReview[]> {
    try {
      return await prisma.conceptReview.findMany({
        where: {
          userId,
          nextReviewAt: {
            lte: new Date()
          }
        },
        orderBy: { nextReviewAt: 'asc' }
      })
    } catch (error) {
      console.error('Error fetching due reviews:', error)
      return []
    }
  }

  /**
   * Create or update a concept review
   */
  static async upsertConceptReview(
    userId: string,
    conceptId: string,
    data: {
      reviewCount?: number
      correctCount?: number
      nextReviewAt?: Date
      difficulty?: number
      interval?: number
    }
  ): Promise<ConceptReview | null> {
    try {
      return await prisma.conceptReview.upsert({
        where: {
          userId_conceptId: {
            userId,
            conceptId
          }
        },
        update: {
          ...data,
          lastReviewedAt: new Date()
        },
        create: {
          userId,
          conceptId,
          reviewCount: data.reviewCount || 1,
          correctCount: data.correctCount || 0,
          nextReviewAt: data.nextReviewAt || new Date(),
          difficulty: data.difficulty || 2.5,
          interval: data.interval || 1,
          lastReviewedAt: new Date()
        }
      })
    } catch (error) {
      console.error('Error upserting concept review:', error)
      return null
    }
  }

  /**
   * Update review after practice
   */
  static async updateReviewAfterPractice(
    userId: string,
    conceptId: string,
    correct: boolean,
    nextReviewAt: Date,
    difficulty: number,
    interval: number
  ): Promise<ConceptReview | null> {
    try {
      const existing = await prisma.conceptReview.findUnique({
        where: {
          userId_conceptId: {
            userId,
            conceptId
          }
        }
      })

      if (!existing) {
        return await this.upsertConceptReview(userId, conceptId, {
          reviewCount: 1,
          correctCount: correct ? 1 : 0,
          nextReviewAt,
          difficulty,
          interval
        })
      }

      return await prisma.conceptReview.update({
        where: {
          userId_conceptId: {
            userId,
            conceptId
          }
        },
        data: {
          reviewCount: { increment: 1 },
          correctCount: correct ? { increment: 1 } : existing.correctCount,
          nextReviewAt,
          difficulty,
          interval,
          lastReviewedAt: new Date()
        }
      })
    } catch (error) {
      console.error('Error updating review after practice:', error)
      return null
    }
  }
}
