'use client';

import React, { useState, useEffect } from 'react';
import { Section, Lesson } from "@/lib/types";
import { motion } from "framer-motion";
import { getLesson } from "@/lib/lessons";
import { cn } from "@/lib/utils";
import { useUserProgressStore } from "@/store/user-progress";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface SectionDisplaySnakeProps {
    section: Section;
    sectionIndex: number;
    unlockedLessons: string[];
    completedLessons: string[];
    allSections: Section[];
    selectedLanguage: 'it' | 'es';
}

// Component to load and display individual lesson
function LessonCardSnake({ 
    lessonId, 
    lang, 
    unlockedLessons, 
    completedLessons, 
    overallLevel,
    index,
    totalLessons
}: {
    lessonId: string;
    lang: 'it' | 'es';
    unlockedLessons: string[];
    completedLessons: string[];
    overallLevel: number;
    index: number;
    totalLessons: number;
}) {
    const [lesson, setLesson] = useState<Lesson | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isHovered, setIsHovered] = useState(false);
    const { devMode } = useUserProgressStore();

    useEffect(() => {
        const fetchLesson = async () => {
            setIsLoading(true);
            try {
                const loadedLesson = await getLesson(lessonId, lang);
                setLesson(loadedLesson || null);
            } catch (error) {
                console.error(`Failed to load lesson ${lessonId}:`, error);
                setLesson(null);
            } finally {
                setIsLoading(false);
            }
        };
        fetchLesson();
    }, [lessonId, lang]);

    if (isLoading) {
        return (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-muted/20 animate-pulse backdrop-blur" />
        );
    }

    if (!lesson) {
        return null;
    }

    const isLocked = !devMode && !unlockedLessons.includes(lesson.id);
    const isCompleted = completedLessons.includes(lesson.id);

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ scale: isLocked ? 1 : 1.05 }}
            whileTap={{ scale: isLocked ? 1 : 0.95 }}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
            className="relative group"
        >
            {/* Glow effect */}
            {!isLocked && isHovered && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={cn(
                        "absolute inset-0 rounded-2xl blur-xl",
                        isCompleted ? "bg-green-500/30" : "bg-blue-500/30"
                    )}
                />
            )}
            
            {/* Lesson card */}
            <div 
                className={cn(
                    "relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl cursor-pointer transition-all duration-300",
                    "backdrop-blur-md border shadow-lg",
                    isCompleted ? "bg-gradient-to-br from-green-500/80 to-green-600/80 border-green-400/50 text-white" : 
                    isLocked ? "bg-gray-800/40 border-gray-700/50 text-gray-500" : 
                    "bg-gradient-to-br from-gray-800/60 to-gray-900/60 border-gray-700/50 text-white hover:border-blue-500/50",
                    !isLocked && "hover:shadow-2xl"
                )}
                onClick={() => {
                    if (!isLocked) {
                        window.location.href = `/lesson/${lesson.id}?lang=${lang}`;
                    }
                }}
            >
                {/* Inner content with glass effect */}
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/5 to-transparent" />
                
                <div className="relative h-full flex flex-col items-center justify-center p-2">
                    {/* Status indicator */}
                    {isCompleted && (
                        <motion.div 
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center shadow-md"
                        >
                            <svg className="w-3 h-3 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                        </motion.div>
                    )}
                    
                    {/* Icon */}
                    <div className={cn(
                        "text-2xl sm:text-3xl mb-1 transition-transform duration-300",
                        !isLocked && isHovered && "scale-110"
                    )}>
                        {React.createElement(lesson.icon)}
                    </div>
                    
                    {/* Title */}
                    <div className="text-[9px] sm:text-[10px] font-medium text-center leading-tight opacity-90">
                        {lesson.title}
                    </div>
                    
                    {/* XP Reward */}
                    {!isLocked && !isCompleted && (
                        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
                            <div className="bg-amber-500 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md whitespace-nowrap">
                                {lesson.xpReward} XP
                            </div>
                        </div>
                    )}
                    
                    {/* Lock overlay */}
                    {isLocked && (
                        <div className="absolute inset-0 rounded-2xl bg-gray-900/50 flex items-center justify-center">
                            <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                            </svg>
                        </div>
                    )}
                </div>
            </div>
            
            {/* Hover tooltip */}
            {!isLocked && isHovered && (
                <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute -top-8 left-1/2 -translate-x-1/2 z-10"
                >
                    <div className="bg-gray-900 text-white text-xs px-2 py-1 rounded-md shadow-lg whitespace-nowrap">
                        {isCompleted ? 'Review lesson' : 'Start lesson'}
                    </div>
                </motion.div>
            )}
        </motion.div>
    );
}

