'use client';

import { useState, FormEvent } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button-el';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card-el';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle, Mail, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useUserProgressStore } from '@/store/user-progress';
import { getLanguageDisplayName } from '@/lib/language-utils';

// --- Flag Components (Can be moved to a shared location) ---
const ItalianFlag = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-6 h-4 border border-muted-foreground/50 rounded-sm">
        <rect width="1" height="2" fill="#009246"/>
        <rect width="1" height="2" x="1" fill="#ffffff"/>
        <rect width="1" height="2" x="2" fill="#ce2b37"/>
    </svg>
);

const SpanishFlag = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-6 h-4 border border-muted-foreground/50 rounded-sm">
        <rect width="3" height="2" fill="#c60b1e"/>
        <rect width="3" height="1" y="0.5" fill="#ffc400"/>
    </svg>
);

const RomanianFlag = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-6 h-4 border border-muted-foreground/50 rounded-sm">
        <rect width="1" height="2" fill="#002B7F"/>
        <rect width="1" height="2" x="1" fill="#FCD116"/>
        <rect width="1" height="2" x="2" fill="#CE1126"/>
    </svg>
);
// --- End Flag Components ---

export default function AuthPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSignUp, setIsSignUp] = useState(false); // Toggle between Login and Sign Up
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [appleLoading, setAppleLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const router = useRouter();
    
    // Get selected language from store
    const { selectedLanguage } = useUserProgressStore();
    const pageTitle = `${getLanguageDisplayName(selectedLanguage)}Lingo`;

    const handleAuth = async (event: FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);

        try {
            let response;
            if (isSignUp) {
                response = await supabase.auth.signUp({
                    email,
                    password,
                    // You can add options here, like redirect URL
                    // options: {
                    //   emailRedirectTo: `${window.location.origin}/`,
                    // },
                });
                if (!response.error && response.data.user) {
                    // Check if email confirmation is required
                    if (response.data.user.identities?.length === 0) { // Heuristic for email confirmation needed
                         setMessage('Please check your email to confirm your account.');
                         setEmail('');
                         setPassword('');
                    } else {
                        // Auto logged in (if email confirmation is off)
                         setMessage('Signup successful! Redirecting...');
                         // Re-fetch user progress in the store upon redirect
                         router.push('/'); // Redirect to home page
                    }
                }
            } else {
                response = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (!response.error && response.data.user) {
                    setMessage('Login successful! Redirecting...');
                     // Re-fetch user progress in the store upon redirect
                    router.push('/'); // Redirect to home page
                }
            }

            if (response?.error) {
                throw response.error;
            }
        } catch (error: any) {
            console.error("Authentication error:", error);
            setError(error.message || 'An unexpected error occurred.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setGoogleLoading(true);
        setError(null);
        setMessage(null);

        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/auth/callback`,
                    queryParams: {
                        access_type: 'offline',
                        prompt: 'consent',
                    },
                }
            });

            if (error) {
                throw error;
            }
        } catch (error: any) {
            console.error("Google sign-in error:", error);
            setError(error.message || 'Failed to sign in with Google');
            setGoogleLoading(false);
        }
    };

    const handleAppleSignIn = async () => {
        setAppleLoading(true);
        setError(null);
        setMessage(null);

        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'apple',
                options: {
                    redirectTo: `${window.location.origin}/auth/callback`,
                    scopes: 'email name'
                }
            });

            if (error) {
                throw error;
            }
        } catch (error: any) {
            console.error("Apple sign-in error:", error);
            setError(error.message || 'Failed to sign in with Apple');
            setAppleLoading(false);
        }
    };

    return (
        <motion.div
            className="min-h-screen bg-background flex items-center justify-center relative"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
        >
            {/* Background gradient effect */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute -inset-[10px] opacity-50">
                    <div className="absolute top-0 -left-4 w-72 h-72 bg-accent-teal rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob"></div>
                    <div className="absolute top-0 -right-4 w-72 h-72 bg-accent-teal rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000"></div>
                    <div className="absolute -bottom-8 left-20 w-72 h-72 bg-accent-teal rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-4000"></div>
                </div>
            </div>

            {/* Back button */}
            <Link href="/" className="absolute top-4 left-4 z-10">
                <Button variant="ghost" size="icon" className="min-h-[44px] min-w-[44px] sm:h-9 sm:w-9 hover:bg-accent-teal/10">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
            </Link>

            {/* Main Content */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="w-full max-w-md px-4 relative z-10"
            >
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <div className="h-12 w-12 rounded-xl bg-accent-teal flex items-center justify-center shadow-lg shadow-accent-teal/20">
                            <span className="text-white font-bold text-xl">
                                {selectedLanguage === 'it' ? 'I' : selectedLanguage === 'es' ? 'S' : 'R'}
                            </span>
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight">{pageTitle}</h1>
                    </div>
                    <p className="text-muted-foreground">
                        {isSignUp ? 'Start your language learning journey' : 'Continue your language learning journey'}
                    </p>
                </div>

                <Card hover className="border-accent-teal/20 shadow-xl">
                    <CardHeader className="text-center">
                        <CardTitle className="text-2xl font-bold">{isSignUp ? 'Create Account' : 'Welcome Back'}</CardTitle>
                        <CardDescription>{isSignUp ? 'Enter your email and password to sign up.' : 'Log in to continue learning.'}</CardDescription>
                    </CardHeader>
                    <form onSubmit={handleAuth}>
                        <CardContent className="space-y-4">
                            {error && (
                                <Alert variant="destructive">
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertTitle>Error</AlertTitle>
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            )}
                            {message && (
                                 <Alert variant="default" className="border-accent-teal/50 bg-accent-teal/10">
                                    <AlertCircle className="h-4 w-4 text-accent-teal" />
                                    <AlertTitle>Info</AlertTitle>
                                    <AlertDescription>{message}</AlertDescription>
                                </Alert>
                            )}
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled={loading}
                                    className="focus:border-accent-teal"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    minLength={6} // Supabase default minimum
                                    disabled={loading}
                                    className="focus:border-accent-teal"
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="flex flex-col gap-3 thumb-zone">
                            <Button 
                                type="submit" 
                                className="w-full bg-accent-teal hover:bg-accent-teal/90 text-white shadow-lg shadow-accent-teal/25 transition-all hover:shadow-xl hover:shadow-accent-teal/30" 
                                disabled={loading || googleLoading}
                            >
                                {loading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Log In')}
                            </Button>
                            
                            <div className="relative w-full">
                                <div className="absolute inset-0 flex items-center">
                                    <span className="w-full border-t" />
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-background px-2 text-muted-foreground">
                                        Or continue with
                                    </span>
                                </div>
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                className="w-full hover:border-accent-teal/50 hover:bg-accent-teal/5"
                                onClick={handleGoogleSignIn}
                                disabled={loading || googleLoading || appleLoading}
                            >
                                {googleLoading ? (
                                    'Redirecting...'
                                ) : (
                                    <>
                                        <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                                            <path
                                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                                fill="#4285F4"
                                            />
                                            <path
                                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                                fill="#34A853"
                                            />
                                            <path
                                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                                fill="#FBBC05"
                                            />
                                            <path
                                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                                fill="#EA4335"
                                            />
                                        </svg>
                                        Sign in with Google
                                    </>
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full hover:border-accent-teal/50 hover:bg-accent-teal/5"
                                onClick={handleAppleSignIn}
                                disabled={loading || googleLoading || appleLoading}
                            >
                                {appleLoading ? (
                                    'Redirecting...'
                                ) : (
                                    <>
                                        <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                                        </svg>
                                        Sign in with Apple
                                    </>
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="link"
                                className="text-accent-teal hover:text-accent-teal/80"
                                onClick={() => {
                                    setIsSignUp(!isSignUp);
                                    setError(null);
                                    setMessage(null);
                                }}
                                disabled={loading || googleLoading}
                            >
                                {isSignUp ? 'Already have an account? Log In' : "Don't have an account? Sign Up"}
                            </Button>
                        </CardFooter>
                    </form>
                </Card>

                {/* Language selector at bottom */}
                <div className="mt-6 flex justify-center">
                    <Link href="/language-select">
                        <Button variant="ghost" size="sm" className="gap-2 hover:bg-accent-teal/10">
                            {selectedLanguage === 'it' ? <ItalianFlag /> : selectedLanguage === 'es' ? <SpanishFlag /> : <RomanianFlag />}
                            <span className="text-sm">{getLanguageDisplayName(selectedLanguage)}</span>
                        </Button>
                    </Link>
                </div>
            </motion.div>
        </motion.div>
    );
}
