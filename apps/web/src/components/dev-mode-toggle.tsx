'use client';

import { useUserProgressStore } from '@/store/user-progress';
import { Button } from '@/components/ui/button';
import { Code2, Lock, Unlock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

export function DevModeToggle() {
    const { devMode, toggleDevMode } = useUserProgressStore();
    const [showConfirm, setShowConfirm] = useState(false);

    const handleToggle = () => {
        if (!devMode) {
            // Show confirmation when enabling
            setShowConfirm(true);
        } else {
            // Disable directly
            toggleDevMode();
        }
    };

    const confirmEnable = () => {
        toggleDevMode();
        setShowConfirm(false);
    };

    if (showConfirm) {
        return (
            <div className="fixed bottom-4 right-4 z-50 bg-background border rounded-lg p-4 shadow-lg max-w-sm">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Code2 className="h-4 w-4" />
                    Enable Dev Mode?
                </h3>
                <p className="text-sm text-muted-foreground mb-3">
                    This will unlock all lessons for testing purposes. Your progress will still be saved normally.
                </p>
                <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setShowConfirm(false)}>
                        Cancel
                    </Button>
                    <Button size="sm" onClick={confirmEnable}>
                        Enable
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={handleToggle}
            className={cn(
                "fixed bottom-4 right-4 z-50 gap-2",
                devMode && "text-green-500 hover:text-green-600"
            )}
            title={devMode ? "Dev Mode Enabled - Click to disable" : "Enable Dev Mode"}
        >
            {devMode ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            <span className="hidden sm:inline">
                {devMode ? "Dev Mode" : "Dev"}
            </span>
        </Button>
    );
}
