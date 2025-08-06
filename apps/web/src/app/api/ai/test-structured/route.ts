import { NextRequest, NextResponse } from 'next/server';
import { aiService } from '@/lib/ai-service';

export async function POST(request: NextRequest) {
  try {
    const { query, responseType = 'grammar', language = 'Italian' } = await request.json();
    
    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    console.log(`Testing native structured output for type: ${responseType}`);
    
    const result = await aiService.generateStructuredResponse(
      query,
      responseType,
      language,
      { temperature: 0.1 }
    );

    return NextResponse.json({
      success: true,
      query,
      responseType,
      language,
      result,
      native: true,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Test structured output error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
