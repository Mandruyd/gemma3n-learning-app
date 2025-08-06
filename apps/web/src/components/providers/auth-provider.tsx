'use client';

import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useUserProgressStore } from '@/store/user-progress';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const setUser = useUserProgressStore(state => state.setUser);
  const loadInitialData = useUserProgressStore(state => state.loadInitialData);
  const previousUserId = useRef<string | null>(null);

  useEffect(() => {
    let isInitialLoad = true;

    // Set up auth listener
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('Supabase Auth event:', event);
        const currentUser = session?.user ?? null;
        const currentUserId = currentUser?.id ?? null;
        
        // Only update and reload data if the user ID actually changed
        if (previousUserId.current !== currentUserId) {
          console.log('User changed from', previousUserId.current, 'to', currentUserId);
          previousUserId.current = currentUserId;
          setUser(currentUser);
          
          // Don't load data on initial auth change if it's handled below
          if (!isInitialLoad) {
            loadInitialData();
          }
        }
      }
    );

    // Initial check in case the listener misses the initial state
    supabase.auth.getUser().then(({ data: { user } }) => {
      const userId = user?.id ?? null;
      const currentStoreUser = useUserProgressStore.getState().user;
      const currentStoreUserId = currentStoreUser?.id ?? null;
      
      if (userId !== currentStoreUserId) {
        console.log("Initial auth check: user changed from", currentStoreUserId, "to", userId);
        previousUserId.current = userId;
        setUser(user);
        loadInitialData();
      } else {
        console.log("Initial auth check: user unchanged, skipping data reload");
        // Still set the previous user ID for future comparisons
        previousUserId.current = userId;
      }
      
      isInitialLoad = false;
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, [setUser, loadInitialData]);

  return <>{children}</>;
}
