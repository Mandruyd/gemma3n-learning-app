// Configuration for AI service
// This file ensures the API key is available for the AI SDK

// For client-side usage in Next.js, we need to expose the env variable
export function getGoogleAPIKey(): string | undefined {
  // In Next.js, client-side env vars need NEXT_PUBLIC_ prefix
  // But since this is sensitive, we should handle it server-side
  if (typeof window === 'undefined') {
    // Server-side
    return process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  }
  
  // For client-side, we'll need to set up an API route
  // For now, return undefined and handle via API routes
  return undefined;
}

// Set the environment variable if it's available
if (typeof window === 'undefined' && process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
  // This ensures the env var is set for the Google provider
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
}
