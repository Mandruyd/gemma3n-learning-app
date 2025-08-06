// Example: Using Local Models in the Learning App

import { aiServiceClient } from '@/lib/ai-service-client';

// Example 1: Using Ollama with Gemma 2B for conversation
async function chatWithOllama() {
  try {
    const response = await aiServiceClient.chat([
      { role: 'system', content: 'You are a helpful Italian language tutor.' },
      { role: 'user', content: 'How do I say hello in Italian?' }
    ], 'ollama', 'gemma2:2b');
    
    console.log('Ollama response:', response);
  } catch (error) {
    console.error('Ollama chat failed:', error);
  }
}

// Example 2: Using LM Studio with Google Gemma 3N model
async function generateWithLMStudio() {
  try {
    const response = await aiServiceClient.generate(
      'Translate "Good morning" to Italian and explain when to use it.',
      {
        provider: 'lmstudio',
        model: 'google/gemma-3n-e4b',
        temperature: 0.7,
        max_tokens: 200
      }
    );
    
    console.log('LM Studio response:', response);
  } catch (error) {
    console.error('LM Studio generation failed:', error);
  }
}

// Example 3: Check if local servers are running
async function checkLocalServers() {
  const ollamaStatus = await aiServiceClient.checkLocalServer('ollama');
  const lmstudioStatus = await aiServiceClient.checkLocalServer('lmstudio');
  
  console.log('Ollama server:', ollamaStatus ? 'Running' : 'Not available');
  console.log('LM Studio server:', lmstudioStatus ? 'Running' : 'Not available');
}

// Example 4: Get available models for each provider
function listAvailableModels() {
  const providers = ['ollama', 'lmstudio', 'google', 'openai'] as const;
  
  providers.forEach(provider => {
    const models = aiServiceClient.getAvailableModels(provider);
    console.log(`${provider} models:`, models);
  });
}

// Example 5: AI Assistant with local model preference
async function useAssistantWithLocalModel() {
  try {
    // Try local model first, fallback to cloud
    const isOllamaAvailable = await aiServiceClient.checkLocalServer('ollama');
    
    const provider = isOllamaAvailable ? 'ollama' : 'google';
    const model = isOllamaAvailable ? 'gemma2:2b' : undefined;
    
    const response = await fetch('/api/ai/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Help me practice Italian greetings',
        selectedLanguage: 'it',
        provider,
        customModel: model
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('Assistant response with', provider + ':', data);
    }
  } catch (error) {
    console.error('Assistant request failed:', error);
  }
}

// Export functions for use in components
export {
  chatWithOllama,
  generateWithLMStudio,
  checkLocalServers,
  listAvailableModels,
  useAssistantWithLocalModel
};
