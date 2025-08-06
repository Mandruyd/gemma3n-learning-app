import { NextRequest, NextResponse } from 'next/server';
import { UserProgressService } from '@/lib/services/user-progress-db';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

// Input validation schemas
const updateProgressSchema = z.object({
  selectedLanguage: z.enum(['it', 'es']).optional(),
  totalXp: z.number().min(0).max(1000000).optional(),
  gems: z.number().min(0).max(100000).optional(),
  streak: z.number().min(0).max(10000).optional(),
  availableSkips: z.number().min(0).max(100).optional(),
  isWordBankEnabled: z.boolean().optional(),
  completedLessonsIt: z.array(z.string()).optional(),
  unlockedLessonsIt: z.array(z.string()).optional(),
  completedLessonsEs: z.array(z.string()).optional(),
  unlockedLessonsEs: z.array(z.string()).optional(),
  activeBoostMultiplier: z.number().min(1).max(5).optional(),
  boostEndTime: z.number().nullable().optional(),
  currentCourse: z.enum(['it', 'es']).optional(),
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

    // Convert boostEndTime to bigint if needed for Prisma
    const dataToUpdate = {
      ...validationResult.data,
      boostEndTime: validationResult.data.boostEndTime !== undefined 
        ? validationResult.data.boostEndTime === null 
          ? null 
          : BigInt(validationResult.data.boostEndTime)
        : undefined
    };

    // Update only the authenticated user's data
    const userProgress = await UserProgressService.upsertUserProgress(
      auth.userId, // Always use authenticated user's ID
      dataToUpdate as any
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

// PATCH /api/user-progress/xp or /api/user-progress/gems
export async function PATCH(request: NextRequest) {
  try {
    // Verify authentication
    const auth = await verifyAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { pathname } = new URL(request.url);
    let body;
    
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON' },
        { status: 400 }
      );
    }

    // Validate amount
    const amountSchema = z.object({
      amount: z.number().min(0).max(1000) // Prevent huge increments
    });

    const validation = amountSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      );
    }

    let updateResult;
    
    // Handle different patch operations
    if (pathname.endsWith('/xp')) {
      // Additional check: prevent too much XP at once
      if (validation.data.amount > 100) {
        console.warn(`User ${auth.userId} tried to add ${validation.data.amount} XP`);
        return NextResponse.json(
          { error: 'XP increment too large' },
          { status: 400 }
        );
      }
      
      updateResult = await UserProgressService.incrementXP(
        auth.userId,
        validation.data.amount
      );
    } else if (pathname.endsWith('/gems')) {
      // Additional check: prevent too many gems at once
      if (validation.data.amount > 50) {
        console.warn(`User ${auth.userId} tried to add ${validation.data.amount} gems`);
        return NextResponse.json(
          { error: 'Gem increment too large' },
          { status: 400 }
        );
      }
      
      updateResult = await UserProgressService.incrementGems(
        auth.userId,
        validation.data.amount
      );
    } else {
      return NextResponse.json(
        { error: 'Invalid endpoint' },
        { status: 404 }
      );
    }

    if (!updateResult) {
      return NextResponse.json(
        { error: 'Update failed' },
        { status: 500 }
      );
    }

    // Remove sensitive fields
    const { profileId, ...safeData } = updateResult;

    return NextResponse.json({ 
      data: safeData,
      success: true 
    });
  } catch (error) {
    console.error('PATCH /api/user-progress error:', error);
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
