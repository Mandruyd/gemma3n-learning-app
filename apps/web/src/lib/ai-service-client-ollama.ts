// Client for AI services using Ollama backend
interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface StreamResponse {
  type: 'text' | 'actions';
  content?: string;
  actions?: Array<{
    label: string;
    href: string;
    description?: string;
  }>;
}

class AIServiceClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = '/api/ai';
  }

  // Stream chat with the AI assistant
  async streamAssistantChat(
    messages: ChatMessage[],
    language: string = 'it',
    model: string = 'gemma3n:e4b',
    onChunk?: (chunk: StreamResponse) => void
  ): Promise<void> {
    const response = await fetch(`${this.baseUrl}/assistant-ollama`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages,
        language,
        model,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              return;
            }

            try {
              const parsed = JSON.parse(data) as StreamResponse;
              onChunk?.(parsed);
            } catch (error) {
              console.error('Error parsing chunk:', error);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  // Stream general chat
  async streamChat(
    messages: ChatMessage[],
    model: string = 'gemma3n:e4b',
    temperature: number = 0.7,
    system?: string,
    onChunk?: (content: string) => void
  ): Promise<void> {
    const response = await fetch(`${this.baseUrl}/chat-stream-ollama`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages,
        model,
        temperature,
        system,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              return;
            }

            try {
              const parsed = JSON.parse(data);
              if (parsed.choices?.[0]?.delta?.content) {
                onChunk?.(parsed.choices[0].delta.content);
              }
            } catch (error) {
              console.error('Error parsing chunk:', error);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  // Generate a single response (non-streaming)
  async generateResponse(
    messages: ChatMessage[],
    model: string = 'gemma3n:e4b',
    temperature: number = 0.7,
    system?: string
  ): Promise<string> {
    let fullResponse = '';
    
    await this.streamChat(
      messages,
      model,
      temperature,
      system,
      (content) => {
        fullResponse += content;
      }
    );

    return fullResponse.trim();
  }

  // Generate assistant response (non-streaming)
  async generateAssistantResponse(
    messages: ChatMessage[],
    language: string = 'it',
    model: string = 'gemma3n:e4b'
  ): Promise<{ response: string; actions?: Array<{ label: string; href: string; description?: string }> }> {
    let fullResponse = '';
    let actions: Array<{ label: string; href: string; description?: string }> | undefined;
    
    await this.streamAssistantChat(
      messages,
      language,
      model,
      (chunk) => {
        if (chunk.type === 'text' && chunk.content) {
          fullResponse += chunk.content;
        } else if (chunk.type === 'actions' && chunk.actions) {
          actions = chunk.actions;
        }
      }
    );

    return { response: fullResponse.trim(), actions };
  }

  // Check if Ollama server is available
  async checkConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/chat-stream-ollama`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'test' }],
          model: 'gemma3n:e4b',
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Connection check failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const aiServiceClient = new AIServiceClient();
