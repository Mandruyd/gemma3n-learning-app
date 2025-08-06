'use client';

import { useState, useEffect } from 'react';
import { Section, Lesson, TranslationPair, Exercise } from "@/lib/types"; // Added Exercise import
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Info, X as LucideX } from "lucide-react"; // Add X icon for drawer close
import { motion } from "framer-motion";
import { useMediaQuery } from 'usehooks-ts'; // Import the hook
import LessonCard from "@/components/lesson-card";
import { getLesson } from "@/lib/lessons"; // Now async
import { useUserProgressStore } from '@/store/user-progress';

// Helper function to get the correct translation key
const getTranslationKey = (lang: string): keyof TranslationPair => {
    switch (lang) {
        case 'it': return 'italian';
        case 'es': return 'spanish';
        default: return 'italian';
    }
};

interface SectionDisplayProps {
    section: Section;
    sectionIndex: number;
    unlockedLessons: string[];
    completedLessons: string[];
    allSections: Section[]; // Needed to calculate overall level
    selectedLanguage: 'it' | 'es'; // Added selected language prop
}

// Define item variant directly in the component that uses it
const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
};

// --- New Component to Fetch Lesson Data --- H
// This wrapper fetches the lesson data asynchronously
function LessonCardLoader({ lessonId, lang, unlockedLessons, completedLessons, overallLevel }: {
    lessonId: string;
    lang: 'it' | 'es';
    unlockedLessons: string[];
    completedLessons: string[];
    overallLevel: number;
}) {
    const [lesson, setLesson] = useState<Lesson | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const devMode = useUserProgressStore((state) => state.devMode);

    useEffect(() => {
        const fetchLesson = async () => {
            setIsLoading(true);
            try {
                const loadedLesson = await getLesson(lessonId, lang);
                setLesson(loadedLesson || null); // Set to null if undefined
            } catch (error) {
                console.error(`Failed to load lesson ${lessonId} for lang ${lang}:`, error);
                setLesson(null);
            } finally {
                setIsLoading(false);
            }
        };
        fetchLesson();
    }, [lessonId, lang]);

    if (isLoading) {
        // Optional: Render a placeholder/skeleton loader
        return (
            <div className="w-full p-4 border rounded-lg bg-muted/50 animate-pulse min-h-[150px]">
                <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
            </div>
        );
    }

    if (!lesson) {
        // Handle error case where lesson couldn't be loaded
        return <div key={lessonId} className="text-destructive text-sm">Lesson {lessonId} data not found.</div>;
    }

    // In dev mode, all lessons are unlocked
    const isLocked = devMode ? false : !unlockedLessons.includes(lesson.id);
    const isCompleted = completedLessons.includes(lesson.id);
    const progress = isCompleted ? 100 : 0;

    return (
        <motion.div variants={item} key={lesson.id} className="w-full">
            <LessonCard
                id={lesson.id}
                icon={lesson.icon} // Pass the icon component directly
                title={lesson.title}
                description={`${lesson.exercises?.length || 0} exercises`} // Handle potentially undefined exercises array
                progress={progress}
                xpReward={lesson.xpReward}
                level={overallLevel}
                isCompleted={isCompleted}
                isLocked={isLocked}
                language={lang} // Pass language to LessonCard
            />
        </motion.div>
    );
}

export default function SectionDisplay({ section, sectionIndex, unlockedLessons, completedLessons, allSections, selectedLanguage }: SectionDisplayProps) {
    // State for tooltip/drawer open state (can be reused)
    const [isOpen, setIsOpen] = useState(false);
    const isDesktop = useMediaQuery("(min-width: 768px)"); // md breakpoint

    // Function to render Tooltip/Drawer Content - Language specific?
    const renderInfoContent = () => {
         const sentences = section.tooltipSentences || [];
         const targetLanguage = getTranslationKey(selectedLanguage);
         const sourceLanguage = 'english';

         return (
            <>
                {section.description && (
                    <p className="mb-3 text-muted-foreground italic">
                        {section.description}
                    </p>
                )}
                <p className="font-semibold mb-2 text-foreground border-t pt-2">Example Phrases:</p>
                <ul className="list-none space-y-1.5">
                    {sentences.map((pair: TranslationPair, pairIndex: number) => (
                        <li key={pairIndex}>
                            {/* Ensure correct property access based on language */}
                            <span className="block font-medium text-primary">{pair[targetLanguage]}</span>
                            <span className="block text-xs text-muted-foreground">{pair[sourceLanguage]}</span>
                        </li>
                    ))}
                </ul>
            </>
         );
     };

    const renderInfoTrigger = () => (
        <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground"
            // On desktop, the Tooltip wrapper handles the click.
            // On mobile, the DrawerTrigger handles the click.
            // If Tooltip is click-to-open, this onClick might not be needed here
            // onClick={() => !isDesktop && setIsOpen(!isOpen)} // Only trigger manually on mobile if DrawerTrigger doesn't handle it
        >
            <Info className="h-4 w-4" />
            <span className="sr-only">Section Tips</span>
        </Button>
    );

    return (
        <section key={section.id} className="mb-10">
            <div className="flex items-center gap-3 mb-4 border-b pb-2">
                <h3 className="text-lg font-semibold flex-grow">{section.title}</h3>
                {section.tooltipSentences && section.tooltipSentences.length > 0 && (
                     isDesktop ? (
                        <Tooltip open={isOpen} onOpenChange={setIsOpen}>
                            <TooltipTrigger asChild>
                                {renderInfoTrigger()}
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs p-4 text-sm bg-popover text-popover-foreground shadow-lg rounded-md border" side="top">
                                {renderInfoContent()}
                            </TooltipContent>
                        </Tooltip>
                    ) : (
                        <Drawer open={isOpen} onOpenChange={setIsOpen}>
                            <DrawerTrigger asChild>
                                {renderInfoTrigger()}
                            </DrawerTrigger>
                            <DrawerContent className="p-4 max-h-[80vh]">
                                <DrawerHeader className="text-left pt-2 pb-0">
                                    <DrawerTitle>{section.title} Tips</DrawerTitle>
                                </DrawerHeader>
                                <div className="px-4 pt-2 pb-0 overflow-y-auto flex-1">
                                    {renderInfoContent()}
                                </div>
                                <DrawerFooter className="pt-4">
                                    <DrawerClose asChild>
                                        <Button variant="outline">Close</Button>
                                    </DrawerClose>
                                </DrawerFooter>
                            </DrawerContent>
                        </Drawer>
                    )
                )}
            </div>

            {/* Lesson cards grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {section.lessonIds.map((lessonId, lessonIndex) => {
                    // Calculate overall level based on *all* sections passed down
                    const overallLevel = allSections.slice(0, sectionIndex).reduce((sum, s) => sum + s.lessonIds.length, 0) + lessonIndex + 1;
                    return (
                        <LessonCardLoader
                            key={lessonId}
                            lessonId={lessonId}
                            lang={selectedLanguage}
                            unlockedLessons={unlockedLessons}
                            completedLessons={completedLessons}
                            overallLevel={overallLevel}
                        />
                    );
                })}
            </div>
        </section>
    );
}
