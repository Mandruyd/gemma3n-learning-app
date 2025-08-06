'use client';

import { useUserProgressStore } from '@/store/user-progress';
import { Button } from '@/components/ui/button';
import { Code2, Lock, Unlock } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function DevModeHeaderToggle() {
    const { devMode, toggleDevMode } = useUserProgressStore();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                        "gap-2",
                        devMode && "text-green-500 hover:text-green-600"
                    )}
                >
                    {devMode ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                    <span className="hidden sm:inline">
                        {devMode ? "Dev Mode" : "Dev"}
                    </span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                    onClick={toggleDevMode}
                    className="cursor-pointer"
                >
                    <Code2 className="mr-2 h-4 w-4" />
                    {devMode ? "Disable Dev Mode" : "Enable Dev Mode"}
                </DropdownMenuItem>
                {!devMode && (
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">
                        Unlock all lessons for testing
                    </div>
                )}
                {devMode && (
                    <div className="px-2 py-1.5 text-xs text-green-600">
                        All lessons unlocked
                    </div>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
