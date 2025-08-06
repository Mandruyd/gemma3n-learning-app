import { NextRequest, NextResponse } from 'next/server';

type SupportedProvider = 'ollama';

async function fetchOllamaModels(): Promise<string[]> {
  try {
    // Try multiple possible Ollama URLs
    const possibleUrls = [
      process.env.OLLAMA_BASE_URL?.replace('/v1', '') || 'http://localhost:11434',
      'http://localhost:11434',
      'http://learning-app-ollama:11434', // Docker container name
      'http://ollama:11434' // Alternative Docker name
    ];

    let lastError: Error | null = null;

    for (const baseUrl of possibleUrls) {
      try {
        const response = await fetch(`${baseUrl}/api/tags`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          
          // Extract model names from the response
          if (data.models && Array.isArray(data.models)) {
            return data.models.map((model: any) => model.name || model.model).filter(Boolean);
          }
          
          return [];
        }
      } catch (error) {
        lastError = error as Error;
        continue; // Try next URL
      }
    }

    throw lastError || new Error('All Ollama URLs failed');
  } catch (error) {
    console.error('Failed to fetch Ollama models:', error);
    // Return fallback models if Ollama is not available
    return [
      'gemma3n:e4b',
      'gemma2:2b',
      'codellama:7b',
      'mistral:7b'
    ];
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const provider = searchParams.get('provider') as SupportedProvider;

    if (!provider || provider !== 'ollama') {
      return NextResponse.json(
        { error: 'Only Ollama provider is supported' },
        { status: 400 }
      );
    }

    // Fetch real models from Ollama API
    const models = await fetchOllamaModels();

    return NextResponse.json({
      provider: 'ollama',
      models,
      count: models.length
    });

  } catch (error) {
    console.error('Error fetching models:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch models',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
