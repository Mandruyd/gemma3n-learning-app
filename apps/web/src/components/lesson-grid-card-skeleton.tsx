'use client';

import React from 'react';
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LessonGridCardSkeletonProps {
    index: number;
}

export function LessonGridCardSkeleton({ index }: LessonGridCardSkeletonProps) {
    const cardVariants = {
        hidden: { 
            opacity: 0, 
            y: 20
        },
        visible: { 
            opacity: 1, 
            y: 0,
            transition: {
                duration: 0.4,
                ease: "easeOut",
                delay: index * 0.05
            }
        }
    };

    return (
        <motion.div 
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="relative group"
        >
            <Card 
                className={cn(
                    "relative h-32 transition-all duration-300 overflow-hidden",
                    "backdrop-blur-md border bg-card/30 border-border/50"
                )}
            >
                <div className="relative h-full p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        {/* Icon skeleton */}
                        <Skeleton className="w-16 h-16 rounded-xl" />
                        
                        {/* Title and info skeleton */}
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-32" />
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-4 w-16" />
                                <Skeleton className="h-4 w-12" />
                            </div>
                        </div>
                    </div>
                    
                    {/* Status indicator skeleton */}
                    <Skeleton className="w-10 h-10 rounded-full" />
                </div>
            </Card>
        </motion.div>
    );
}
