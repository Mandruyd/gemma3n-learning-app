/**
 * Error handling utility functions
 */

// Toast function type for dependency injection
export type ToastFunction = {
  error: (message: string) => void;
  success: (message: string) => void;
  info: (message: string) => void;
};

/**
 * Handles API errors with consistent logging and optional toast
 * @param error The error object
 * @param context Context information about where the error occurred
 * @param toastFn Optional toast function for notifications
 */
export function handleApiError(
  error: Error | unknown, 
  context: string,
  toastFn?: ToastFunction
): void {
  const errorMessage = error instanceof Error ? error.message : 'Unknown error';
  console.error(`${context}:`, errorMessage);
  
  if (toastFn) {
    toastFn.error(`${context}. Please try again.`);
  }
}

/**
 * Creates a standardized error handler for React Query mutations
 * @param context Context for the error
 * @param toastFn Optional toast function
 * @returns Error handler function
 */
export function createMutationErrorHandler(context: string, toastFn?: ToastFunction) {
  return (error: Error) => {
    handleApiError(error, context, toastFn);
  };
}

/**
 * Standard error messages for common scenarios
 */
export const ERROR_MESSAGES = {
  NETWORK: 'Network error occurred',
  UNAUTHORIZED: 'You are not authorized to perform this action',
  NOT_FOUND: 'The requested resource was not found',
  VALIDATION: 'Please check your input and try again',
  SERVER: 'A server error occurred',
  UNKNOWN: 'An unexpected error occurred',
} as const;
