import { NextRequest, NextResponse } from 'next/server';
import { Ollama } from 'ollama';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { z } from 'zod';
import { verifyAuth } from '@/lib/auth-utils';

// Zod schema for translation response
const TranslationSchema = z.object({
  translation: z.string().describe('The English translation of the text')
});

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { text, sourceLanguage, model = 'gemma3n:e4b' } = body;
    
    // Validate inputs
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Text is required and must be a string' },
        { status: 400 }
      );
    }
    
    if (!sourceLanguage || typeof sourceLanguage !== 'string') {
      return NextResponse.json(
        { error: 'Source language is required and must be a string' },
        { status: 400 }
      );
    }
    
    // Sanitize text (remove control characters)
    const sanitizedText = text.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
    
    if (!sanitizedText) {
      return NextResponse.json(
        { error: 'Text cannot be empty after sanitization' },
        { status: 400 }
      );
    }
    
    // Initialize Ollama client
    const ollama = new Ollama({
      host: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    });
    
    // Convert Zod schema to JSON schema for Ollama
    const jsonSchema = zodToJsonSchema(TranslationSchema);
    
    // Create prompt for translation
    const prompt = `Translate the following ${sourceLanguage} text to English. Provide only the English translation without explanations or additional text.

Text to translate: "${sanitizedText}"

Provide an accurate, natural English translation.`;
    
    // Call Ollama with structured output
    const response = await ollama.chat({
      model,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      format: jsonSchema,
      options: {
        temperature: 0.1, // Low temperature for consistent translations
      },
    });
    
    const responseText = response.message.content;
    
    try {
      // Parse the JSON response
      const parsedResponse = JSON.parse(responseText);
      
      // Validate against schema
      const validatedResponse = TranslationSchema.parse(parsedResponse);
      
      return NextResponse.json({
        translation: validatedResponse.translation,
        authenticated: isAuthenticated
      });
    } catch (parseError) {
      console.error('Failed to parse translation response:', parseError);
      console.error('Raw response:', responseText);
      
      // Fallback: try to extract translation from response
      const fallbackTranslation = responseText.replace(/[{}",]/g, '').replace(/translation:\s*/, '').trim();
      
      return NextResponse.json({
        translation: fallbackTranslation || 'Translation unavailable',
        authenticated: isAuthenticated
      });
    }
  } catch (error) {
    console.error('AI Translation API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate translation' },
      { status: 500 }
    );
  }
}
