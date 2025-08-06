// Service to interact with AI models using Ollama SDK with native structured output
import { Ollama } from 'ollama';
import { z } from 'zod';
import { getLanguageName } from './languages';
import { 
  AIResponseSchema, 
  ResponseType, 
  AIResponse,
  getSchemaForType,
  OLLAMA_JSON_SCHEMAS 
} from './ai-schemas';
import './ai-config'; // Ensure env vars are set

interface AIGenerateOptions {
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  responseFormat?: 'json' | 'text';
  jsonSchema?: any;
}

type SupportedProvider = 'ollama';

class AIService {
  private defaultModel: string = 'gemma3n:e4b'; // Default Ollama model
  private client: Ollama;
  
  constructor() {
    // Initialize Ollama client
    this.client = new Ollama({
      host: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
      headers: {
        'User-Agent': 'LearningApp/1.0',
      }
    });

    // Log configuration
    if (typeof window === 'undefined') {
      console.log(`Ollama configured at: ${process.env.OLLAMA_BASE_URL || 'http://localhost:11434'}`);
    }
  }

  private getModel(customModel?: string): string {
    return customModel || this.defaultModel;
  }

  async generate(prompt: string, options?: AIGenerateOptions & { model?: string }): Promise<string> {
    try {
      const response = await this.client.generate({
        model: this.getModel(options?.model),
        prompt,
        options: {
          temperature: options?.temperature ?? 0.7,
          top_p: options?.top_p,
          num_predict: options?.max_tokens,
        },
      });

      return response.response.trim();
    } catch (error) {
      console.error('Error in AI generation:', error);
      throw new Error(`AI generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Generate structured response using native Ollama JSON format
  async generateStructured<T extends ResponseType>(
    prompt: string, 
    responseType: T,
    options?: AIGenerateOptions & { model?: string }
  ): Promise<AIResponse> {
    try {
      const response = await this.client.generate({
        model: this.getModel(options?.model),
        prompt,
        format: 'json',
        options: {
          temperature: options?.temperature ?? 0.1, // Lower temperature for more consistent JSON
          top_p: options?.top_p ?? 0.9,
          num_predict: options?.max_tokens ?? 2000,
        },
      });

      // Clean and parse the JSON response
      let cleanedResponse = response.response.trim();
      
      // Remove any text before the first { or [
      const jsonStart = Math.min(
        cleanedResponse.indexOf('{') === -1 ? Infinity : cleanedResponse.indexOf('{'),
        cleanedResponse.indexOf('[') === -1 ? Infinity : cleanedResponse.indexOf('[')
      );
      
      if (jsonStart !== Infinity && jsonStart > 0) {
        cleanedResponse = cleanedResponse.substring(jsonStart);
      }
      
      // Remove any text after the last } or ]
      const lastBrace = cleanedResponse.lastIndexOf('}');
      const lastBracket = cleanedResponse.lastIndexOf(']');
      const jsonEnd = Math.max(lastBrace, lastBracket);
      
      if (jsonEnd !== -1 && jsonEnd < cleanedResponse.length - 1) {
        cleanedResponse = cleanedResponse.substring(0, jsonEnd + 1);
      }
      
      // Try to fix common JSON issues
      cleanedResponse = cleanedResponse
        .replace(/,(\s*[}\]])/g, '$1') // Remove trailing commas
        .replace(/([{,]\s*)(\w+):/g, '$1"$2":') // Quote unquoted keys
        .replace(/:\s*'([^']*)'/g, ': "$1"') // Replace single quotes with double quotes
        .replace(/\\\\n/g, '\\n') // Fix double-escaped newlines
        .replace(/\n/g, '\\n') // Escape actual newlines
        .replace(/\r/g, '\\r') // Escape carriage returns
        .replace(/\t/g, '\\t'); // Escape tabs

      let parsedResponse;
      try {
        parsedResponse = JSON.parse(cleanedResponse);
      } catch (parseError) {
        console.error('JSON Parse Error:', parseError);
        console.error('Cleaned Response:', cleanedResponse);
        
        // Try one more fix for unterminated strings
        try {
          // Find incomplete strings and try to close them
          const lines = cleanedResponse.split('\\n');
          const fixedLines = lines.map(line => {
            // If line has an opening quote but no closing quote, add one
            const quoteCount = (line.match(/"/g) || []).length;
            if (quoteCount % 2 === 1 && !line.trim().endsWith(',') && !line.trim().endsWith('}') && !line.trim().endsWith(']')) {
              return line + '"';
            }
            return line;
          });
          
          const fixedResponse = fixedLines.join('\\n');
          parsedResponse = JSON.parse(fixedResponse);
        } catch (secondParseError) {
          console.error('Second JSON Parse Error:', secondParseError);
          const originalError = parseError instanceof Error ? parseError.message : 'Unknown parse error';
          throw new Error(`Failed to parse JSON response after cleanup attempts. Original error: ${originalError}`);
        }
      }
      
      // Validate against schema
      const validated = AIResponseSchema.parse(parsedResponse);
      
      return validated;
    } catch (error) {
      console.error('Error in structured AI generation:', error);
      throw new Error(`Structured AI generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Generate structured response with simplified prompts
  async generateStructuredResponse(
    query: string,
    responseType: ResponseType,
    language: string = 'Italian',
    options?: AIGenerateOptions & { model?: string }
  ): Promise<AIResponse> {
    const promptTemplates = {
      conjugation: (query: string, language: string) => 
        `Analyze this ${language} verb conjugation query: "${query}". Provide a complete conjugation table for the verb found in the query.`,
      
      translation: (query: string, language: string) =>
        `Translate this text and provide context: "${query}". Language: ${language}`,
      
      grammar: (query: string, language: string) =>
        `Explain this ${language} grammar concept: "${query}". Provide clear rules and examples.`,
      
      vocabulary: (query: string, language: string) =>
        `Provide vocabulary related to: "${query}" in ${language}. Include definitions, examples, and pronunciation.`,
      
      phrases: (query: string, language: string) =>
        `Provide common ${language} phrases for: "${query}". Include usage context and pronunciation.`,
      
      cultural: (query: string, language: string) =>
        `Explain the cultural aspect: "${query}" related to ${language} culture. Include customs and etiquette.`,
      
      comparison: (query: string, language: string) =>
        `Compare and explain the differences: "${query}" in ${language}. Show clear distinctions with examples.`,
    };

    const prompt = promptTemplates[responseType](query, language);
    return this.generateStructured(prompt, responseType, options);
  }

  async checkConnection(customModel?: string): Promise<boolean> {
    try {
      // Try a simple generation to check if the API is working
      await this.client.generate({
        model: this.getModel(customModel),
        prompt: 'Hello',
        options: {
          num_predict: 5,
        },
      });
      return true;
    } catch (error) {
      console.error('Ollama connection check failed:', error);
      return false;
    }
  }

  // Generate a conversation response
  async chat(messages: { role: 'user' | 'assistant' | 'system'; content: string }[], customModel?: string): Promise<string> {
    try {
      const response = await this.client.chat({
        model: this.getModel(customModel),
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
      });

      return response.message.content.trim();
    } catch (error) {
      console.error('Error in Ollama chat:', error);
      // Fallback to generate if chat fails
      const prompt = messages
        .map(msg => `${msg.role === 'user' ? 'User' : msg.role === 'system' ? 'System' : 'Assistant'}: ${msg.content}`)
        .join('\n') + '\nAssistant:';
      
      return this.generate(prompt, { model: customModel });
    }
  }

  // Stream a conversation response
  async *chatStream(messages: { role: 'user' | 'assistant' | 'system'; content: string }[], customModel?: string): AsyncGenerator<string, void, unknown> {
    try {
      const response = await this.client.chat({
        model: this.getModel(customModel),
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        stream: true,
      });

      for await (const part of response) {
        if (part.message?.content) {
          yield part.message.content;
        }
      }
    } catch (error) {
      console.error('Error in Ollama chat stream:', error);
      throw error;
    }
  }

  // Evaluate if a student's answer is correct
  async evaluateAnswer(question: string, correctAnswer: string, studentAnswer: string, language: string, customModel?: string): Promise<{
    isCorrect: boolean;
    feedback: string;
    explanation?: string;
  }> {
    const languageName = getLanguageName(language);
    const prompt = `You are a language learning assistant evaluating a student's ${languageName} answer.

Question: ${question}
Correct Answer: ${correctAnswer}
Student's Answer: ${studentAnswer}

Evaluate if the student's answer is correct (considering minor spelling variations and synonyms).
Provide brief encouraging feedback and a brief explanation if wrong.

Respond in JSON format with this structure:
{
  "isCorrect": boolean,
  "feedback": "string",
  "explanation": "string (optional)"
}`;

    try {
      const response = await this.client.generate({
        model: this.getModel(customModel),
        prompt,
        format: 'json',
        options: {
          temperature: 0.3,
        },
      });
      
      const result = JSON.parse(response.response);
      return {
        isCorrect: result.isCorrect || false,
        feedback: result.feedback || 'No feedback available',
        explanation: result.explanation,
      };
    } catch (error) {
      console.error('Error in AI evaluation:', error);
      // Fallback to simple string comparison if AI fails
      const isCorrect = studentAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
      return {
        isCorrect,
        feedback: isCorrect ? "Correct!" : "Not quite right.",
        explanation: isCorrect ? undefined : `The correct answer is: ${correctAnswer}`
      };
    }
  }

  // Generate hints for exercises
  async generateHint(question: string, correctAnswer: string, language: string, customModel?: string): Promise<string> {
    const languageName = getLanguageName(language);
    const prompt = `Generate a helpful hint for this ${languageName} language exercise without giving away the answer:
Question: ${question}
Correct Answer: ${correctAnswer}

Provide a brief, helpful hint:`;

    try {
      const response = await this.client.generate({
        model: this.getModel(customModel),
        prompt,
        options: {
          temperature: 0.5,
        },
      });
      
      return response.response.trim();
    } catch (error) {
      console.error('Error generating hint:', error);
      return "Think about the context and try to remember similar words you've learned.";
    }
  }

  // Generate example sentences
  async generateExamples(word: string, language: string, count: number = 3, customModel?: string): Promise<string[]> {
    const languageName = getLanguageName(language);
    const prompt = `Generate ${count} simple example sentences in ${languageName} using the word "${word}".
Format each sentence on a new line with its English translation in parentheses.`;

    try {
      const response = await this.client.generate({
        model: this.getModel(customModel),
        prompt,
      });
      
      return response.response.split('\n').filter(line => line.trim()).slice(0, count);
    } catch (error) {
      console.error('Error generating examples:', error);
      return [`Example with ${word}`];
    }
  }

  // List available models
  async getAvailableModels(): Promise<string[]> {
    try {
      const response = await this.client.list();
      return response.models.map(model => model.name);
    } catch (error) {
      console.error('Error fetching available models:', error);
      return [
        'gemma3n:e4b',
        'gemma2:2b',
        'gemma2:9b',
        'codellama:7b',
        'mistral:7b'
      ];
    }
  }

  // Check if the Ollama server is running
  async checkServer(): Promise<boolean> {
    try {
      await this.client.list();
      return true;
    } catch (error) {
      console.error('Ollama server check failed:', error);
      return false;
    }
  }

  // Pull a model from the Ollama library
  async pullModel(modelName: string): Promise<void> {
    try {
      const response = await this.client.pull({
        model: modelName,
        stream: true,
      });

      // You could emit progress events here if needed
      for await (const part of response) {
        console.log('Pull progress:', part);
      }
    } catch (error) {
      console.error('Error pulling model:', error);
      throw error;
    }
  }

  // Show model information
  async showModel(modelName: string): Promise<any> {
    try {
      return await this.client.show({ model: modelName });
    } catch (error) {
      console.error('Error showing model info:', error);
      throw error;
    }
  }

  // Generate embeddings for semantic similarity
  async generateEmbeddings(text: string | string[], customModel?: string): Promise<number[][]> {
    try {
      const response = await this.client.embed({
        model: this.getModel(customModel),
        input: text,
      });
      
      return response.embeddings;
    } catch (error) {
      console.error('Error generating embeddings:', error);
      throw error;
    }
  }

  // Generate structured response for practice schemas
  async generateStructuredPractice(
    prompt: string,
    schema: any,
    options?: AIGenerateOptions & { model?: string }
  ): Promise<any> {
    try {
      const response = await this.client.generate({
        model: this.getModel(options?.model),
        prompt,
        format: schema,
        options: {
          temperature: options?.temperature ?? 0.1,
          top_p: options?.top_p ?? 0.9,
          num_predict: options?.max_tokens ?? 2000,
        },
      });

      // Clean and parse the JSON response (using same logic as generateStructured)
      let cleanedResponse = response.response.trim();
      
      // Remove any text before the first { or [
      const jsonStart = Math.min(
        cleanedResponse.indexOf('{') === -1 ? Infinity : cleanedResponse.indexOf('{'),
        cleanedResponse.indexOf('[') === -1 ? Infinity : cleanedResponse.indexOf('[')
      );
      
      if (jsonStart !== Infinity && jsonStart > 0) {
        cleanedResponse = cleanedResponse.substring(jsonStart);
      }
      
      // Remove any text after the last } or ]
      const lastBrace = cleanedResponse.lastIndexOf('}');
      const lastBracket = cleanedResponse.lastIndexOf(']');
      const jsonEnd = Math.max(lastBrace, lastBracket);
      
      if (jsonEnd !== -1 && jsonEnd < cleanedResponse.length - 1) {
        cleanedResponse = cleanedResponse.substring(0, jsonEnd + 1);
      }
      
      // Try to fix common JSON issues for practice responses
      cleanedResponse = cleanedResponse
        .replace(/,(\s*[}\]])/g, '$1') // Remove trailing commas
        .replace(/([{,]\s*)(\w+):/g, '$1"$2":') // Quote unquoted keys
        .replace(/:\s*'([^']*)'/g, ': "$1"'); // Replace single quotes with double quotes

      let parsedResponse;
      try {
        parsedResponse = JSON.parse(cleanedResponse);
      } catch (parseError) {
        console.error('JSON Parse Error in generateStructuredPractice:', parseError);
        console.error('Cleaned Response:', cleanedResponse);
        console.error('First 200 chars:', cleanedResponse.substring(0, 200));
        
        // Try a more aggressive fix - handle escaped characters properly
        try {
          let alternativeResponse = cleanedResponse
            .replace(/\\n/g, '\n') // Convert escaped newlines to actual newlines
            .replace(/\\r/g, '\r') // Convert escaped carriage returns
            .replace(/\\t/g, '\t') // Convert escaped tabs
            .replace(/\n/g, ' ') // Replace actual newlines with spaces
            .replace(/\r/g, ' ') // Replace carriage returns with spaces  
            .replace(/\t/g, ' ') // Replace tabs with spaces
            .replace(/\s+/g, ' '); // Collapse multiple spaces
          
          parsedResponse = JSON.parse(alternativeResponse);
        } catch (secondParseError) {
          console.error('Second JSON Parse Error in generateStructuredPractice:', secondParseError);
          const originalError = parseError instanceof Error ? parseError.message : 'Unknown parse error';
          throw new Error(`Failed to parse JSON response after cleanup attempts. Original error: ${originalError}`);
        }
      }
      
      return parsedResponse;
    } catch (error) {
      console.error('Error in structured practice generation:', error);
      throw new Error(`Structured practice generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

// Export singleton instance
export const aiService = new AIService();
