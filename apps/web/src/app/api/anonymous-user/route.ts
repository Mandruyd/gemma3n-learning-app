/**
 * Anonymous User API Route
 * 
 * Handles initialization and management of anonymous users for the lite version.
 * This endpoint allows creating a user record with a large ID without authentication.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateLargeUserId, isValidLargeUserId } from '@/lib/user-id-generator';
import { UserProgressService } from '@/lib/services/user-progress-db';

// Schema for anonymous user initialization
const AnonymousUserInitSchema = z.object({
  selectedLanguage: z.enum(['it', 'es', 'ro']).optional().default('it'),
  userAgent: z.string().optional(),
  timezone: z.string().optional(),
});

// Schema for anonymous user update
const AnonymousUserUpdateSchema = z.object({
  userId: z.string().refine(isValidLargeUserId, {
    message: 'Invalid anonymous user ID format',
  }),
  selectedLanguage: z.enum(['it', 'es', 'ro']).optional(),
  totalXp: z.number().min(0).max(100000).optional(),
  gems: z.number().min(0).max(10000).optional(),
  streak: z.number().min(0).max(1000).optional(),
  availableSkips: z.number().min(0).max(100).optional(),
  isWordBankEnabled: z.boolean().optional(),
  completedLessons: z.array(z.string()).optional(),
  unlockedLessons: z.array(z.string()).optional(),
});

/**
 * POST /api/anonymous-user - Initialize new anonymous user
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validationResult = AnonymousUserInitSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid input',
          details: validationResult.error.errors 
        },
        { status: 400 }
      );
    }

    const { selectedLanguage, userAgent, timezone } = validationResult.data;

    // Generate new anonymous user ID
    const userId = generateLargeUserId();

    try {
      // Create user progress record with the large ID
      const userProgress = await UserProgressService.upsertUserProgress(userId, {
        selectedLanguage,
        totalXp: 0,
        gems: 0,
        streak: 0,
        availableSkips: 0,
        isWordBankEnabled: true,
        completedLessonsIt: selectedLanguage === 'it' ? [] : undefined,
        unlockedLessonsIt: selectedLanguage === 'it' ? [] : undefined,
        completedLessonsEs: selectedLanguage === 'es' ? [] : undefined,
        unlockedLessonsEs: selectedLanguage === 'es' ? [] : undefined,
        completedLessonsRo: selectedLanguage === 'ro' ? [] : undefined,
        unlockedLessonsRo: selectedLanguage === 'ro' ? [] : undefined,
        currentCourse: selectedLanguage,
      });

      // Also create a basic profile entry for the anonymous user
      // Note: This would need to be adapted based on your schema
      // For now, we'll just return the user progress data

      return NextResponse.json({
        success: true,
        data: {
          userId,
          selectedLanguage,
          totalXp: userProgress.totalXp,
          gems: userProgress.gems,
          streak: userProgress.streak,
          availableSkips: userProgress.availableSkips,
          isWordBankEnabled: userProgress.isWordBankEnabled,
          completedLessons: getCompletedLessonsForLanguage(userProgress, selectedLanguage),
          unlockedLessons: getUnlockedLessonsForLanguage(userProgress, selectedLanguage),
          createdAt: new Date().toISOString(),
        }
      });

    } catch (dbError) {
      console.error('Database error creating anonymous user:', dbError);
      return NextResponse.json(
        { error: 'Failed to create user record' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('POST /api/anonymous-user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/anonymous-user - Update anonymous user progress
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const validationResult = AnonymousUserUpdateSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid input',
          details: validationResult.error.errors 
        },
        { status: 400 }
      );
    }

    const { userId, ...updateData } = validationResult.data;

    // Check if user exists and is anonymous
    const existingProgress = await UserProgressService.getUserProgress(userId);
    if (!existingProgress) {
      return NextResponse.json(
        { error: 'Anonymous user not found' },
        { status: 404 }
      );
    }

    // Update the progress
    const updatedProgress = await UserProgressService.updateUserProgress(userId, {
      selectedLanguage: updateData.selectedLanguage,
      totalXp: updateData.totalXp,
      gems: updateData.gems,
      streak: updateData.streak,
      availableSkips: updateData.availableSkips,
      isWordBankEnabled: updateData.isWordBankEnabled,
      // Map lesson arrays to appropriate language fields
      ...(updateData.completedLessons && updateData.selectedLanguage === 'it' && {
        completedLessonsIt: updateData.completedLessons
      }),
      ...(updateData.unlockedLessons && updateData.selectedLanguage === 'it' && {
        unlockedLessonsIt: updateData.unlockedLessons
      }),
      ...(updateData.completedLessons && updateData.selectedLanguage === 'es' && {
        completedLessonsEs: updateData.completedLessons
      }),
      ...(updateData.unlockedLessons && updateData.selectedLanguage === 'es' && {
        unlockedLessonsEs: updateData.unlockedLessons
      }),
      ...(updateData.completedLessons && updateData.selectedLanguage === 'ro' && {
        completedLessonsRo: updateData.completedLessons
      }),
      ...(updateData.unlockedLessons && updateData.selectedLanguage === 'ro' && {
        unlockedLessonsRo: updateData.unlockedLessons
      }),
    });

    if (!updatedProgress) {
      return NextResponse.json(
        { error: 'Failed to update user progress' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        userId,
        totalXp: updatedProgress.totalXp,
        gems: updatedProgress.gems,
        streak: updatedProgress.streak,
        availableSkips: updatedProgress.availableSkips,
        isWordBankEnabled: updatedProgress.isWordBankEnabled,
        selectedLanguage: updatedProgress.selectedLanguage,
        updatedAt: updatedProgress.updatedAt,
      }
    });

  } catch (error) {
    console.error('PUT /api/anonymous-user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/anonymous-user - Get anonymous user data
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const userId = url.searchParams.get('userId');

  if (!userId || !isValidLargeUserId(userId)) {
    return NextResponse.json(
      { error: 'Invalid or missing user ID' },
      { status: 400 }
    );
  }

  try {
    const userProgress = await UserProgressService.getUserProgress(userId);
    
    if (!userProgress) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        userId,
        selectedLanguage: userProgress.selectedLanguage,
        totalXp: userProgress.totalXp,
        gems: userProgress.gems,
        streak: userProgress.streak,
        availableSkips: userProgress.availableSkips,
        isWordBankEnabled: userProgress.isWordBankEnabled,
        completedLessons: getCompletedLessonsForLanguage(userProgress, userProgress.selectedLanguage),
        unlockedLessons: getUnlockedLessonsForLanguage(userProgress, userProgress.selectedLanguage),
        createdAt: userProgress.createdAt,
        updatedAt: userProgress.updatedAt,
      }
    });

  } catch (error) {
    console.error('GET /api/anonymous-user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper functions
function getCompletedLessonsForLanguage(userProgress: any, language: string): string[] {
  switch (language) {
    case 'it':
      return userProgress.completedLessonsIt || [];
    case 'es':
      return userProgress.completedLessonsEs || [];
    case 'ro':
      return userProgress.completedLessonsRo || [];
    default:
      return [];
  }
}

function getUnlockedLessonsForLanguage(userProgress: any, language: string): string[] {
  switch (language) {
    case 'it':
      return userProgress.unlockedLessonsIt || [];
    case 'es':
      return userProgress.unlockedLessonsEs || [];
    case 'ro':
      return userProgress.unlockedLessonsRo || [];
    default:
      return [];
  }
}
