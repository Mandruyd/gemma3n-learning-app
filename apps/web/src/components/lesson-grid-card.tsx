'use client';

import React, { useState } from 'react';
import { Lesson } from "@/lib/types";
import { motion } from "framer-motion";
import { useLesson } from "@/lib/services/lesson-api";
import { cn } from "@/lib/utils";
import { useUserProgressStore } from "@/store/user-progress";
import { Card } from "@/components/ui/card";
import { 
    Sparkles, Lock, CheckCircle2, ChevronRight, Zap, Gem,
    Smile, Hash, Palette, Eye, Users, Heart, Coffee, MapPin,
    MessageCircle, BookOpen, Brain, Gamepad2, Star, Globe, Bot
} from 'lucide-react';
import { LanguageCode } from "@/lib/languages";
import { LessonGridCardSkeleton } from "./lesson-grid-card-skeleton";
import { AnimatedNumber } from "@/components/ui/animated-number";

// Icon mapping for lesson icons
const ICON_MAP: Record<string, React.ComponentType<any>> = {
    'Smile': Smile,
    'Hash': Hash,
    'Palette': Palette,
    'Eye': Eye,
    'Users': Users,
    'Heart': Heart,
    'Coffee': Coffee,
    'MapPin': MapPin,
    'MessageCircle': MessageCircle,
    'BookOpen': BookOpen,
    'Brain': Brain,
    'Gamepad2': Gamepad2,
    'Star': Star,
    'Globe': Globe,
};

interface LessonGridCardProps {
    lessonId: string;
    lang: LanguageCode;
    unlockedLessons: string[];
    completedLessons: string[];
    overallLevel: number;
    index: number;
    isNextLesson: boolean;
}

