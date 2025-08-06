import { Lesson, Section, Exercise, Chapter } from "./types";
import * as Icons from "lucide-react";
import React from 'react';
import { lessonLoader } from './services/lesson-loader';

// Type for the icon names used in JSON (keys of lucide-react)
type IconName = keyof typeof Icons;

interface ProcessedLessonData {
    lessonsMap: Map<string, Lesson>;
    sections: Section[];
    chapters?: Chapter[];
}

// Simple in-memory cache for loaded lesson data
const lessonCache = new Map<string, ProcessedLessonData>();

// Shuffle array helper
function shuffleArray<T>(array: T[]): T[] {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// Main function to load lessons using the new structure
export const loadLessonsAndSections = async (lang: 'it' | 'es' | 'fr' | 'de' | 'pt' = 'it'): Promise<ProcessedLessonData> => {
    const cacheKey = `${lang}_multilang`;
    
    // Check cache first
    if (lessonCache.has(cacheKey)) {
        console.log(`Cache hit for language: ${lang}`);
        return lessonCache.get(cacheKey)!;
    }

    console.log(`Loading lessons for language: ${lang}`);
    try {
        // Load sections using the new lesson loader
        const sectionData = await lessonLoader.loadSections(lang);
        const lessonsMap = new Map<string, Lesson>();
        
        // Convert SectionData to Section and load lessons
        const sections: Section[] = [];
        for (const sData of sectionData) {
            const lessons = await lessonLoader.loadLessons(sData.lessonIds, lang);
            
            // Process lessons and add icons
            lessons.forEach(lessonData => {
                const IconComponent = (Icons[lessonData.icon as IconName] ?? Icons.BookOpen) as React.ComponentType<any>;
                const lesson: Lesson = {
                    ...lessonData,
                    icon: IconComponent
                };
                lessonsMap.set(lesson.id, lesson);
            });
            
            // Convert SectionData to Section
            const section: Section = {
                id: sData.id,
                title: sData.title,
                description: sData.description,
                lessonIds: sData.lessonIds,
                // Convert tooltipSentences if they exist
                ...(sData.tooltipSentences && {
                    tooltipSentences: sData.tooltipSentences.map(ts => ({
                        english: ts.english,
                        italian: ts.italian || ''
                    }))
                })
            };
            sections.push(section);
        }

        const processedData: ProcessedLessonData = {
            lessonsMap,
            sections
        };

        // Store in cache
        lessonCache.set(cacheKey, processedData);
        console.log(`Successfully loaded and cached data for: ${lang}`);
        return processedData;

    } catch (error) {
        console.error(`Error loading lesson data for ${lang}:`, error);
        
        // Fallback to old structure for backward compatibility
        console.log(`Falling back to old lesson structure for ${lang}`);
        try {
            const response = await fetch(`/data/lessons_${lang}.json`);
            if (response.ok) {
                const data = await response.json();
                
                const lessonsMap = new Map<string, Lesson>();
                data.lessons.forEach((lessonJson: any) => {
                    const IconComponent = (Icons[lessonJson.icon as IconName] ?? Icons.HelpCircle) as React.ComponentType<any>;
                    lessonsMap.set(lessonJson.id, { ...lessonJson, icon: IconComponent });
                });

                const processedData: ProcessedLessonData = {
                    lessonsMap,
                    sections: data.sections || []
                };

                lessonCache.set(cacheKey, processedData);
                return processedData;
            }
        } catch (fallbackError) {
            console.error(`Fallback also failed:`, fallbackError);
        }
        
        // Return empty structure on error
        return { lessonsMap: new Map(), sections: [] };
    }
};

// Get a specific lesson
export const getLesson = async (id: string, lang: 'it' | 'es' | 'fr' | 'de' | 'pt' = 'it'): Promise<Lesson | undefined> => {
    const { lessonsMap } = await loadLessonsAndSections(lang);
    const lesson = lessonsMap.get(id);

    // Handle timed challenges
    if (lesson && lesson.challengeType === 'timed' && lesson.id.startsWith('timed-challenge-')) {
        console.log(`Populating exercises for timed challenge: ${lesson.id}`);
        const { sections } = await loadLessonsAndSections(lang);
        const section = sections.find(s => s.lessonIds.includes(id));
        const sourceLessonId = section?.lessonIds[0];

        if (sourceLessonId && sourceLessonId !== id) {
            const sourceLesson = lessonsMap.get(sourceLessonId);
            if (sourceLesson && sourceLesson.exercises.length > 0) {
                console.log(`Using exercises from ${sourceLessonId} for timed challenge ${id}`);
                return {
                    ...lesson,
                    exercises: shuffleArray([...sourceLesson.exercises])
                };
            }
        }
        return { ...lesson, exercises: [] };
    }

    return lesson;
};

// Get next lesson ID
export const getNextLessonId = async (currentLessonId: string, lang: 'it' | 'es' | 'fr' | 'de' | 'pt' = 'it'): Promise<string | null> => {
    const { sections } = await loadLessonsAndSections(lang);
    let foundCurrent = false;
    for (const section of sections) {
        for (const lessonId of section.lessonIds) {
            if (foundCurrent) {
                return lessonId;
            }
            if (lessonId === currentLessonId) {
                foundCurrent = true;
            }
        }
    }
    return null;
};

// For backward compatibility with components expecting chapters
export const getChapters = async (lang: 'it' | 'es'): Promise<Chapter[]> => {
    // For now, return empty array as we're using sections
    return [];
};

// Export functions with same names as original for compatibility
export const loadIntegratedLessons = loadLessonsAndSections;
