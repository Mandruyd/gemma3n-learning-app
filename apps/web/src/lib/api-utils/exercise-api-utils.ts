import { NextRequest, NextResponse } from 'next/server';
import { aiService } from '@/lib/ai-service';
import { sanitizeUserInput, validateExerciseParams } from '@/lib/ai-prompts';
import { verifyAuth } from '@/lib/auth-utils';
import { getLanguageDisplayName } from '@/lib/language-utils';
import { contentAPIClient } from '@/lib/content-api-client';
import { 
  ExerciseResponse, 
  ExerciseResponseType, 
  getExerciseSchemaForType 
} from '@/lib/ai-exercise-schemas';

export interface ExerciseAPIRequest {
  action: string;
  [key: string]: any;
}

export interface ExerciseAPIResponse {
  data?: any;
  error?: string;
  contentId?: string;
}

/**
 * Common authentication and validation for exercise API routes
 */
export async function validateExerciseRequest(
  request: NextRequest,
  validActions: string[]
): Promise<{ body: ExerciseAPIRequest; isAuthenticated: boolean } | NextResponse> {
  try {
    // Check authentication
    const auth = await verifyAuth(request);
    const isAuthenticated = !!auth;
    
    const body = await request.json();
    const { action, ...params } = body;
    
    // Validate action
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }
    
    // Validate parameters
    try {
      validateExerciseParams(params);
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return { body: { action, ...params }, isAuthenticated };
  } catch (error) {
    console.error('Exercise API validation error:', error);
    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400 }
    );
  }
}

/**
 * Common response generation for exercise API routes with structured output
 */
export async function generateStructuredExerciseResponse(
  prompt: string,
  responseType: ExerciseResponseType,
  action: string,
  options: {
    temperature?: number;
    storeContent?: {
      type: "story" | "conversation" | "detective" | "cooking" | "general";
      text: string;
      language: string;
      userId?: string;
      metadata?: Record<string, any>;
      ttl?: number;
    };
  } = {}
): Promise<ExerciseAPIResponse> {
  try {
    const schema = getExerciseSchemaForType(responseType);
    
    const response = await aiService.generateStructured(
      prompt,
      schema,
      {
        temperature: options.temperature || 0.7,
      }
    );

    let contentId: string | undefined;

    // Store content if requested
    if (options.storeContent) {
      try {
        contentId = await contentAPIClient.storeContent(options.storeContent);
      } catch (error) {
        console.error('Content storage error:', error);
        // Continue without content storage if it fails
      }
    }

    return {
      data: response,
      contentId
    };
  } catch (error) {
    console.error(`Structured exercise API error for action ${action}:`, error);
    throw error;
  }
}

/**
 * Common response generation for exercise API routes (legacy, for backward compatibility)
 */
export async function generateExerciseResponse(
  prompt: string,
  action: string,
  options: {
    temperature?: number;
    storeContent?: {
      type: "story" | "conversation" | "detective" | "cooking" | "general";
      text: string;
      language: string;
      userId?: string;
      metadata?: Record<string, any>;
      ttl?: number;
    };
  } = {}
): Promise<ExerciseAPIResponse> {
  try {
    const response = await aiService.generate(prompt, {
      temperature: options.temperature || 0.7,
    });

    let contentId: string | undefined;

    // Store content if requested
    if (options.storeContent) {
      try {
        contentId = await contentAPIClient.storeContent(options.storeContent);
      } catch (error) {
        console.error('Content storage error:', error);
        // Continue without content storage if it fails
      }
    }

    return {
      data: response,
      contentId
    };
  } catch (error) {
    console.error(`Exercise API error for action ${action}:`, error);
    throw error;
  }
}

/**
 * Common error handling for exercise API routes
 */
export function handleExerciseAPIError(error: any, action: string): NextResponse {
  console.error(`Exercise API error for action ${action}:`, error);
  
  if (error.message?.includes('timeout')) {
    return NextResponse.json(
      { error: 'Request timeout. Please try again.' },
      { status: 408 }
    );
  }

  if (error.message?.includes('rate limit')) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait and try again.' },
      { status: 429 }
    );
  }

  return NextResponse.json(
    { error: 'Failed to process request' },
    { status: 500 }
  );
}

/**
 * Create a standardized exercise API route handler
 */
export function createExerciseAPIHandler(
  validActions: string[],
  actionHandler: (action: string, params: any, isAuthenticated: boolean) => Promise<ExerciseAPIResponse>
) {
  return async function POST(request: NextRequest) {
    try {
      const validation = await validateExerciseRequest(request, validActions);
      
      // If validation returns a NextResponse, it's an error
      if (validation instanceof NextResponse) {
        return validation;
      }

      const { body, isAuthenticated } = validation;
      const { action, ...params } = body;

      const result = await actionHandler(action, params, isAuthenticated);

      return NextResponse.json(result);
    } catch (error: any) {
      return handleExerciseAPIError(error, 'unknown');
    }
  };
}

/**
 * Utility for parameter validation with common patterns
 */
export function validateRequiredParams(params: any, required: string[]): void {
  for (const param of required) {
    if (!params[param]) {
      throw new Error(`Missing required parameter: ${param}`);
    }
  }
}

/**
 * Utility for sanitizing user inputs with common patterns
 */
export function sanitizeExerciseInputs(params: any, inputConfigs: Array<{
  key: string;
  maxLength: number;
  required?: boolean;
}>): any {
  const sanitized = { ...params };

  for (const config of inputConfigs) {
    if (config.required && !params[config.key]) {
      throw new Error(`Missing required parameter: ${config.key}`);
    }
    
    if (params[config.key]) {
      sanitized[config.key] = sanitizeUserInput(params[config.key], config.maxLength);
    }
  }

  return sanitized;
}
