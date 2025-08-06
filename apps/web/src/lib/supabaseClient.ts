import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL or Anon Key is missing. Make sure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in your .env.local file.');
  // You might want to throw an error here in production or handle it differently
}

// Create a single supabase client for interacting with your database
// This uses the new SSR-friendly browser client
export const supabase = createBrowserClient(supabaseUrl!, supabaseAnonKey!)

// Helper function to get the current user's session
export const getSession = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
};

// Helper function to get the current user
export const getUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
};

// Export the new client creators for gradual migration
export { createClient } from './supabase/client'
// Server client should be imported directly from './supabase/server' when needed
// to avoid importing server-only code in client components
