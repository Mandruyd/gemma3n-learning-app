import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { SUPPORTED_LANGUAGES, LanguageCode } from '@/lib/languages';

// Extract language codes for validation
const languageCodes = SUPPORTED_LANGUAGES.map(lang => lang.code) as [LanguageCode, ...LanguageCode[]];

// Input validation schemas
const paramsSchema = z.object({
  lang: z.enum(languageCodes),
  id: z.string().min(1, 'Lesson ID cannot be empty')
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ lang: string; id: string }> }
) {
  try {
    console.log('API: Route handler called');
    const rawParams = await params;
    console.log('API: Raw params:', rawParams);
    
    // Validate and sanitize input parameters
    const validationResult = paramsSchema.safeParse(rawParams);
    if (!validationResult.success) {
      console.error('API: Validation failed:', validationResult.error.format());
      return NextResponse.json(
        { 
          error: 'Invalid parameters',
          details: validationResult.error.format()
        },
        { status: 400 }
      );
    }
    
    const { lang, id } = validationResult.data;
    
    console.log(`API: Loading lesson ${id} for language ${lang}`);

    // Check if the id is a UUID format
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    // Load lesson from database - search by either UUID (id) or code
    const lesson = await prisma.lesson.findFirst({
      where: { 
        ...(isUUID ? { id: id } : { code: id }),
        chapter: {
          section: {
            course: {
              code: lang
            }
          }
        }
      },
      include: {
        chapter: {
          include: {
            section: {
              include: {
                course: true
              }
            }
          }
        }
      }
    });
    
    if (!lesson) {
      console.error(`API: Lesson not found: ${id} for ${lang}`);
      
      // Additional debugging - search by both id and code
      const lessonByUuid = isUUID ? await prisma.lesson.findUnique({
        where: { id },
        select: { 
          id: true,
          code: true,
          chapter: {
            select: {
              section: {
                select: {
                  course: {
                    select: {
                      code: true
                    }
                  }
                }
              }
            }
          }
        }
      }) : null;
      
      const lessonByCode = await prisma.lesson.findFirst({
        where: { code: id },
        select: { 
          id: true,
          code: true,
          chapter: {
            select: {
              section: {
                select: {
                  course: {
                    select: {
                      code: true
                    }
                  }
                }
              }
            }
          }
        }
      });
      
      if (lessonByUuid) {
        console.error(`API: Lesson ${id} exists as UUID but for language: ${lessonByUuid.chapter.section.course.code}, not ${lang}`);
      } else if (lessonByCode) {
        console.error(`API: Lesson ${id} exists as code but for language: ${lessonByCode.chapter.section.course.code}, not ${lang}`);
      } else {
        console.error(`API: Lesson ${id} does not exist in database at all`);
      }
      
      return NextResponse.json(
        { error: 'Lesson not found' },
        { status: 404 }
      );
    }
    
    // Transform to match the expected format
    const lessonExercises = lesson.exercises as any;
    
    // Extract exercises from nested structure if needed
    let exercises: any[] = [];
    if (Array.isArray(lessonExercises)) {
      exercises = lessonExercises;
    } else if (lessonExercises?.lessons?.[0]?.exercises) {
      // Extract exercises from nested lesson structure
      exercises = lessonExercises.lessons[0].exercises;
    } else if (lessonExercises?.exercises) {
      exercises = lessonExercises.exercises;
    }
    
    const serializedLesson = {
      id: id,  // Use the requested ID (keeps backward compatibility)
      uuid: lesson.id,  // Keep the actual UUID as a separate field
      code: lesson.code,  // Keep the code as a separate field
      title: lesson.title,
      description: lesson.description,
      icon: lesson.icon,
      xpReward: lesson.xpReward,
      gemRewardOnCompletion: lesson.gemReward,
      difficulty: lesson.difficulty,
      vocabulary: lesson.vocabulary,
      reviewVocabulary: lesson.reviewVocabulary,
      exercises: exercises,  // Use the flattened exercises array
      culturalNotes: lesson.culturalNotes,
      metadata: lesson.metadata
    };
    
    // Add cache headers for better performance
    const response = NextResponse.json(serializedLesson);
    response.headers.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    response.headers.set('ETag', `"${id}-${lang}-db"`);
    
    return response;
  } catch (error) {
    // Don't expose internal error details
    console.error('Error loading lesson:', {
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
