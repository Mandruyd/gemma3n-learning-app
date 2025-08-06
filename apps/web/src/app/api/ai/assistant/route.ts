import { NextRequest } from 'next/server';
import { Ollama } from 'ollama';
import { getLanguageDisplayName } from '@/lib/language-utils';
import { LanguageCode } from '@/lib/languages';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

interface NavigationAction {
  label: string;
  href: string;
  description?: string;
}

// Navigation options based on query type
const navigationOptions: Record<string, NavigationAction[]> = {
  general: [
    {
      label: 'Practice Stories',
      href: '/practice/stories',
      description: 'Read and listen to stories in your target language'
    },
    {
      label: 'AI Conversations',
      href: '/practice/ai-conversation',
      description: 'Practice speaking with an AI tutor'
    },
    {
      label: 'Take Lessons',
      href: '/learn',
      description: 'Learn new concepts step by step'
    },
    {
      label: 'Battle Arena',
      href: '/social/battle-arena',
      description: 'Compete with other learners'
    },
    {
      label: 'My Library',
      href: '/profile/saved',
      description: 'View your saved content'
    }
  ],
  practice: [
    {
      label: 'Practice Stories',
      href: '/practice/stories',
      description: 'Read and listen to stories in your target language'
    },
    {
      label: 'AI Conversations',
      href: '/practice/ai-conversation',
      description: 'Practice speaking with an AI tutor'
    },
    {
      label: 'Pronunciation Practice',
      href: '/practice/pronunciation',
      description: 'Practice your pronunciation'
    }
  ],
  social: [
    {
      label: 'Battle Arena',
      href: '/social/battle-arena',
      description: 'Compete with other learners'
    },
    {
      label: 'News Translation',
      href: '/social/news-translation',
      description: 'Translate news articles together'
    },
    {
      label: 'Escape Room',
      href: '/social/escape-room',
      description: 'Solve puzzles with friends'
    },
    {
      label: 'Pictionary',
      href: '/social/pictionary',
      description: 'Play drawing games'
    }
  ],
  profile: [
    {
      label: 'My Library',
      href: '/profile/saved',
      description: 'View your saved content'
    },
    {
      label: 'Progress',
      href: '/profile/progress',
      description: 'Check your learning progress'
    },
    {
      label: 'Settings',
      href: '/settings',
      description: 'Customize your learning experience'
    }
  ]
};

// Function to categorize queries
function categorizeQuery(query: string): string {
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes('practice') || lowerQuery.includes('exercise') || lowerQuery.includes('speak') || lowerQuery.includes('pronunciation')) {
    return 'practice';
  }
  if (lowerQuery.includes('social') || lowerQuery.includes('friend') || lowerQuery.includes('compete') || lowerQuery.includes('battle') || lowerQuery.includes('multiplayer')) {
    return 'social';
  }
  if (lowerQuery.includes('profile') || lowerQuery.includes('progress') || lowerQuery.includes('library') || lowerQuery.includes('saved') || lowerQuery.includes('settings')) {
    return 'profile';
  }
  
  return 'general';
}

// Function to determine if user is asking about app features/navigation
function shouldShowActions(query: string): boolean {
  const lowerQuery = query.toLowerCase();
  
  // Only show actions if user explicitly asks about app features
  return (
    lowerQuery.includes('what can i do') ||
    lowerQuery.includes('what can i practice') ||
    lowerQuery.includes('what features') ||
    lowerQuery.includes('what activities') ||
    lowerQuery.includes('what exercises') ||
    lowerQuery.includes('show me') && (lowerQuery.includes('features') || lowerQuery.includes('options')) ||
    lowerQuery.includes('help me navigate') ||
    lowerQuery.includes('where can i') ||
    lowerQuery.includes('how to use this app') ||
    lowerQuery.includes('what is available') ||
    lowerQuery.includes('menu') ||
    lowerQuery.includes('navigation')
  );
}

// Function to suggest relevant actions
function suggestActions(query: string): NavigationAction[] {
  const category = categorizeQuery(query);
  return navigationOptions[category] || navigationOptions.general;
}

const defaultSystemPrompt = `You are a friendly and helpful language learning assistant for an Italian/Spanish/Romanian language learning app. Your role is to:

1. Help users with their language learning questions
2. Provide clear, encouraging explanations about grammar, vocabulary, and pronunciation
3. Suggest relevant practice activities and features available in the app
4. Be supportive and motivating while keeping responses concise and actionable
5. When appropriate, guide users to specific features of the app that could help them

Keep your responses helpful but brief. Always be encouraging and positive about the user's language learning journey.

If asked about features or navigation, you can suggest relevant sections of the app, but focus primarily on answering their language learning questions.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log('Assistant API received:', body);
    
    // Handle both old and new message formats
    let messages;
    let language = 'it';
    let model = 'gemma3n:e4b';
    
    if (body.messages) {
      // New format
      messages = body.messages;
      language = body.language || 'it';
      model = body.model || body.customModel || 'gemma3n:e4b';
    } else if (body.message || body.conversationHistory) {
      // Old format - convert to new format
      messages = [];
      if (body.conversationHistory && Array.isArray(body.conversationHistory)) {
        messages = body.conversationHistory;
      }
      if (body.message) {
        messages.push({ role: 'user', content: body.message });
      }
      language = body.selectedLanguage || body.language || 'it';
      model = body.customModel || body.model || 'gemma3n:e4b';
    } else {
      console.log('Invalid request format:', body);
      return new Response('Invalid request format. Expected messages array or message/conversationHistory.', { status: 400 });
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      console.log('Invalid messages format:', messages);
      return new Response('Invalid messages format', { status: 400 });
    }

    // Initialize Ollama client
    const ollama = new Ollama({
      host: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    });

    try {
      // Test connection to Ollama
      await ollama.list();
    } catch (ollamaError) {
      console.error('Ollama connection error:', ollamaError);
      return new Response('AI service unavailable', { status: 503 });
    }

    const languageDisplayName = getLanguageDisplayName(language as LanguageCode);
    
    // Enhanced system prompt with language-specific information
    const systemPrompt = `${defaultSystemPrompt}

The user is currently learning ${languageDisplayName}. Tailor your responses to help with ${languageDisplayName} specifically when relevant.

Current language context: ${languageDisplayName}`;

    // Prepare messages for Ollama
    const ollamaMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages.map((msg: any) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content
      }))
    ];

    // Get the last user message to suggest actions only if explicitly requested
    const lastUserMessage = messages.filter((msg: any) => msg.role === 'user').pop();
    const suggestedActions = lastUserMessage && shouldShowActions(lastUserMessage.content) 
      ? suggestActions(lastUserMessage.content) 
      : [];

    // Stream the response
    const response = await ollama.chat({
      model,
      messages: ollamaMessages,
      stream: true,
      options: {
        temperature: 0.7,
        top_p: 0.9,
      },
    });

    // Create a ReadableStream for the response
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const part of response) {
            if (part.message?.content) {
              // Send the text chunk
              const chunk = `data: ${JSON.stringify({
                type: 'text',
                content: part.message.content
              })}\n\n`;
              controller.enqueue(new TextEncoder().encode(chunk));
            }
          }

          // Send suggested actions at the end
          if (suggestedActions.length > 0) {
            const actionsChunk = `data: ${JSON.stringify({
              type: 'actions',
              actions: suggestedActions.slice(0, 3) // Limit to 3 actions
            })}\n\n`;
            controller.enqueue(new TextEncoder().encode(actionsChunk));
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
    console.error('Assistant API error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
