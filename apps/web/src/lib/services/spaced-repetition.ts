import { SpacedRepetitionService } from './spaced-repetition-db';

// SM-2 algorithm implementation
function calculateSpacedRepetition(
  quality: number,
  repetitions: number,
  previousInterval: number,
  previousEaseFactor: number
) {
  let interval: number;
  let easeFactor: number;

  easeFactor = Math.max(1.3, previousEaseFactor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(previousInterval * easeFactor);
    }
    repetitions += 1;
  }

  return { interval, repetitions, easeFactor };
}

export async function scheduleReview(userId: string, conceptId: string, quality: number) {
  // Get existing review data
  const reviews = await SpacedRepetitionService.getConceptReviews(userId, conceptId);
  const existingReview = reviews[0];

  const currentInterval = existingReview?.interval || 1;
  const currentDifficulty = existingReview?.difficulty || 2.5;
  const reviewCount = existingReview?.reviewCount || 0;

  // Calculate new interval using SM-2
  const { interval, easeFactor } = calculateSpacedRepetition(
    quality,
    reviewCount,
    currentInterval,
    currentDifficulty
  );

  // Calculate next review date
  const nextReviewAt = new Date();
  nextReviewAt.setDate(nextReviewAt.getDate() + interval);

  // Update the review in database
  await SpacedRepetitionService.updateReviewAfterPractice(
    userId,
    conceptId,
    quality >= 3, // correct if quality is 3 or higher
    nextReviewAt,
    easeFactor,
    interval
  );

  return { nextReviewAt, interval };
}

export async function getDueReviews(userId: string) {
  return await SpacedRepetitionService.getDueReviews(userId);
}

export async function initializeConceptReview(userId: string, conceptId: string) {
  return await SpacedRepetitionService.upsertConceptReview(userId, conceptId, {
    reviewCount: 0,
    correctCount: 0,
    nextReviewAt: new Date(),
    difficulty: 2.5,
    interval: 1
  });
}

// Track concepts from exercises
export async function trackConceptFromExercise(
  userId: string,
  exerciseType: string,
  isCorrect: boolean,
  concepts: string[]
) {
  for (const concept of concepts) {
    const quality = isCorrect ? 4 : 2; // Simple quality mapping
    await scheduleReview(userId, concept, quality);
  }
}

// Export the service for direct use if needed
export { SpacedRepetitionService };
