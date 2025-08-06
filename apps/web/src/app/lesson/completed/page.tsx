'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUserProgressStore } from '@/store/user-progress';
import { Button } from '@/components/ui/button-el';
import { Trophy, Gem, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from '@/components/confetti';
import { extractVocabularyFromExercises } from '@/lib/vocabulary-extraction';
import { useVocabularyBatch } from '@/hooks/use-vocabulary';

function LessonCompletedContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const lastResult = useUserProgressStore((state) => state.lastLessonResult);
    const clearLastLessonResult = useUserProgressStore((state) => state.clearLastLessonResult);
    const [showContent, setShowContent] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);
    const [vocabularySaved, setVocabularySaved] = useState(false);
    const { batchAddWords } = useVocabularyBatch();

    useEffect(() => {
        if (!lastResult) {
            router.replace('/');
            return;
        }
        
        // Debug logging
        console.log('Lesson completed page loaded with lastResult:', lastResult);
        console.log('Has exercises?', lastResult.exercises ? 'Yes' : 'No');
        console.log('Number of exercises:', lastResult.exercises?.length || 0);
        console.log('Lesson ID:', lastResult.lessonId);
        
        // Extract and save vocabulary automatically
        const saveVocabularyAutomatically = async () => {
            const lang = searchParams.get('lang') || 'it';
            const lessonId = lastResult.lessonId;
            
            console.log('Checking vocabulary save conditions:', {
                hasExercises: !!lastResult.exercises,
                exerciseCount: lastResult.exercises?.length || 0,
                hasLessonId: !!lessonId,
                vocabularySaved: vocabularySaved
            });
            
            if (lastResult.exercises && lastResult.exercises.length > 0 && lessonId && !vocabularySaved) {
                console.log('Extracting vocabulary from exercises...');
                const extractedVocabulary = extractVocabularyFromExercises(lastResult.exercises, lang);
                console.log('Extracted vocabulary:', extractedVocabulary);
                
                if (extractedVocabulary.length > 0) {
                    try {
                        console.log('Saving vocabulary to database...');
                        // Automatically save all vocabulary
                        await batchAddWords(
                            extractedVocabulary.map(word => ({
                                word: word.word,
                                translation: word.translation,
                                languageCode: lang,
                                lessonId: lessonId,
                                partOfSpeech: word.partOfSpeech,
                                gender: word.gender
                            }))
                        );
                        setVocabularySaved(true);
                        console.log(`✅ Automatically saved ${extractedVocabulary.length} vocabulary words`);
                    } catch (error) {
                        console.error('❌ Error automatically saving vocabulary:', error);
                    }
                } else {
                    console.log('No vocabulary extracted from exercises');
                }
            } else {
                console.log('Vocabulary save conditions not met');
            }
        };
        
        saveVocabularyAutomatically();
        
        const timer = setTimeout(() => {
            setShowContent(true);
            setShowConfetti(true);
        }, 300);
        
        const confettiTimer = setTimeout(() => {
            setShowConfetti(false);
        }, 3000);
        
        return () => {
            clearTimeout(timer);
            clearTimeout(confettiTimer);
        };
    }, [lastResult, router, searchParams, batchAddWords, vocabularySaved]);

    if (!lastResult || !showContent) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                >
                    <Trophy className="h-8 w-8 text-yellow-500/30" />
                </motion.div>
            </div>
        );
    }

    const handleContinue = () => {
        clearLastLessonResult();
        router.push('/');
    };

    const { baseXpEarned, bonusXpEarned, gemsEarned } = lastResult;
    const totalXpEarned = baseXpEarned + bonusXpEarned;

    return (
        <>
            <AnimatePresence>
                {showConfetti && <Confetti />}
            </AnimatePresence>
            
            {/* Full screen container with dark background */}
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: 'spring', damping: 25 }}
                    className="w-full max-w-md"
                >
                    {/* Main card */}
                    <div className="bg-card border border-border rounded-3xl p-8 text-center relative overflow-hidden">
                        {/* Trophy */}
                        <motion.div
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                            className="mb-6"
                        >
                            <Trophy className="h-24 w-24 text-yellow-500 mx-auto" />
                        </motion.div>
                        
                        {/* Title */}
                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="text-4xl font-bold text-white mb-3"
                        >
                            Excellent Work!
                        </motion.h1>
                        
                        {/* Subtitle */}
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.4 }}
                            className="text-muted-foreground text-lg mb-8"
                        >
                            You've completed the lesson
                        </motion.p>
                        
                        {/* XP Badge */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.5, type: 'spring' }}
                            className="mb-6"
                        >
                            <div className="inline-flex items-center gap-3 px-6 py-3 bg-secondary/50 border border-border rounded-full">
                                <Star className="h-6 w-6 text-muted-foreground" />
                                <span className="text-3xl font-bold text-white">{totalXpEarned}</span>
                                <span className="text-muted-foreground text-lg uppercase">XP</span>
                            </div>
                        </motion.div>
                        
                        {/* Gems */}
                        {gemsEarned > 0 && (
                            <motion.p
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.6 }}
                                className="flex items-center justify-center gap-2 text-accent-teal mb-8 text-lg"
                            >
                                <Gem className="h-5 w-5" />
                                <span className="font-semibold">{gemsEarned} Gems earned</span>
                            </motion.p>
                        )}
                        
                        {/* Stars */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.7 }}
                            className="flex justify-center gap-3 mb-10"
                        >
                            {[1, 2, 3].map((star) => (
                                <motion.div
                                    key={star}
                                    initial={{ scale: 0, rotate: -360 }}
                                    animate={{ scale: 1, rotate: 0 }}
                                    transition={{ 
                                        delay: 0.7 + star * 0.1, 
                                        type: 'spring',
                                        stiffness: 260,
                                        damping: 20
                                    }}
                                >
                                    <Star className="h-10 w-10 fill-yellow-500 text-yellow-500" />
                                </motion.div>
                            ))}
                        </motion.div>
                        
                        {/* Continue Button */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 1 }}
                        >
                            <Button
                                size="lg"
                                className="w-full bg-white hover:bg-gray-100 text-black font-bold text-lg py-6 rounded-full"
                                onClick={handleContinue}
                            >
                                CONTINUE
                            </Button>
                        </motion.div>
                    </div>
                    
                    {/* Footer text */}
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.2 }}
                        className="text-center text-muted-foreground mt-6"
                    >
                        Keep up the great work! 🎉
                    </motion.p>
                </motion.div>
            </div>
        </>
    );
}

export default function LessonCompletedPage() {
    return (
        <Suspense fallback={
            <div className="flex items-center justify-center min-h-screen bg-background">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                >
                    <Trophy className="h-8 w-8 text-yellow-500/30" />
                </motion.div>
            </div>
        }>
            <LessonCompletedContent />
        </Suspense>
    );
}
