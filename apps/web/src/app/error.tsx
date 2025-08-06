'use client';

import { useEffect, useState } from 'react';
import { useUserProgressStore } from '@/store/user-progress';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';

const errorContent = {
  it: {
    title: "Qualcosa è andato storto!",
    description: "Si è verificato un errore durante il caricamento di questa pagina.",
    tryAgain: "Riprova",
    goHome: "Vai alla home",
    errorMessage: "Messaggio di errore:",
    learningTip: "Hai imparato: 'errore' significa 'error' in italiano!",
    encouragement: "Non preoccuparti, anche gli errori fanno parte dell'apprendimento!"
  },
  es: {
    title: "¡Algo salió mal!",
    description: "Se produjo un error al cargar esta página.",
    tryAgain: "Intentar de nuevo",
    goHome: "Ir al inicio",
    errorMessage: "Mensaje de error:",
    learningTip: "Has aprendido: 'error' significa 'error' en español!",
    encouragement: "¡No te preocupes, los errores también son parte del aprendizaje!"
  },
  default: {
    title: "Something went wrong!",
    description: "An error occurred while loading this page.",
    tryAgain: "Try again",
    goHome: "Go home",
    errorMessage: "Error message:",
    learningTip: "Even errors can be learning opportunities!",
    encouragement: "Don't worry, we'll help you get back on track."
  }
};

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const selectedLanguage = useUserProgressStore((state) => state.selectedLanguage);
  
  useEffect(() => {
    setMounted(true);
    // Log the error to console in development
    console.error('Error boundary caught:', error);
  }, [error]);

  // Get content based on selected language, with fallback
  const content = mounted && selectedLanguage && errorContent[selectedLanguage] 
    ? errorContent[selectedLanguage] 
    : errorContent.default;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-destructive/5 to-destructive/10">
      <div className="max-w-2xl w-full">
        <div className="bg-background border border-destructive/20 rounded-lg shadow-lg p-8">
          <div className="text-center space-y-6">
            {/* Error icon */}
            <div className="mx-auto w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center">
              <AlertCircle className="w-10 h-10 text-destructive" />
            </div>

            {/* Title and description */}
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-foreground">
                {content.title}
              </h1>
              <p className="text-muted-foreground">
                {content.description}
              </p>
            </div>

            {/* Error details (in development) */}
            {process.env.NODE_ENV === 'development' && error.message && (
              <div className="bg-muted/50 rounded-md p-4 text-left">
                <p className="text-sm font-medium mb-1">{content.errorMessage}</p>
                <p className="text-xs text-muted-foreground font-mono break-all">
                  {error.message}
                </p>
              </div>
            )}

            {/* Learning tip */}
            <div className="bg-primary/10 rounded-lg p-4">
              <p className="text-sm font-medium mb-1">
                {content.learningTip}
              </p>
              <p className="text-xs text-muted-foreground">
                {content.encouragement}
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={reset}
                size="lg"
                className="gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                {content.tryAgain}
              </Button>
              <Link href="/">
                <Button 
                  size="lg"
                  variant="outline"
                  className="gap-2"
                >
                  <Home className="w-4 h-4" />
                  {content.goHome}
                </Button>
              </Link>
            </div>

            {/* Additional language-specific error vocabulary */}
            {mounted && selectedLanguage && selectedLanguage !== 'default' && (
              <div className="mt-6 p-4 bg-secondary/10 rounded-lg">
                <h3 className="font-semibold text-sm mb-2">
                  {selectedLanguage === 'it' ? 'Vocabolario utile:' : 'Vocabulario útil:'}
                </h3>
                <div className="text-xs text-muted-foreground space-y-1">
                  {selectedLanguage === 'it' ? (
                    <>
                      <p>• problema = problem</p>
                      <p>• ricaricare = reload</p>
                      <p>• aiuto = help</p>
                    </>
                  ) : (
                    <>
                      <p>• problema = problem</p>
                      <p>• recargar = reload</p>
                      <p>• ayuda = help</p>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
