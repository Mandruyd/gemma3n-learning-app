import { NextRequest } from 'next/server';
import { Ollama } from 'ollama';

export const maxDuration = 30;

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export async function POST(req: NextRequest) {
  try {
    const { messages, model = 'gemma3n:e4b', temperature = 0.7, system } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response('Invalid messages format', { status: 400 });
    }

    // Initialize Ollama client
    const ollama = new Ollama({
      host: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    });

    // Prepare messages for Ollama
    const ollamaMessages: ChatMessage[] = [];
    
    // Add system message if provided
    if (system) {
      ollamaMessages.push({ role: 'system', content: system });
    }
    
    // Add conversation messages
    ollamaMessages.push(...messages.map((msg: any) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content
    })));

    // Stream the response
    const response = await ollama.chat({
      model,
      messages: ollamaMessages,
      stream: true,
      options: {
        temperature,
        top_p: 0.9,
      },
    });

    // Create a ReadableStream for the response
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const part of response) {
            if (part.message?.content) {
              // Send the text chunk in Server-Sent Events format
              const chunk = `data: ${JSON.stringify({
                choices: [{
                  delta: {
                    content: part.message.content
                  }
                }]
              })}\n\n`;
              controller.enqueue(new TextEncoder().encode(chunk));
            }
          }

          // Send the final chunk
          controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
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
      },
    });

  } catch (error) {
    console.error('Chat stream API error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
