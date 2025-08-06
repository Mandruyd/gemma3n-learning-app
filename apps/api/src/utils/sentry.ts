import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

export function initSentry() {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    
    // Performance Monitoring
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    
    // Profiling
    profilesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    
    // Environment
    environment: process.env.NODE_ENV || 'development',
    
    // Integrations
    integrations: [
      // Enable profiling
      nodeProfilingIntegration(),
    ],
    
    // Additional options
    beforeSend(event, hint) {
      // Filter out certain errors if needed
      if (event.exception) {
        const error = hint.originalException as Error;
        // Example: Ignore certain Redis errors
        if (error && error.message && error.message.includes('ECONNREFUSED')) {
          return null;
        }
      }
      return event;
    },
  });
}

// Capture async errors
export function captureAsyncErrors() {
  process.on('unhandledRejection', (reason: any) => {
    console.error('Unhandled Promise Rejection:', reason);
    Sentry.captureException(reason);
  });

  process.on('uncaughtException', (error: Error) => {
    console.error('Uncaught Exception:', error);
    Sentry.captureException(error);
    // Give Sentry time to send the error before exiting
    Sentry.flush(2000).then(() => {
      process.exit(1);
    });
  });
}

// Export Sentry for direct use
export { Sentry };
