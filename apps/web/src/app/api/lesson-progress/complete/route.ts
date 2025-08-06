import { NextRequest, NextResponse } from 'next/server';
import { UserLessonProgressService } from '@/lib/services/user-lesson-progress-db';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '@/lib/languages';

// Get available language codes for validation
const availableLanguageCodes = SUPPORTED_LANGUAGES
  .filter(lang => lang.available)
  .map(lang => lang.code) as [LanguageCode, ...LanguageCode[]];

// Validation schema
const completeLessonSchema = z.object({
  lessonId: z.string().uuid(),
  courseCode: z.enum(availableLanguageCodes),
  xpEarned: z.number().min(0).max(100).optional(),
  score: z.number().min(0).max(100).optional()
});

// Helper to verify auth and get user
async function verifyAuth(request: NextRequest): Promise<{ userId: string } | null> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user?.id) {
    return null;
  }

  return { userId: user.id };
}

// POST /api/lesson-progress/complete - Mark a lesson as completed
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const auth = await verifyAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse and validate input
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON' },
        { status: 400 }
      );
    }

    const validationResult = completeLessonSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid input',
          details: validationResult.error.format()
        },
        { status: 400 }
      );
    }

    const { lessonId, courseCode, xpEarned, score } = validationResult.data;

    // Complete the lesson
    const progress = await UserLessonProgressService.completeLesson(
      auth.userId,
      lessonId,
      courseCode,
      xpEarned,
      score
    );

    if (!progress) {
      return NextResponse.json(
        { error: 'Failed to complete lesson' },
        { status: 500 }
      );
    }

    // Get next lesson to unlock
    const nextLessonId = await UserLessonProgressService.getNextLessonToUnlock(
      auth.userId,
      courseCode
    );

    if (nextLessonId) {
      await UserLessonProgressService.unlockLesson(
        auth.userId,
        nextLessonId,
        courseCode
      );
    }

    return NextResponse.json({
      data: {
        progress,
        nextLessonUnlocked: nextLessonId
      },
      success: true
    });
  } catch (error) {
    console.error('POST /api/lesson-progress/complete error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
