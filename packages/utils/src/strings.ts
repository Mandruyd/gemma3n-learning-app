/**
 * String utility functions
 */

/**
 * Normalizes a string for comparison by trimming and converting to lowercase
 * @param str The string to normalize
 * @returns Normalized string
 */
export function normalizeString(str: string): string {
  return str.trim().toLowerCase();
}
