'use client';

import React from 'react';
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { LessonGridCardSkeleton } from "./lesson-grid-card-skeleton";

interface SectionDisplayGridSkeletonProps {
    sectionIndex: number;
    lessonCount?: number;
}

export function SectionDisplayGridSkeleton({ 
    sectionIndex, 
    lessonCount = 4 
}: SectionDisplayGridSkeletonProps) {
    const sectionVariants = {
        hidden: { 
            opacity: 0, 
            y: 50 
        },
        visible: { 
            opacity: 1, 
            y: 0,
            transition: {
                type: "spring",
                stiffness: 50,
                damping: 20,
                delay: sectionIndex * 0.15,
                staggerChildren: 0.1
            }
        }
    };

    const gridVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.08,
                delayChildren: 0.3
            }
        }
    };
    
    return (
        <motion.section 
            className="mb-16"
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
        >
            {/* Section Header Skeleton */}
            <div className="flex flex-col items-center mb-8 text-center">
                <div className="mb-6">
                    <Skeleton className="w-16 h-16 rounded-full mx-auto mb-4" />
                    <Skeleton className="h-8 w-48 mx-auto mb-2" />
                    <Skeleton className="h-4 w-64 mx-auto" />
                </div>
                
                <div className="w-full max-w-md">
                    <Skeleton className="h-2 w-full rounded-full mb-2" />
                    <div className="flex justify-between">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-3 w-12" />
                    </div>
                </div>
            </div>
            
            {/* Grid layout for lesson skeletons */}
            <motion.div 
                className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto"
                variants={gridVariants}
                initial="hidden"
                animate="visible"
            >
                {Array.from({ length: lessonCount }).map((_, index) => (
                    <LessonGridCardSkeleton key={index} index={index} />
                ))}
            </motion.div>

            {/* Section separator */}
            <div className="mt-12 flex items-center justify-center">
                <div className="h-16 w-0.5 bg-gradient-to-b from-transparent via-border to-transparent opacity-30" />
            </div>
        </motion.section>
    );
}
