import { NextRequest, NextResponse } from 'next/server';
import { aiService } from '@/lib/ai-service';
import { verifyAuth } from '@/lib/auth-utils';
import { AIResponse, AIResponseContainer } from '@/types/ai-response';
import { createFallbackResponse } from '@/lib/ai-fallback-parser';
import { ResponseType } from '@/lib/ai-schemas';

// Security constants
const ALLOWED_PROVIDERS = ['ollama'];
const MAX_TEMPERATURE = 2.0;

// Response type detection patterns
const RESPONSE_TYPE_PATTERNS = {
  conjugation: /conjugat|verb|presente|passato|futuro|tense/i,
  translation: /translat|come si dice|how to say|what does.*mean/i,
  grammar: /grammar|rule|grammatic|correct|regola/i,
  vocabulary: /vocabular|words|parole|lessico/i,
  phrases: /phrase|expression|frasi|common saying/i,
  cultural: /cultur|custom|tradition|etiquette|comportamento/i,
  comparison: /difference|compare|simil|diverso|versus|vs/i
} as const;

function detectResponseType(query: string): ResponseType | 'general' {
  for (const [type, pattern] of Object.entries(RESPONSE_TYPE_PATTERNS)) {
    if (pattern.test(query)) {
      return type as ResponseType;
    }
  }
  return 'general';
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { query, language = 'Italian', options = {}, provider = 'ollama' } = body;
    
    // Validate query
    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { error: 'Query is required and must be a string' },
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
    
    // Detect response type
    const responseType = detectResponseType(query);
    
    if (responseType === 'general') {
      // For general queries, fall back to regular generation
      const sanitizedOptions = {
        ...options,
        provider,
        max_tokens: Math.min(options.max_tokens || 1000, 2000),
        temperature: Math.min(Math.max(options.temperature || 0.3, 0), 0.7),
      };

      const generalPrompt = `You are a helpful ${language} language teacher. Answer this question: "${query}". Provide a structured, helpful response with examples where appropriate. Be clear and educational.`;
      
      const responseText = await aiService.generate(generalPrompt, sanitizedOptions);
      
      // Create fallback response for general queries
      const fallbackResponse = createFallbackResponse(responseText, 'general');
      
      const result: AIResponseContainer = {
        success: true,
        response: fallbackResponse,
        rawText: responseText
      };
      
      return NextResponse.json({
        ...result,
        authenticated: isAuthenticated,
        detectedType: 'general'
      });
    }

    // For structured responses, use the new native structured output
    try {
      // Sanitize options with appropriate limits for structured responses
      const sanitizedOptions = {
        ...options,
        max_tokens: Math.min(options.max_tokens || 2000, 4000),
        temperature: Math.min(Math.max(options.temperature || 0.1, 0), 0.3), // Lower temp for structured
        top_p: 0.9,
      };

      console.log(`Generating structured ${responseType} response for query:`, query.substring(0, 100));
      
      const structuredResponse = await aiService.generateStructuredResponse(
        query,
        responseType,
        language,
        sanitizedOptions
      );

      const result: AIResponseContainer = {
        success: true,
        response: structuredResponse as AIResponse, // Type assertion since we know it's compatible
        rawText: JSON.stringify(structuredResponse, null, 2)
      };
      
      return NextResponse.json({
        ...result,
        authenticated: isAuthenticated,
        detectedType: responseType,
        native: true // Flag to indicate this used native structured output
      });

    } catch (structuredError) {
      console.error('Native structured generation failed:', structuredError);
      
      // Fallback to legacy prompt-based approach for backward compatibility
      return NextResponse.json(
        { 
          error: 'Structured response generation failed', 
          details: structuredError instanceof Error ? structuredError.message : 'Unknown error',
          fallback: 'Please try rephrasing your question'
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Structured response API error:', error);
    
    // Create fallback response
    const fallback = createFallbackResponse('I apologize, but I encountered an error processing your request. Please try again.', 'error');
    
    return NextResponse.json({
      success: false,
      response: fallback,
      error: error instanceof Error ? error.message : 'Unknown error',
      authenticated: false
    }, { status: 500 });
  }
}
