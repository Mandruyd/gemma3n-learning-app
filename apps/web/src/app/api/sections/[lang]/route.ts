import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { SUPPORTED_LANGUAGES, LanguageCode } from '@/lib/languages';

// Extract language codes for validation
const languageCodes = SUPPORTED_LANGUAGES.map(lang => lang.code) as [LanguageCode, ...LanguageCode[]];

// Input validation schema
const paramsSchema = z.object({
  lang: z.enum(languageCodes)
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ lang: string }> }
) {
  try {
    const rawParams = await params;
    
    // Validate and sanitize input parameters
    const validationResult = paramsSchema.safeParse(rawParams);
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid parameters',
          details: validationResult.error.format()
        },
        { status: 400 }
      );
    }
    
    const { lang } = validationResult.data;

    try {
      // Load course and sections from database
      const course = await prisma.course.findUnique({
        where: { code: lang },
        include: {
          sections: {
            orderBy: { order: 'asc' },
            include: {
              chapters: {
                orderBy: { order: 'asc' },
                include: {
                  lessons: {
                    orderBy: { order: 'asc' },
                    select: { id: true }
                  }
                }
              }
            }
          }
        }
      });

      if (!course) {
        return NextResponse.json(
          { error: 'Course not found' },
          { status: 404 }
        );
      }

      // Transform sections to match expected format
      const sections = course.sections.map(section => {
        // Extract lesson IDs from all chapters in this section
        const lessonIds = section.chapters.flatMap(chapter => 
          chapter.lessons.map(lesson => lesson.id)
        );

        // Get tooltip sentences from metadata or use defaults
        const metadata = section.metadata as any || {};
        const tooltipSentences = metadata.tooltipSentences || [
          `Welcome to ${section.title}!`,
          `Learn essential ${section.title.toLowerCase()} concepts.`,
          `Master the basics of ${section.title.toLowerCase()}.`
        ];

        return {
          id: section.code,
          title: section.title,
          description: section.description,
          lessonIds,
          tooltipSentences
        };
      });
      
      // Add cache headers - wrap sections in object to match frontend expectation
      const response = NextResponse.json({ sections });
      response.headers.set('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
      response.headers.set('ETag', `"sections-${lang}-db"`);
      
      return response;
    } catch (dbError) {
      console.error('Database error:', dbError);
      return NextResponse.json(
        { error: 'Failed to load sections' },
        { status: 500 }
      );
    }
  } catch (error) {
    // Don't expose internal error details
    console.error('Error loading sections:', {
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
