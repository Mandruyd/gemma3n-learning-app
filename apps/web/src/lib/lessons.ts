import { Lesson, Section, Exercise, Chapter, IntegratedLessonsData } from "./types";
import * as Icons from "lucide-react";
import React from 'react'; // Import React for ComponentType
import { lessonLoader } from './services/lesson-loader';
import { LanguageCode } from './languages';
import { shuffleArray, mapIconName } from '@repo/utils';

// Define a type for the icon names used in JSON (keys of lucide-react)
type IconName = keyof typeof Icons;

// Type matching the structure of the imported JSON data
interface LessonsData {
    lessons: Array<Omit<Lesson, 'icon'> & { icon: IconName }>; // Lesson type but icon is a string
    sections: Section[];
}

interface ProcessedLessonData {
    lessonsMap: Map<string, Lesson>;
    sections: Section[];
    chapters?: Chapter[]; // Optional chapters for new structure
}

// Simple in-memory cache for loaded lesson data
const lessonCache = new Map<string, ProcessedLessonData>();

// Main function to load lessons using the new structure
export const loadLessonsAndSections = async (lang: LanguageCode): Promise<ProcessedLessonData> => {
    const cacheKey = `${lang}_multilang`;
    
    // Check cache first
    if (lessonCache.has(cacheKey)) {
        console.log(`Cache hit for language: ${lang}`);
        return lessonCache.get(cacheKey)!;
    }

    console.log(`Loading lessons for language: ${lang}`);
    
    // Try the new structure first for languages that support it
    // TODO: Enable for all languages once they have the new structure
    const newStructureSupportedLanguages: LanguageCode[] = ['it'];
    if (newStructureSupportedLanguages.includes(lang)) {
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
                    // Map icon names to actual lucide-react components using shared utility
                    const IconComponent = mapIconName(
                        lessonData.icon as string,
                        Icons,
                        Icons.BookOpen
                    );
                    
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
            console.log(`Successfully loaded new structure data for: ${lang}`);
            return processedData;

        } catch (error) {
            console.error(`Error loading new structure for ${lang}, falling back:`, error);
        }
    }
    
    // Try integrated lessons
    const integratedResult = await loadIntegratedLessons(lang);
    if (integratedResult.chapters && integratedResult.chapters.length > 0) {
        return integratedResult;
    }
    
    // Fallback to old structure
    console.log(`Loading regular lessons for language: ${lang}`);
    try {
        const filePath = `/data/lessons_${lang}.json`;
        const response = await fetch(filePath);
        if (!response.ok) {
            throw new Error(`Failed to fetch ${filePath}: ${response.statusText}`);
        }
        const data = await response.json() as LessonsData;

        // Process data: Map lessons and resolve icons
        const lessonsMap = new Map<string, Lesson>();
        data.lessons.forEach(lessonJson => {
            // Map icon names to actual lucide-react components using shared utility
            const IconComponent = mapIconName(
                lessonJson.icon as string,
                Icons,
                Icons.HelpCircle
            );
            
            lessonsMap.set(lessonJson.id, { ...lessonJson, icon: IconComponent });
        });

        const processedData: ProcessedLessonData = {
            lessonsMap,
            sections: data.sections
        };

        // Store in cache
        lessonCache.set(lang, processedData);
        console.log(`Successfully loaded and cached data for: ${lang}`);
        return processedData;

    } catch (error) {
        console.error(`Error loading or processing lesson data for ${lang}:`, error);
        // Return empty structure on error to prevent crashing downstream
        return { lessonsMap: new Map(), sections: [] };
    }
};

