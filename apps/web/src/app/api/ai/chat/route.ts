import { NextRequest, NextResponse } from 'next/server';
import { aiService } from '@/lib/ai-service';
import { verifyAuth } from '@/lib/auth-utils';

// Security constants
const ALLOWED_PROVIDERS = ['ollama'];

export async function POST(request: NextRequest) {
  try {
    // Check authentication (optional for this route)
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { messages, provider = 'ollama', model } = body;
    
    // Validate messages array
    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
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
    
    // Validate and sanitize each message
    const sanitizedMessages = messages.map((msg, index) => {
      if (!msg.role || !msg.content) {
        throw new Error(`Message at index ${index} must have role and content`);
      }
      
      if (typeof msg.content !== 'string') {
        throw new Error(`Message content at index ${index} must be a string`);
      }
      
      // Sanitize content (remove control characters)
      const sanitizedContent = msg.content.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
      
      return {
        role: msg.role,
        content: sanitizedContent
      };
    });

    const response = await aiService.chat(sanitizedMessages, provider);
    
    return NextResponse.json({ 
      response,
      authenticated: isAuthenticated 
    });
  } catch (error: any) {
    console.error('AI Chat API Error:', error);
    
    // Return more specific error messages
    if (error.message && error.message.includes('Message')) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to generate AI response' },
      { status: 500 }
    );
  }
}
