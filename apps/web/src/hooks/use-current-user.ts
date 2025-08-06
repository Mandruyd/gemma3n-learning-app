/**
 * Current User Hook
 * 
 * Provides a unified interface to get the current user,
 * whether they are authenticated or anonymous.
 */

import { useUserProgressStore } from '@/store/user-progress';
import { AnonymousUserService } from '@/lib/services/anonymous-user-service';
import { getAnonymousDisplayName } from '@/lib/user-id-generator';

export interface CurrentUser {
  id: string;
  displayName: string;
  email?: string;
  isAnonymous: boolean;
  createdAt: string;
}

/**
 * Hook to get the current user (authenticated or anonymous)
 */
export function useCurrentUser(): CurrentUser | null {
  const { user, anonymousUser } = useUserProgressStore();

  if (user) {
    // Authenticated user
    return {
      id: user.id,
      displayName: user.email || user.user_metadata?.full_name || 'User',
      email: user.email,
      isAnonymous: false,
      createdAt: user.created_at,
    };
  }

  if (anonymousUser) {
    // Anonymous user
    return {
      id: anonymousUser.id,
      displayName: anonymousUser.displayName,
      isAnonymous: true,
      createdAt: anonymousUser.createdAt,
    };
  }

  return null;
}

/**
 * Hook to check if the current user is anonymous
 */
export function useIsAnonymous(): boolean {
  const { user, anonymousUser } = useUserProgressStore();
  return !user && !!anonymousUser;
}

/**
 * Hook to check if the current user is authenticated
 */
export function useIsAuthenticated(): boolean {
  const { user } = useUserProgressStore();
  return !!user;
}

/**
 * Hook to get user display information
 */
export function useUserDisplay() {
  const currentUser = useCurrentUser();

  if (!currentUser) {
    return {
      displayName: 'Guest',
      initials: 'G',
      isAnonymous: true,
    };
  }

  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return {
    displayName: currentUser.displayName,
    initials: getInitials(currentUser.displayName),
    isAnonymous: currentUser.isAnonymous,
    email: currentUser.email,
  };
}

/**
 * Hook to get the current user ID for API calls
 */
export function useCurrentUserId(): string | null {
  const currentUser = useCurrentUser();
  return currentUser?.id || null;
}