// New function to load integrated lessons
export const loadIntegratedLessons = async (lang: LanguageCode): Promise<ProcessedLessonData> => {
    const cacheKey = `${lang}_integrated`;
    
    // Check cache first
    if (lessonCache.has(cacheKey)) {
        console.log(`Cache hit for integrated lessons: ${lang}`);
        return lessonCache.get(cacheKey)!;
    }

    console.log(`Loading integrated lessons for language: ${lang}`);
    try {
        // Load integrated lessons
        const filePath = `/data/lessons_${lang}_integrated.json`;
        const response = await fetch(filePath);
        if (!response.ok) {
            console.log(`No integrated lessons found for ${lang}`);
            return { lessonsMap: new Map(), sections: [] };
        }
        
        const data = await response.json() as IntegratedLessonsData;
        const lessonsMap = new Map<string, Lesson>();
        const sections: Section[] = [];
        const chapters: Chapter[] = [];

        // Process chapters
        data.chapters.forEach((chapterJson, chapterIndex) => {
            const ChapterIcon = (Icons[chapterJson.icon as IconName] ?? Icons.BookOpen) as React.ComponentType<any>;
            
            // Process lessons within the chapter
            const chapterLessons: Lesson[] = chapterJson.lessons.map(lessonJson => {
                // Map icon names to actual lucide-react components using shared utility
                const LessonIcon = mapIconName(
                    lessonJson.icon as string,
                    Icons,
                    Icons.Circle
                );
                
                const lesson: Lesson = { ...lessonJson, icon: LessonIcon };
                lessonsMap.set(lesson.id, lesson);
                return lesson;
            });

            // Create AI lessons from aiExercises
            chapterJson.aiExercises.forEach((aiExercise, index) => {
                const aiLesson: Lesson = {
                    id: `${chapterJson.id}-ai-${index + 1}`,
                    title: aiExercise.title || `AI Conversation ${index + 1}`,
                    icon: Icons.Bot as React.ComponentType<any>,
                    exercises: [aiExercise],
                    xpReward: 25,
                    gemRewardOnCompletion: 3
                };
                lessonsMap.set(aiLesson.id, aiLesson);
                chapterLessons.push(aiLesson);
            });

            // Create chapter object
            const chapter: Chapter = {
                id: chapterJson.id,
                title: chapterJson.title,
                description: chapterJson.description,
                icon: ChapterIcon,
                lessons: chapterLessons,
                aiExercises: chapterJson.aiExercises
            };
            chapters.push(chapter);

            // Convert chapter to section for backward compatibility
            const section: Section = {
                id: chapterJson.id,
                title: chapterJson.title,
                description: chapterJson.description,
                lessonIds: chapterLessons.map(l => l.id)
            };
            sections.push(section);
        });

        const processedData: ProcessedLessonData = {
            lessonsMap,
            sections,
            chapters
        };

        // Store in cache
        lessonCache.set(cacheKey, processedData);
        console.log(`Successfully loaded and cached integrated data for: ${lang}`);
        return processedData;

    } catch (error) {
        console.error(`Error loading integrated lesson data for ${lang}:`, error);
        return { lessonsMap: new Map(), sections: [] };
    }
};

// --- Updated getLesson Function --- 
export const getLesson = async (id: string, lang: LanguageCode): Promise<Lesson | undefined> => {
    const { lessonsMap } = await loadLessonsAndSections(lang);
    const lesson = lessonsMap.get(id);

    // Dynamically populate exercises for timed challenge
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
             } else {
                 console.warn(`Source lesson ${sourceLessonId} for timed challenge ${id} not found or has no exercises.`);
                 return { ...lesson, exercises: [] };
             }
         } else {
             console.warn(`Could not determine source lesson for timed challenge ${id}. Returning empty exercises.`);
              return { ...lesson, exercises: [] };
         }
    }

    return lesson;
};

// --- Get chapters (for new UI) ---
export const getChapters = async (lang: LanguageCode): Promise<Chapter[]> => {
    const data = await loadLessonsAndSections(lang);
    return data.chapters || [];
};

// --- Updated getNextLessonId Function --- 
export const getNextLessonId = async (currentLessonId: string, lang: LanguageCode): Promise<string | null> => {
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
