import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

/**
 * Verify authentication from request
 * Checks both Bearer token and cookies
 * @returns User object with userId or null if not authenticated
 */
export async function verifyAuth(request: NextRequest): Promise<{ userId: string } | null> {
  const authHeader = request.headers.get('authorization');
  
  // First check for Bearer token (for API calls)
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    
    // Create a client instance with the Bearer token
    const supabaseWithToken = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          detectSessionInUrl: false,
          persistSession: false,
        },
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
        cookies: {
          get() { return undefined },
          set() {},
          remove() {},
        },
      }
    );
    
    const { data: { user }, error } = await supabaseWithToken.auth.getUser();
    
    if (!error && user?.id) {
      return { userId: user.id };
    }
  }
  
  // If no Bearer token, check cookies (for browser requests)
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user?.id) {
    return null;
  }

  return { userId: user.id };
}

export const SECURITY_LIMITS = {
  ai: {
    chat: {
      maxMessages: { auth: 20, anon: 5 },
      maxMessageLength: 2000, // Same for both
    },
    generate: {
      maxPromptLength: { auth: 2000, anon: 2000 },
      maxTokens: { auth: 2000, anon: 2000 },
      defaultTokens: { auth: 500, anon: 2000 },
    },
    speech: {
      maxTextLength: { auth: 500, anon: 200 },
    },
  },
}
