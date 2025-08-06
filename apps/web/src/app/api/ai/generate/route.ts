import { NextRequest, NextResponse } from 'next/server';
import { aiService } from '@/lib/ai-service';
import { verifyAuth } from '@/lib/auth-utils';

// Security constants
const ALLOWED_PROVIDERS = ['ollama'];
const MAX_TEMPERATURE = 2.0; // Maximum temperature value

export async function POST(request: NextRequest) {
  try {
    // Check authentication (optional for this route)
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { prompt, options = {}, provider = 'ollama', model } = body;
    
    // Validate prompt
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Prompt is required and must be a string' },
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
    
    // Sanitize prompt (remove control characters)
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
      model, // Pass the model parameter
      // Set reasonable defaults for max tokens
      max_tokens: options.max_tokens || 1000,
      // Limit temperature
      temperature: Math.min(Math.max(options.temperature || 0.7, 0), MAX_TEMPERATURE),
    };
    
    // Remove any potentially dangerous options
    delete sanitizedOptions.stop;
    delete sanitizedOptions.stream;

    const response = await aiService.generate(sanitizedPrompt, sanitizedOptions);
    
    return NextResponse.json({ 
      response,
      authenticated: isAuthenticated
    });
  } catch (error) {
    console.error('AI Generate API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate AI response' },
      { status: 500 }
    );
  }
}
