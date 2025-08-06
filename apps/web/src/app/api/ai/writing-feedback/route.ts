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
      userText,
      targetLanguage,
      writingType, // email, text, essay, letter
      scenario,
      context,
      difficulty,
      tone,
      model 
    } = body;
    
    // Validate required fields
    if (!userText || typeof userText !== 'string') {
      return NextResponse.json(
        { error: 'userText is required and must be a string' },
        { status: 400 }
      );
    }
    
    if (!targetLanguage || typeof targetLanguage !== 'string') {
      return NextResponse.json(
        { error: 'targetLanguage is required and must be a string' },
        { status: 400 }
      );
    }
    
    // Sanitize inputs
    const sanitizedText = userText.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
    
    if (!sanitizedText) {
      return NextResponse.json(
        { error: 'userText cannot be empty after sanitization' },
        { status: 400 }
      );
    }
    
    // Create structured writing feedback prompt
    const prompt = `Analyze this ${targetLanguage} ${writingType || 'text'} and provide detailed feedback.

Text to analyze: "${sanitizedText}"

Context:
- Writing type: ${writingType || 'general'}
- Scenario: ${scenario || 'general writing'}
- Context: ${context || 'none provided'}
- Difficulty level: ${difficulty || 'intermediate'}
- Intended tone: ${tone || 'neutral'}

Provide comprehensive feedback including:
1. Specific suggestions for grammar, style, vocabulary, and cultural appropriateness
2. Overall feedback on the writing quality and effectiveness
3. A corrected version that maintains the original intent while improving clarity and correctness
4. Strengths of the original text
5. Key areas for improvement
6. Cultural notes relevant to ${targetLanguage} writing conventions

Focus on being constructive and educational, helping the writer improve their ${targetLanguage} skills.`;
    
    // Get schema for writing feedback
    const schema = getPracticeSchemaForType('writing_feedback');
    
    // Generate structured response
    const response = await aiService.generateStructuredPractice(
      prompt,
      schema,
      {
        model,
        temperature: 0.3, // Consistent but helpful feedback
        max_tokens: 800,
      }
    );
    
    return NextResponse.json({ 
      response,
      authenticated: isAuthenticated
    });
  } catch (error) {
    console.error('Writing Feedback API Error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze writing' },
      { status: 500 }
    );
  }
}
