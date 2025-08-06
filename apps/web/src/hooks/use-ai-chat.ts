'use client';

import { useState, useCallback } from 'react';

interface ChatMessage {
  id: number;
  type: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

interface UseAIChatOptions {
  language?: string;
  model?: string;
  systemPrompt?: string;
}

export function useAIChat(options: UseAIChatOptions = {}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    language = 'it',
    model = 'gemma3n:e4b',
    systemPrompt = 'You are a helpful Italian language learning assistant. Provide clear, encouraging explanations about Italian grammar, vocabulary, and pronunciation. Keep responses concise but informative. Always include examples when explaining grammar concepts.'
  } = options;

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now(),
      type: 'user',
      content: content.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      // Prepare messages for API
      const apiMessages = [...messages, userMessage].map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant' as const,
        content: msg.content
      }));

      // Add system message
      const messagesWithSystem = [
        { role: 'system' as const, content: systemPrompt },
        ...apiMessages
      ];

      const response = await fetch('/api/ai/assistant-ollama', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: messagesWithSystem,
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
      let aiResponseContent = '';

      // Create AI message placeholder
      const aiMessage: ChatMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: '',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);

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
                if (parsed.type === 'text' && parsed.content) {
                  aiResponseContent += parsed.content;
                  
                  // Update AI message with streaming content
                  setMessages(prev => prev.map(msg => 
                    msg.id === aiMessage.id 
                      ? { ...msg, content: aiResponseContent }
                      : msg
                  ));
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

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      setError(errorMessage);
      
      // Remove the user message on error
      setMessages(prev => prev.filter(msg => msg.id !== userMessage.id));
    } finally {
      setIsLoading(false);
    }
  }, [messages, language, model, systemPrompt, isLoading]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  const addInitialMessage = useCallback((content: string) => {
    const aiMessage: ChatMessage = {
      id: Date.now(),
      type: 'ai',
      content,
      timestamp: new Date()
    };
    setMessages([aiMessage]);
  }, []);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    addInitialMessage
  };
}
