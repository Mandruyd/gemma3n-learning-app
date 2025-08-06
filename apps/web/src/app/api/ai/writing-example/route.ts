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
      targetLanguage,
      writingType, // email, text, essay, letter
      scenario,
      context,
      difficulty,
      tone,
      model 
    } = body;
    
    // Validate required fields
    if (!targetLanguage || typeof targetLanguage !== 'string') {
      return NextResponse.json(
        { error: 'targetLanguage is required and must be a string' },
        { status: 400 }
      );
    }
    
    if (!scenario || typeof scenario !== 'string') {
      return NextResponse.json(
        { error: 'scenario is required and must be a string' },
        { status: 400 }
      );
    }
    
    // Sanitize inputs
    const sanitizedScenario = scenario.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
    
    if (!sanitizedScenario) {
      return NextResponse.json(
        { error: 'scenario cannot be empty after sanitization' },
        { status: 400 }
      );
    }
    
    // Create structured writing example prompt
    const prompt = `Write a high-quality ${writingType || 'text'} example in ${targetLanguage} for language learners.

Requirements:
- Scenario: ${sanitizedScenario}
- Context: ${context || 'general context'}
- Difficulty level: ${difficulty || 'intermediate'} 
- Tone: ${tone || 'neutral'}

The example should:
1. Be written in natural, correct ${targetLanguage}
2. Be appropriate for ${difficulty || 'intermediate'} level learners
3. Serve as a good model for this type of writing
4. Include relevant vocabulary and expressions
5. Follow ${targetLanguage} cultural conventions for this type of communication

Provide the example text along with key vocabulary explanations and any important grammar or cultural notes that would help learners understand and replicate this style of writing.`;
    
    // Get schema for writing example
    const schema = getPracticeSchemaForType('writing_example');
    
    // Generate structured response
    const response = await aiService.generateStructuredPractice(
      prompt,
      schema,
      {
        model,
        temperature: 0.5, // Creative but controlled
        max_tokens: 600,
      }
    );
    
    return NextResponse.json({ 
      response,
      authenticated: isAuthenticated
    });
  } catch (error) {
    console.error('Writing Example API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate writing example' },
      { status: 500 }
    );
  }
}
