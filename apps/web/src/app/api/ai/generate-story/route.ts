import { NextRequest, NextResponse } from 'next/server';
import { aiService } from '@/lib/ai-service';
import { verifyAuth } from '@/lib/auth-utils';
import { getPracticeSchemaForType } from '@/lib/ai-practice-schemas';

export async function POST(request: NextRequest) {
  try {
    // Check authentication (optional)
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { 
      theme,
      targetLanguage,
      difficulty,
      storyLength,
      creativity,
      provider = 'ollama',
      model 
    } = body;
    
    // Validate required fields
    if (!theme || typeof theme !== 'string') {
      return NextResponse.json(
        { error: 'theme is required and must be a string' },
        { status: 400 }
      );
    }
    
    if (!targetLanguage || typeof targetLanguage !== 'string') {
      return NextResponse.json(
        { error: 'targetLanguage is required and must be a string' },
        { status: 400 }
      );
    }
    
    if (!difficulty || typeof difficulty !== 'string') {
      return NextResponse.json(
        { error: 'difficulty is required and must be a string' },
        { status: 400 }
      );
    }
    
    // Sanitize inputs
    const sanitizedTheme = theme.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
    
    if (!sanitizedTheme) {
      return NextResponse.json(
        { error: 'Theme cannot be empty after sanitization' },
        { status: 400 }
      );
    }
    
    // Create structured story generation prompt
    const prompt = `Create an engaging story in ${targetLanguage} for language learners.

Requirements:
- Theme: ${sanitizedTheme}
- Difficulty: ${difficulty}
- Story length: ${storyLength || 'medium'}
- Creativity level: ${creativity || 5}/10

The story should:
1. Be written in ${targetLanguage} with appropriate vocabulary for ${difficulty} level
2. Be divided into 3-5 paragraphs
3. Include 5-8 key vocabulary words with English translations
4. Have 3 comprehension questions with 4 multiple choice answers each
5. Be engaging and educational for language learning

Focus on cultural context and natural language usage appropriate for the difficulty level.`;
    
    // Get schema for story generation
    const schema = getPracticeSchemaForType('story_generation');
    
    // Calculate temperature based on creativity (0-10 maps to 0.3-0.9)
    const temperature = 0.3 + ((creativity || 5) / 10) * 0.6;
    
    // Generate structured response
    const response = await aiService.generateStructured(
      prompt,
      schema,
      {
        model,
        temperature,
        max_tokens: storyLength === 'long' ? 1200 : 900,
      }
    );
    
    return NextResponse.json({ 
      response,
      authenticated: isAuthenticated
    });
  } catch (error) {
    console.error('Story Generation API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate story' },
      { status: 500 }
    );
  }
}
