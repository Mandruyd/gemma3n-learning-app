'use client';

import { useEffect } from 'react';
import { useUserProgressStore } from '@/store/user-progress';

// This component runs client-side effects needed on initial load
export default function ClientStateInitializer() {
  const checkAndResetQuests = useUserProgressStore((state) => state.checkAndResetQuests);

  useEffect(() => {
    // Check daily quest reset condition once on mount
    checkAndResetQuests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  return null; // This component doesn't render anything
} 