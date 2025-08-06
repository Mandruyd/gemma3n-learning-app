import { NextRequest } from 'next/server';
import { Ollama } from 'ollama';
import { verifyAuth } from '@/lib/auth-utils';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { messages, model = 'gemma3n:e4b', system } = body;
    
    // Validate messages array
    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: 'Messages array is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Validate each message
    const sanitizedMessages = messages.map((msg: any, index: number) => {
      if (!msg.role || !msg.content) {
        throw new Error(`Message at index ${index} must have role and content`);
      }
      
      if (typeof msg.content !== 'string') {
        throw new Error(`Message content at index ${index} must be a string`);
      }
      
      // Sanitize content (remove control characters)
      const sanitizedContent = msg.content.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
      
      return {
        role: msg.role as 'user' | 'assistant' | 'system',
        content: sanitizedContent
      };
    });

    // Initialize Ollama client
    const ollama = new Ollama({
      host: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    });

    // Prepare messages for Ollama
    const ollamaMessages = system 
      ? [{ role: 'system' as const, content: system }, ...sanitizedMessages]
      : sanitizedMessages;

    // Stream the response
    const response = await ollama.chat({
      model,
      messages: ollamaMessages,
      stream: true,
      options: {
        temperature: 0.7,
      },
    });

    // Create a ReadableStream for the response
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const part of response) {
            if (part.message?.content) {
              controller.enqueue(new TextEncoder().encode(part.message.content));
            }
          }
          controller.close();
        } catch (error) {
          console.error('Streaming error:', error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Authenticated': isAuthenticated ? 'true' : 'false',
      },
    });
  } catch (error: any) {
    console.error('AI Chat Stream API Error:', error);
    
    // Return more specific error messages
    if (error.message && error.message.includes('Message')) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    return new Response(
      JSON.stringify({ error: 'Failed to generate AI response' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