export default function SectionDisplaySnake({ 
    section, 
    sectionIndex, 
    unlockedLessons, 
    completedLessons, 
    allSections, 
    selectedLanguage 
}: SectionDisplaySnakeProps) {
    // Find the next lesson to complete
    const nextLessonIndex = section.lessonIds.findIndex(
        (lessonId) => !completedLessons.includes(lessonId) && unlockedLessons.includes(lessonId)
    );

    // Calculate vertical snake pattern positions
    const getPosition = (index: number) => {
        // Pattern: center, left, right, center, right, left, center...
        const patterns = [
            'center',     // 0
            'left',       // 1
            'right',      // 2
            'center',     // 3
            'right',      // 4
            'left',       // 5
            'center',     // 6
            'left',       // 7
            'right',      // 8
        ];
        
        return patterns[index % patterns.length];
    };

    // Group lessons by position for special layouts (like treasure chests)
    const lessonGroups: { lessons: string[], position: string }[] = [];
    let currentGroup: string[] = [];
    let lastPosition = '';

    section.lessonIds.forEach((lessonId, index) => {
        const position = getPosition(index);
        
        // Check if this should be a special group (e.g., treasure chest)
        if (index > 0 && index % 5 === 0) {
            // Every 5th lesson could be a special checkpoint
            if (currentGroup.length > 0) {
                lessonGroups.push({ lessons: currentGroup, position: lastPosition });
                currentGroup = [];
            }
            lessonGroups.push({ lessons: [lessonId], position: 'special' });
        } else {
            if (position !== lastPosition && currentGroup.length > 0) {
                lessonGroups.push({ lessons: currentGroup, position: lastPosition });
                currentGroup = [];
            }
            currentGroup.push(lessonId);
            lastPosition = position;
        }
    });
    
    if (currentGroup.length > 0) {
        lessonGroups.push({ lessons: currentGroup, position: lastPosition });
    }

    // Calculate section progress
    const sectionProgress = section.lessonIds.length > 0 
        ? Math.round((completedLessons.filter(id => section.lessonIds.includes(id)).length / section.lessonIds.length) * 100)
        : 0;
    
    const completedInSection = completedLessons.filter(id => section.lessonIds.includes(id)).length;
    const isUnlocked = unlockedLessons.some(id => section.lessonIds.includes(id));
    
    return (
        <motion.section 
            className="mb-16"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: isUnlocked ? 1 : 0.6, y: 0 }}
            transition={{ delay: sectionIndex * 0.1 }}
        >
            {/* Section Header Card */}
            <Card className="border-border/50 bg-card/30 backdrop-blur-sm mb-8 overflow-hidden">
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "h-10 w-10 rounded-xl flex items-center justify-center",
                                "bg-gradient-to-br",
                                sectionProgress === 100 ? "from-green-500/20 to-green-600/20" : "from-primary/20 to-primary/10"
                            )}>
                                <span className="text-lg font-bold">{sectionIndex + 1}</span>
                            </div>
                            <div>
                                <h3 className="text-xl sm:text-2xl font-semibold">{section.title}</h3>
                                <p className="text-sm text-muted-foreground">
                                    {completedInSection} of {section.lessonIds.length} lessons completed
                                </p>
                            </div>
                        </div>
                        {sectionProgress > 0 && (
                            <div className="text-right">
                                <div className="text-2xl font-bold text-primary">{sectionProgress}%</div>
                                <div className="text-xs text-muted-foreground">Complete</div>
                            </div>
                        )}
                    </div>
                    
                    {/* Section Progress Bar */}
                    <div className="relative">
                        <Progress value={sectionProgress} className="h-2" />
                        {sectionProgress > 0 && sectionProgress < 100 && (
                            <motion.div 
                                className="absolute top-0 right-0 h-2 w-1 bg-primary rounded-full"
                                animate={{ opacity: [0.5, 1, 0.5] }}
                                transition={{ repeat: Infinity, duration: 2 }}
                                style={{ right: `${100 - sectionProgress}%` }}
                            />
                        )}
                    </div>
                </div>
                
                {/* Decorative gradient line */}
                <div className="h-1 bg-gradient-to-r from-primary/0 via-primary/20 to-primary/0" />
            </Card>
            
            {/* Vertical snake layout */}
            <div className="relative max-w-sm mx-auto">
                {/* Background path with gradient */}
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2">
                    <div className="h-full bg-gradient-to-b from-border/20 via-border/40 to-border/20 rounded-full" />
                </div>
                
                {/* Lessons */}
                <div className="relative space-y-6">
                    {section.lessonIds.map((lessonId, lessonIndex) => {
                        const position = getPosition(lessonIndex);
                        const overallLevel = allSections.slice(0, sectionIndex).reduce((sum, s) => sum + s.lessonIds.length, 0) + lessonIndex + 1;
                        
                        // Special positioning for checkpoints/treasure chests
                        const isSpecial = lessonIndex > 0 && lessonIndex % 5 === 0;
                        const isNextLesson = lessonIndex === nextLessonIndex;
                        
                        return (
                            <div
                                key={lessonId}
                                className={cn(
                                    "relative flex items-center",
                                    position === 'center' && "justify-center",
                                    position === 'left' && "justify-start pl-4 sm:pl-8",
                                    position === 'right' && "justify-end pr-4 sm:pr-8",
                                    isSpecial && "justify-center scale-110"
                                )}
                            >
                                {/* Next lesson indicator */}
                                {isNextLesson && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ 
                                            repeat: Infinity, 
                                            repeatType: "reverse", 
                                            duration: 2,
                                            ease: "easeInOut"
                                        }}
                                        className="absolute -top-10 left-1/2 -translate-x-1/2 z-20"
                                    >
                                        <div className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-3 py-1 rounded-lg text-xs font-medium shadow-lg whitespace-nowrap backdrop-blur">
                                            Continue Here
                                        </div>
                                    </motion.div>
                                )}
                                {/* Connection line from path to lesson */}
                                {position !== 'center' && !isSpecial && (
                                    <div 
                                        className={cn(
                                            "absolute top-1/2 w-8 sm:w-12 h-px -translate-y-1/2",
                                            "bg-gradient-to-r from-border/20 to-border/40",
                                            position === 'left' && "left-1/2 -translate-x-full",
                                            position === 'right' && "right-1/2 translate-x-full"
                                        )}
                                    />
                                )}
                                
                                <LessonCardSnake
                                    lessonId={lessonId}
                                    lang={selectedLanguage}
                                    unlockedLessons={unlockedLessons}
                                    completedLessons={completedLessons}
                                    overallLevel={overallLevel}
                                    index={lessonIndex}
                                    totalLessons={section.lessonIds.length}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>
        </motion.section>
    );
}
