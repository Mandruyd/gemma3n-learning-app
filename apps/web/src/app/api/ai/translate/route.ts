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
    const { text, fromLanguage, toLanguage = 'English', provider = 'ollama', model } = body;
    
    // Validate required fields
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Text is required and must be a string' },
        { status: 400 }
      );
    }
    
    if (!fromLanguage || typeof fromLanguage !== 'string') {
      return NextResponse.json(
        { error: 'fromLanguage is required and must be a string' },
        { status: 400 }
      );
    }
    
    // Sanitize input
    const sanitizedText = text.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
    
    if (!sanitizedText) {
      return NextResponse.json(
        { error: 'Text cannot be empty after sanitization' },
        { status: 400 }
      );
    }
    
    // Create structured prompt
    const prompt = `Translate this ${fromLanguage} text to ${toLanguage}: "${sanitizedText}"
    
Provide an accurate, natural translation that preserves the meaning and tone of the original text.`;
    
    // Get schema for translation response
    const schema = getPracticeSchemaForType('translation_simple');
    
    // Generate structured response
    const response = await aiService.generateStructured(
      prompt,
      schema,
      {
        model,
        temperature: 0.1, // Low temperature for consistent translations
        max_tokens: 200,
      }
    );
    
    return NextResponse.json({ 
      response,
      authenticated: isAuthenticated
    });
  } catch (error) {
    console.error('Translation API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate translation' },
      { status: 500 }
    );
  }
}
