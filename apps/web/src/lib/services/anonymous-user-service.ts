/**
 * Anonymous User Service
 * 
 * Handles the creation and management of anonymous users with large IDs
 * for the lite version of the learning app.
 */

import { generateLargeUserId, isAnonymousUserId, getAnonymousDisplayName } from '@/lib/user-id-generator';

const ANONYMOUS_USER_KEY = 'anonymous_user_id';
const ANONYMOUS_USER_DATA_KEY = 'anonymous_user_data';

export interface AnonymousUser {
  id: string;
  displayName: string;
  createdAt: string;
  isAnonymous: true;
}

export interface AnonymousUserData {
  // Basic user info
  id: string;
  displayName: string;
  createdAt: string;
  
  // Learning progress
  selectedLanguage: string;
  totalXP: number;
  gems: number;
  streak: number;
  completedLessons: string[];
  unlockedLessons: string[];
  
  // App state
  isWordBankEnabled: boolean;
  availableSkips: number;
  
  // Track if this data has been synced to server
  lastSyncedAt?: string;
  pendingSync?: boolean;
}

export class AnonymousUserService {
  /**
   * Get or create an anonymous user
   * 
   * @returns {AnonymousUser} The anonymous user object
   */
  static getOrCreateAnonymousUser(): AnonymousUser {
    if (typeof window === 'undefined') {
      // SSR fallback - generate a temporary user
      const tempId = generateLargeUserId();
      return {
        id: tempId,
        displayName: getAnonymousDisplayName(tempId),
        createdAt: new Date().toISOString(),
        isAnonymous: true,
      };
    }

    try {
      // Check if we already have an anonymous user
      const existingUserId = localStorage.getItem(ANONYMOUS_USER_KEY);
      
      if (existingUserId && isAnonymousUserId(existingUserId)) {
        return {
          id: existingUserId,
          displayName: getAnonymousDisplayName(existingUserId),
          createdAt: this.getCreationDate(existingUserId),
          isAnonymous: true,
        };
      }
      
      // Create a new anonymous user
      const newUserId = generateLargeUserId();
      const createdAt = new Date().toISOString();
      
      // Store the user ID
      localStorage.setItem(ANONYMOUS_USER_KEY, newUserId);
      
      // Initialize user data
      const initialData: AnonymousUserData = {
        id: newUserId,
        displayName: getAnonymousDisplayName(newUserId),
        createdAt,
        selectedLanguage: 'it',
        totalXP: 0,
        gems: 0,
        streak: 0,
        completedLessons: [],
        unlockedLessons: ['greetings-essentials'], // First lesson
        isWordBankEnabled: true,
        availableSkips: 0,
        pendingSync: false,
      };
      
      this.saveUserData(initialData);
      
      return {
        id: newUserId,
        displayName: getAnonymousDisplayName(newUserId),
        createdAt,
        isAnonymous: true,
      };
      
    } catch (error) {
      console.error('Error managing anonymous user:', error);
      
      // Fallback: create a session-only user
      const tempId = generateLargeUserId();
      return {
        id: tempId,
        displayName: getAnonymousDisplayName(tempId),
        createdAt: new Date().toISOString(),
        isAnonymous: true,
      };
    }
  }

  /**
   * Get anonymous user data from localStorage
   * 
   * @returns {AnonymousUserData | null} The user data or null if not found
   */
  static getUserData(): AnonymousUserData | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const data = localStorage.getItem(ANONYMOUS_USER_DATA_KEY);
      if (!data) return null;
      
      return JSON.parse(data);
    } catch (error) {
      console.error('Error loading anonymous user data:', error);
      return null;
    }
  }

  /**
   * Save anonymous user data to localStorage
   * 
   * @param data - The user data to save
   */
  static saveUserData(data: AnonymousUserData): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      localStorage.setItem(ANONYMOUS_USER_DATA_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving anonymous user data:', error);
    }
  }

  /**
   * Update specific fields in user data
   * 
   * @param updates - Partial data to update
   */
  static updateUserData(updates: Partial<AnonymousUserData>): void {
    const currentData = this.getUserData();
    if (!currentData) return;

    const updatedData = {
      ...currentData,
      ...updates,
      pendingSync: true, // Mark as needing sync
    };

    this.saveUserData(updatedData);
  }

  /**
   * Clear anonymous user data (when user signs up/logs in)
   */
  static clearAnonymousUser(): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      localStorage.removeItem(ANONYMOUS_USER_KEY);
      localStorage.removeItem(ANONYMOUS_USER_DATA_KEY);
    } catch (error) {
      console.error('Error clearing anonymous user data:', error);
    }
  }

  /**
   * Get creation date for a user ID
   * 
   * @param userId - The user ID
   * @returns {string} ISO date string
   */
  private static getCreationDate(userId: string): string {
    try {
      const timestamp = parseInt(userId.substring(0, 10));
      return new Date(timestamp * 1000).toISOString();
    } catch {
      return new Date().toISOString();
    }
  }

  /**
   * Check if current user is anonymous
   * 
   * @returns {boolean} True if using anonymous user
   */
  static isCurrentUserAnonymous(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    const userId = localStorage.getItem(ANONYMOUS_USER_KEY);
    return userId ? isAnonymousUserId(userId) : false;
  }

  /**
   * Get the current anonymous user ID
   * 
   * @returns {string | null} The anonymous user ID or null
   */
  static getCurrentAnonymousUserId(): string | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const userId = localStorage.getItem(ANONYMOUS_USER_KEY);
    return userId && isAnonymousUserId(userId) ? userId : null;
  }

  /**
   * Migrate anonymous data to authenticated user account
   * This would be called when an anonymous user signs up
   * 
   * @param authenticatedUserId - The new authenticated user ID
   * @returns {AnonymousUserData | null} The data to migrate or null
   */
  static prepareDataForMigration(authenticatedUserId: string): AnonymousUserData | null {
    const anonymousData = this.getUserData();
    
    if (!anonymousData) {
      return null;
    }

    // Mark as migrated and clear local storage
    this.clearAnonymousUser();
    
    return {
      ...anonymousData,
      lastSyncedAt: new Date().toISOString(),
      pendingSync: false,
    };
  }
}
