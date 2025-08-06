import { NextRequest, NextResponse } from 'next/server';
import { aiService } from '@/lib/ai-service';
import { verifyAuth } from '@/lib/auth-utils';
import { 
  getPracticeSchemaForType,
  PracticeResponseType 
} from '@/lib/ai-practice-schemas';

// Security constants
const ALLOWED_PROVIDERS = ['ollama'];
const MAX_TEMPERATURE = 2.0;

export async function POST(request: NextRequest) {
  try {
    // Check authentication (optional for this route)
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { 
      prompt, 
      responseType, 
      options = {}, 
      provider = 'ollama', 
      model 
    } = body;
    
    // Validate required fields
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Prompt is required and must be a string' },
        { status: 400 }
      );
    }
    
    if (!responseType || typeof responseType !== 'string') {
      return NextResponse.json(
        { error: 'responseType is required and must be a string' },
        { status: 400 }
      );
    }
    
    // Validate provider
    if (!ALLOWED_PROVIDERS.includes(provider)) {
      return NextResponse.json(
        { error: `Invalid provider. Allowed providers: ${ALLOWED_PROVIDERS.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Get schema for response type
    const schema = getPracticeSchemaForType(responseType as PracticeResponseType);
    if (!schema) {
      return NextResponse.json(
        { error: `Invalid responseType: ${responseType}` },
        { status: 400 }
      );
    }
    
    // Sanitize prompt
    const sanitizedPrompt = prompt.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
    
    if (!sanitizedPrompt) {
      return NextResponse.json(
        { error: 'Prompt cannot be empty after sanitization' },
        { status: 400 }
      );
    }
    
    // Sanitize options
    const sanitizedOptions = {
      ...options,
      provider,
      model,
      max_tokens: options.max_tokens || 1000,
      temperature: Math.min(Math.max(options.temperature || 0.7, 0), MAX_TEMPERATURE),
    };
    
    // Remove potentially dangerous options
    delete sanitizedOptions.stop;
    delete sanitizedOptions.stream;

    // Generate structured response
    const response = await aiService.generateStructured(
      sanitizedPrompt, 
      schema,
      sanitizedOptions
    );
    
    return NextResponse.json({ 
      response,
      authenticated: isAuthenticated
    });
  } catch (error) {
    console.error('AI Generate Structured API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate structured AI response' },
      { status: 500 }
    );
  }
}
