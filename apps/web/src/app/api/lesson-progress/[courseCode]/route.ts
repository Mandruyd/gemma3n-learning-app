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
const courseCodeSchema = z.enum(availableLanguageCodes);

// Helper to verify auth and get user
async function verifyAuth(request: NextRequest): Promise<{ userId: string } | null> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user?.id) {
    return null;
  }

  return { userId: user.id };
}

// GET /api/lesson-progress/[courseCode] - Get lesson progress for a course
export async function GET(
  request: NextRequest,
  { params }: { params: { courseCode: string } }
) {
  try {
    // Verify authentication
    const auth = await verifyAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Validate course code
    const validationResult = courseCodeSchema.safeParse(params.courseCode);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid course code' },
        { status: 400 }
      );
    }

    const courseCode = validationResult.data;

    // Get user's lesson progress
    const progress = await UserLessonProgressService.getUserLessonProgress(
      auth.userId,
      courseCode
    );

    // Also get just the IDs for backward compatibility
    const completedIds = await UserLessonProgressService.getCompletedLessonIds(
      auth.userId,
      courseCode
    );
    const unlockedIds = await UserLessonProgressService.getUnlockedLessonIds(
      auth.userId,
      courseCode
    );

    return NextResponse.json({
      data: {
        progress,
        completedLessonIds: completedIds,
        unlockedLessonIds: unlockedIds
      },
      success: true
    });
  } catch (error) {
    console.error('GET /api/lesson-progress error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
