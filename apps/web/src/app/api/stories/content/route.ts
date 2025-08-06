import { NextRequest, NextResponse } from 'next/server';
import { contentAPIClient } from '@/lib/content-api-client';
import { verifyAuth } from '@/lib/auth-utils';

export async function POST(req: NextRequest) {
  try {
    // Check authentication (optional)
    const auth = await verifyAuth(req);
    const userId = auth?.userId;
    
    const body = await req.json();
    const { story, language } = body;
    
    if (!story || !language) {
      return NextResponse.json(
        { error: 'Missing required fields: story, language' },
        { status: 400 }
      );
    }
    
    // Store each paragraph with content ID
    const contentWithIds = await Promise.all(
      story.content.map(async (paragraph: string) => {
        try {
          const contentId = await contentAPIClient.storeContent({
            type: 'story',
            text: paragraph,
            language,
            userId,
            metadata: {
              storyTitle: story.title,
              isUserGenerated: true
            },
            ttl: 3600 // 1 hour
          });
          
          return {
            text: paragraph,
            contentId
          };
        } catch (error) {
          console.error('Failed to store paragraph:', error);
          return {
            text: paragraph,
            contentId: null
          };
        }
      })
    );
    
    // Store translations if they exist
    let translationsWithIds = story.translations;
    if (story.translations && Array.isArray(story.translations)) {
      translationsWithIds = await Promise.all(
        story.translations.map(async (translation: string, index: number) => {
          try {
            const contentId = await contentAPIClient.storeContent({
              type: 'story',
              text: translation,
              language: 'en', // Translations are in English
              userId,
              metadata: {
                storyTitle: story.title,
                isTranslation: true,
                originalIndex: index
              },
              ttl: 3600
            });
            
            return {
              text: translation,
              contentId
            };
          } catch (error) {
            console.error('Failed to store translation:', error);
            return {
              text: translation,
              contentId: null
            };
          }
        })
      );
    }
    
    return NextResponse.json({
      success: true,
      storyWithContentIds: {
        ...story,
        contentWithIds,
        translationsWithIds
      }
    });
  } catch (error) {
    console.error('Story content storage error:', error);
    return NextResponse.json(
      { error: 'Failed to store story content' },
      { status: 500 }
    );
  }
}
