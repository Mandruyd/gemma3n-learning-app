/**
 * User ID Generator for Anonymous Users
 * 
 * This module provides functionality to generate large, unique user IDs
 * for anonymous users in the lite version of the app.
 */

/**
 * Generate a large, unique user ID for anonymous users
 * 
 * The ID will be a 15-digit number starting with a timestamp to ensure uniqueness
 * and roughly sortable by creation time.
 * 
 * Format: TTTTTTTTTTRRRRRR
 * - TTTTTTTTTT: 10-digit timestamp (seconds since epoch)
 * - RRRRRR: 6-digit random number for additional uniqueness
 * 
 * @returns {string} A 16-digit string representing the user ID
 */
export function generateLargeUserId(): string {
  // Get current timestamp in seconds (10 digits, good until year 2286)
  const timestamp = Math.floor(Date.now() / 1000);
  
  // Generate a 6-digit random number (000000-999999)
  const randomPart = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
  
  // Combine timestamp and random part
  const userId = `${timestamp}${randomPart}`;
  
  return userId;
}

/**
 * Validate if a string is a valid large user ID
 * 
 * @param userId - The user ID to validate
 * @returns {boolean} True if the ID matches the expected format
 */
export function isValidLargeUserId(userId: string): boolean {
  // Should be exactly 16 digits
  if (!/^\d{16}$/.test(userId)) {
    return false;
  }
  
  // Extract timestamp part (first 10 digits)
  const timestampPart = parseInt(userId.substring(0, 10));
  
  // Check if timestamp is reasonable (after 2020-01-01 and before 2050-01-01)
  const minTimestamp = 1577836800; // 2020-01-01
  const maxTimestamp = 2524608000; // 2050-01-01
  
  return timestampPart >= minTimestamp && timestampPart <= maxTimestamp;
}

/**
 * Check if a user ID is a large anonymous ID vs a UUID
 * 
 * @param userId - The user ID to check
 * @returns {boolean} True if it's a large anonymous ID, false if it's a UUID
 */
export function isAnonymousUserId(userId: string): boolean {
  // UUID format: 8-4-4-4-12 characters with hyphens
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  
  if (uuidRegex.test(userId)) {
    return false; // It's a UUID (authenticated user)
  }
  
  return isValidLargeUserId(userId);
}

/**
 * Generate a display name for anonymous users
 * 
 * @param userId - The anonymous user ID
 * @returns {string} A friendly display name
 */
export function getAnonymousDisplayName(userId: string): string {
  if (!isAnonymousUserId(userId)) {
    return 'Anonymous User';
  }
  
  // Use last 4 digits for a friendly identifier
  const lastFour = userId.slice(-4);
  return `Learner ${lastFour}`;
}

/**
 * Get the creation timestamp from an anonymous user ID
 * 
 * @param userId - The anonymous user ID
 * @returns {Date | null} The creation date or null if invalid
 */
export function getCreationDateFromUserId(userId: string): Date | null {
  if (!isAnonymousUserId(userId)) {
    return null;
  }
  
  try {
    const timestampPart = parseInt(userId.substring(0, 10));
    return new Date(timestampPart * 1000);
  } catch {
    return null;
  }
}
