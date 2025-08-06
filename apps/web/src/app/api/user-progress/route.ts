import { NextRequest, NextResponse } from 'next/server';
import { UserProgressService } from '@/lib/services/user-progress-db';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '@/lib/languages';

// Get available language codes for validation
const availableLanguageCodes = SUPPORTED_LANGUAGES
  .filter(lang => lang.available)
  .map(lang => lang.code) as [LanguageCode, ...LanguageCode[]];

// Input validation schemas
const updateProgressSchema = z.object({
  selectedLanguage: z.enum(availableLanguageCodes).optional(),
  totalXp: z.number().min(0).max(1000000).optional(),
  gems: z.number().min(0).max(100000).optional(),
  streak: z.number().min(0).max(10000).optional(),
  availableSkips: z.number().min(0).max(100).optional(),
  isWordBankEnabled: z.boolean().optional(),
  activeBoostMultiplier: z.number().min(1).max(5).optional(),
  boostEndTime: z.number().nullable().optional(),
  currentCourse: z.enum(availableLanguageCodes).optional(),
  preferredStudyTime: z.string().optional(),
  studyRemindersEnabled: z.boolean().optional(),
});

// Helper to verify auth and get user
async function verifyAuth(request: NextRequest): Promise<{ userId: string } | null> {
  const authHeader = request.headers.get('authorization');
  
  // First check for Bearer token (for API calls)
  if (authHeader?.startsWith('Bearer ')) {
    const supabase = await createClient();
    const token = authHeader.substring(7);
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (!error && user?.id) {
      return { userId: user.id };
    }
  }
  
  // If no Bearer token, check cookies (for browser requests)
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user?.id) {
    return null;
  }

  return { userId: user.id };
}

// GET /api/user-progress
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const auth = await verifyAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's own data only
    const userProgress = await UserProgressService.getUserProgress(auth.userId);
    
    if (!userProgress) {
      // Return empty data instead of error for better UX
      return NextResponse.json({ 
        data: null,
        message: 'No progress found' 
      });
    }

    // Double-check user can only see their own data
    if (userProgress.userId !== auth.userId) {
      console.error(`Security: User ${auth.userId} tried to access ${userProgress.userId}'s data`);
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Remove sensitive fields before sending
    const { profileId, ...safeData } = userProgress;

    return NextResponse.json({ 
      data: safeData,
      success: true 
    });
  } catch (error) {
    console.error('GET /api/user-progress error:', error);
    // Don't expose internal errors
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/user-progress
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

    // Validate input data
    const validationResult = updateProgressSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid input',
          details: validationResult.error.format()
        },
        { status: 400 }
      );
    }

    // Handle date string conversion and field mapping for database
    const dataToUpdate: any = {};
    
    // Map fields from request to database format
    if (validationResult.data.selectedLanguage !== undefined) {
      dataToUpdate.selectedLanguage = validationResult.data.selectedLanguage;
    }
    if (validationResult.data.totalXp !== undefined) {
      dataToUpdate.totalXp = validationResult.data.totalXp;
    }
    if (validationResult.data.gems !== undefined) {
      dataToUpdate.gems = validationResult.data.gems;
    }
    if (validationResult.data.streak !== undefined) {
      dataToUpdate.streak = validationResult.data.streak;
    }
    if (validationResult.data.availableSkips !== undefined) {
      dataToUpdate.availableSkips = validationResult.data.availableSkips;
    }
    if (validationResult.data.isWordBankEnabled !== undefined) {
      dataToUpdate.isWordBankEnabled = validationResult.data.isWordBankEnabled;
    }
    if (validationResult.data.activeBoostMultiplier !== undefined) {
      dataToUpdate.activeBoostMultiplier = validationResult.data.activeBoostMultiplier;
    }
    if (validationResult.data.boostEndTime !== undefined) {
      dataToUpdate.boostEndTime = validationResult.data.boostEndTime === null 
        ? null 
        : BigInt(validationResult.data.boostEndTime);
    }
    
    // Add lastCompletedDate handling
    if (body.lastCompletedDate !== undefined) {
      dataToUpdate.lastCompletedDate = body.lastCompletedDate ? new Date(body.lastCompletedDate) : null;
    }

    // Update only the authenticated user's data
    const userProgress = await UserProgressService.upsertUserProgress(
      auth.userId, // Always use authenticated user's ID
      dataToUpdate
    );

    // Remove sensitive fields
    const { profileId, ...safeData } = userProgress;

    return NextResponse.json({ 
      data: safeData,
      success: true 
    });
  } catch (error) {
    console.error('POST /api/user-progress error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


// DELETE method should not be allowed
export async function DELETE(request: NextRequest) {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
