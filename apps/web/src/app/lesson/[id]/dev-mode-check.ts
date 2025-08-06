// Helper function to check if a lesson should be accessible
export function isLessonAccessible(
    lessonId: string,
    unlockedLessons: string[],
    devMode: boolean
): boolean {
    // In dev mode, all lessons are accessible
    if (devMode) {
        return true;
    }
    
    // Otherwise, check if the lesson is in the unlocked list
    return unlockedLessons.includes(lessonId);
}
