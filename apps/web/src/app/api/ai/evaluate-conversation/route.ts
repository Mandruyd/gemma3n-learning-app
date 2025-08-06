import { NextRequest, NextResponse } from 'next/server';
import { Ollama } from 'ollama';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { z } from 'zod';
import { verifyAuth } from '@/lib/auth-utils';

// Zod schema for conversation evaluation
const ConversationEvaluationSchema = z.object({
  feedback: z.string().describe('Brief encouraging feedback about the conversation in English (2-3 sentences maximum)'),
  xp: z.number().min(10).max(50).describe('XP reward between 10-50 based on vocabulary usage, grammar correctness, topic relevance, and conversation length')
});

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { 
      userMessages, 
      context, 
      expectedTopics, 
      messageCount, 
      targetLanguage, 
      model = 'gemma3n:e4b' 
    } = body;
    
    // Validate inputs
    if (!userMessages || typeof userMessages !== 'string') {
      return NextResponse.json(
        { error: 'User messages are required and must be a string' },
        { status: 400 }
      );
    }
    
    if (!targetLanguage || typeof targetLanguage !== 'string') {
      return NextResponse.json(
        { error: 'Target language is required and must be a string' },
        { status: 400 }
      );
    }
    
    // Sanitize input (remove control characters)
    const sanitizedMessages = userMessages.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
    
    if (!sanitizedMessages) {
      return NextResponse.json(
        { error: 'User messages cannot be empty after sanitization' },
        { status: 400 }
      );
    }
    
    // Initialize Ollama client
    const ollama = new Ollama({
      host: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    });
    
    // Convert Zod schema to JSON schema for Ollama
    const jsonSchema = zodToJsonSchema(ConversationEvaluationSchema);
    
    // Create evaluation prompt
    const prompt = `Evaluate this ${targetLanguage} conversation practice session:

Context: ${context || 'General conversation practice'}
Expected topics: ${Array.isArray(expectedTopics) ? expectedTopics.join(', ') : 'General conversation'}
User's messages: ${sanitizedMessages}
Number of exchanges: ${messageCount || 0}

Evaluation criteria:
1. Vocabulary usage and appropriateness
2. Grammar correctness and naturalness
3. Topic relevance to the expected context
4. Conversation length and engagement

Provide encouraging feedback in English and assign XP points:
- 10-20 XP: Basic participation, simple responses
- 21-35 XP: Good vocabulary use, mostly correct grammar
- 36-50 XP: Excellent language use, engaging conversation, rich vocabulary

Keep feedback positive and constructive (2-3 sentences maximum).`;
    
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
        temperature: 0.3, // Moderate temperature for consistent but varied feedback
      },
    });
    
    const responseText = response.message.content;
    
    try {
      // Parse the JSON response
      const parsedResponse = JSON.parse(responseText);
      
      // Validate against schema
      const validatedResponse = ConversationEvaluationSchema.parse(parsedResponse);
      
      return NextResponse.json({
        feedback: validatedResponse.feedback,
        xp: validatedResponse.xp,
        authenticated: isAuthenticated
      });
    } catch (parseError) {
      console.error('Failed to parse evaluation response:', parseError);
      console.error('Raw response:', responseText);
      
      // Fallback evaluation based on message count
      const fallbackXp = Math.min(50, Math.max(10, 10 + (messageCount || 0) * 5));
      
      return NextResponse.json({
        feedback: "Great job completing the conversation! Keep practicing to improve your language skills.",
        xp: fallbackXp,
        authenticated: isAuthenticated
      });
    }
  } catch (error) {
    console.error('AI Conversation Evaluation API Error:', error);
    return NextResponse.json(
      { error: 'Failed to evaluate conversation' },
      { status: 500 }
    );
  }
}
