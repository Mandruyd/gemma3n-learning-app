/**
 * Time formatting utility functions
 */

/**
 * Formats time in seconds to MM:SS format
 * @param seconds Time in seconds
 * @returns Formatted time string (e.g., "1:05")
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

/**
 * Formats time in milliseconds to MM:SS format
 * @param milliseconds Time in milliseconds
 * @returns Formatted time string
 */
export function formatTimeMs(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  return formatTime(seconds);
}

/**
 * Formats a timestamp to a readable format
 * @param date Date object or undefined
 * @returns Formatted timestamp or empty string
 */
export function formatTimestamp(date?: Date): string {
  if (!date) return '';
  return date.toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
}
