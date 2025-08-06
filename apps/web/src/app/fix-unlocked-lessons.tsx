'use client';

import { useEffect } from 'react';
import { useUserProgressStore } from '@/store/user-progress';

export default function FixUnlockedLessons() {
    useEffect(() => {
        // Clear old localStorage data
        if (typeof window !== 'undefined') {
            localStorage.removeItem('anonymousUserProgress');
            console.log('Cleared old localStorage data');
            
            // Force reload the store with new defaults
            const store = useUserProgressStore.getState();
            store.loadInitialData().then(() => {
                console.log('Reloaded with new defaults');
                console.log('Current unlocked Italian lessons:', store.unlockedLessons_it);
                console.log('Current unlocked Spanish lessons:', store.unlockedLessons_es);
            });
        }
    }, []);
    
    return (
        <div className="p-4">
            <h1>Fixing unlocked lessons...</h1>
            <p>Check the console for details.</p>
            <a href="/" className="text-blue-500 underline">Go back to home</a>
        </div>
    );
}