export function LessonGridCard({ 
    lessonId, 
    lang, 
    unlockedLessons, 
    completedLessons, 
    overallLevel,
    index,
    isNextLesson
}: LessonGridCardProps) {
    const [isHovered, setIsHovered] = useState(false);
    const { devMode } = useUserProgressStore();
    
    // Use TanStack Query hook for efficient caching
    const { data: lesson, isLoading, error } = useLesson(lessonId, lang);

    if (isLoading) {
        return <LessonGridCardSkeleton index={index} />;
    }

    if (error || !lesson) {
        return null;
    }

    const isLocked = !devMode && !unlockedLessons.includes(lesson.id);
    const isCompleted = completedLessons.includes(lesson.id);
    const isAILesson = lesson.id.includes('ai-conversations');

    // Animation variants (more subtle)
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
                delay: index * 0.05
            }
        },
        hover: {
            scale: isLocked ? 1 : 1.01,
            transition: {
                duration: 0.2
            }
        }
    };

    const iconVariants = {
        initial: { scale: 1 },
        hover: { 
            scale: 1.05,
            transition: {
                duration: 0.2
            }
        }
    };

    return (
        <motion.div 
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            whileHover="hover"
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
            className="relative group"
        >
            {/* Next lesson indicator */}
            {isNextLesson && !isLocked && (
                <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ 
                        opacity: 1, 
                        y: 0,
                    }}
                    transition={{ 
                        duration: 0.3,
                        delay: 0.3
                    }}
                    className="absolute -top-3 left-4 z-20"
                >
                    <div className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-3 py-1 rounded-lg text-xs font-medium shadow-lg whitespace-nowrap flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Continue Here
                        <ChevronRight className="w-3 h-3" />
                    </div>
                </motion.div>
            )}

            {/* Subtle glow for next lesson */}
            {isNextLesson && !isLocked && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.15 }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0 rounded-xl bg-primary/10 pointer-events-none"
                />
            )}
            
            {/* Lesson card with hover glow */}
            <Card 
                className={cn(
                    "lesson-item relative h-32 cursor-pointer transition-all duration-300 overflow-hidden",
                    "backdrop-blur-md border",
                    isCompleted ? "bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/30" : 
                    isLocked ? "bg-muted/10 border-border/30 opacity-60" : 
                    isAILesson ? "bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/30" :
                    "bg-card/30 border-border/50 hover:border-primary/50",
                    !isLocked && "hover:shadow-lg hover:shadow-primary/20"
                )}
                onClick={() => {
                    if (!isLocked) {
                        window.location.href = `/lesson/${lesson.id}?lang=${lang}`;
                    }
                }}
            >
                {/* Animated background gradient on hover */}
                <motion.div 
                    className={cn(
                        "absolute inset-0 opacity-0",
                        isCompleted ? "bg-gradient-to-br from-green-500/5 to-transparent" : 
                        isAILesson ? "bg-gradient-to-br from-purple-500/5 to-transparent" :
                        "bg-gradient-to-br from-primary/5 to-transparent"
                    )}
                    animate={{ opacity: isHovered && !isLocked ? 1 : 0 }}
                    transition={{ duration: 0.3 }}
                />
                
                <div className="relative h-full p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        {/* Animated Icon */}
                        <motion.div 
                            className={cn(
                                "w-16 h-16 rounded-xl flex items-center justify-center",
                                "bg-gradient-to-br transition-all duration-300",
                                isCompleted ? "from-green-500/20 to-green-600/20" : 
                                isLocked ? "from-muted/20 to-muted/10" : 
                                isAILesson ? "from-purple-500/20 to-pink-500/20" :
                                "from-primary/20 to-primary/10"
                            )}
                            variants={iconVariants}
                            initial="initial"
                            whileHover="hover"
                        >
                            {(() => {
                                // Since the API returns icon as a string, we need to map it to a component
                                let IconComponent: React.ComponentType<any>;
                                
                                // Map string icons to components
                                const iconMap: Record<string, React.ComponentType<any>> = {
                                    'Smile': Smile,
                                    'Hash': Hash,
                                    'Palette': Palette,
                                    'Eye': Eye,
                                    'Users': Users,
                                    'Heart': Heart,
                                    'Coffee': Coffee,
                                    'MapPin': MapPin,
                                    'MessageCircle': MessageCircle,
                                    'BookOpen': BookOpen,
                                    'Brain': Brain,
                                    'Gamepad2': Gamepad2,
                                    'Star': Star,
                                    'Globe': Globe,
                                    'Bot': Bot,
                                    'Pizza': Coffee, // Fallback
                                    'Timer': Zap, // Fallback
                                    'Dumbbell': Heart, // Fallback
                                    'Activity': Zap, // Fallback
                                    'Salad': Coffee, // Fallback
                                    'HeartPulse': Heart, // Fallback
                                    'Utensils': Coffee, // Fallback
                                    'Apple': Heart, // Fallback
                                    'Carrot': Coffee, // Fallback
                                };
                                
                                // Get the icon component based on the string name
                                if (typeof lesson.icon === 'string') {
                                    IconComponent = iconMap[lesson.icon] || BookOpen;
                                } else if (typeof lesson.icon === 'function') {
                                    // In case it's already a component (shouldn't happen with API)
                                    IconComponent = lesson.icon;
                                } else {
                                    // Fallback
                                    IconComponent = BookOpen;
                                }
                                
                                // Render the icon
                                return <IconComponent className={cn(
                                    "w-8 h-8",
                                    isCompleted ? "text-green-500" : 
                                    isLocked ? "text-muted-foreground" : 
                                    isAILesson ? "text-purple-500" :
                                    "text-primary"
                                )} />;
                            })()}
                        </motion.div>
                        
                        {/* Title and info */}
                        <div>
                            <h3 className={cn(
                                "font-semibold text-base mb-1",
                                isLocked && "text-muted-foreground"
                            )}>
                                {lesson.title}
                            </h3>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                {!isLocked && (
                                    <>
                                        <motion.span 
                                            className="flex items-center gap-1"
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.2 }}
                                        >
                                            <Zap className="w-3 h-3 text-amber-500" />
                                            <AnimatedNumber value={lesson.xpReward} suffix=" XP" />
                                        </motion.span>
                                        {lesson.gemRewardOnCompletion && lesson.gemRewardOnCompletion > 0 && (
                                            <motion.span 
                                                className="flex items-center gap-1"
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.3 }}
                                            >
                                                <Gem className="w-3 h-3 text-purple-500" />
                                                <AnimatedNumber value={lesson.gemRewardOnCompletion} />
                                            </motion.span>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                    
                    {/* Status indicator */}
                    <div className="flex items-center">
                        {isCompleted ? (
                            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                                <CheckCircle2 className="w-6 h-6 text-green-500" />
                            </div>
                        ) : isLocked ? (
                            <div className="w-10 h-10 rounded-full bg-muted/20 flex items-center justify-center">
                                <Lock className="w-5 h-5 text-muted-foreground" />
                            </div>
                        ) : (
                            <motion.div 
                                className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center"
                                animate={{ x: isHovered ? 2 : 0 }}
                                transition={{ duration: 0.2 }}
                            >
                                <ChevronRight className="w-6 h-6 text-primary" />
                            </motion.div>
                        )}
                    </div>
                </div>
            </Card>
        </motion.div>
    );
}
