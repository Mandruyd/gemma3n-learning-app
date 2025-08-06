'use client';

import React from 'react';
import { Section } from "@/lib/types";
import { motion, AnimatePresence } from "framer-motion";
import { LessonGridCard } from "./lesson-grid-card";
import { MotionSectionHeader } from "./motion-section-header";
import { LanguageCode } from "@/lib/languages";

interface SectionDisplayGridProps {
    section: Section;
    sectionIndex: number;
    unlockedLessons: string[];
    completedLessons: string[];
    allSections: Section[];
    selectedLanguage: LanguageCode;
}

export default function SectionDisplayGrid({ 
    section, 
    sectionIndex, 
    unlockedLessons, 
    completedLessons, 
    allSections, 
    selectedLanguage 
}: SectionDisplayGridProps) {
    // Find the next lesson to complete
    const nextLessonIndex = section.lessonIds.findIndex(
        (lessonId) => !completedLessons.includes(lessonId) && unlockedLessons.includes(lessonId)
    );

    // Calculate section progress
    const sectionProgress = section.lessonIds.length > 0 
        ? Math.round((completedLessons.filter(id => section.lessonIds.includes(id)).length / section.lessonIds.length) * 100)
        : 0;
    
    const completedInSection = completedLessons.filter(id => section.lessonIds.includes(id)).length;
    const isUnlocked = unlockedLessons.some(id => section.lessonIds.includes(id));

    // Animation variants for the section
    const sectionVariants = {
        hidden: { 
            opacity: 0, 
            y: 50 
        },
        visible: { 
            opacity: isUnlocked ? 1 : 0.6, 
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
            className="mb-20 relative"
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
        >
            {/* Animated Section Header with Framer Motion */}
            <MotionSectionHeader
                sectionIndex={sectionIndex}
                title={section.title}
                completedCount={completedInSection}
                totalCount={section.lessonIds.length}
                progress={sectionProgress}
                tooltipSentences={section.tooltipSentences}
                description={section.description}
                selectedLanguage={selectedLanguage as 'it' | 'es'}
            />
            
            {/* Animated Grid layout for lessons */}
            <motion.div 
                className="lesson-grid grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto"
                variants={gridVariants}
                initial="hidden"
                animate="visible"
            >
                <AnimatePresence>
                    {section.lessonIds.map((lessonId, lessonIndex) => {
                        const overallLevel = allSections.slice(0, sectionIndex).reduce((sum, s) => sum + s.lessonIds.length, 0) + lessonIndex + 1;
                        const isNextLesson = lessonIndex === nextLessonIndex;
                        
                        return (
                            <LessonGridCard
                                key={lessonId}
                                lessonId={lessonId}
                                lang={selectedLanguage}
                                unlockedLessons={unlockedLessons}
                                completedLessons={completedLessons}
                                overallLevel={overallLevel}
                                index={lessonIndex}
                                isNextLesson={isNextLesson}
                            />
                        );
                    })}
                </AnimatePresence>
            </motion.div>

            {/* Section separator */}
            {sectionIndex < allSections.length - 1 && (
                <div className="mt-12 flex items-center justify-center">
                    <div className="h-16 w-0.5 bg-gradient-to-b from-transparent via-border to-transparent opacity-30" />
                </div>
            )}
        </motion.section>
    );
}
