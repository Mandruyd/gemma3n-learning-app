'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useMotionValue } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Award, TrendingUp, Info, CheckCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from 'usehooks-ts';
import { TranslationPair } from "@/lib/types";
import { useState } from 'react';

// Helper function to get the correct translation key
const getTranslationKey = (lang: string): keyof TranslationPair => {
    switch (lang) {
        case 'it': return 'italian';
        case 'es': return 'spanish';
        default: return 'italian';
    }
};

interface MotionSectionHeaderProps {
    sectionIndex: number;
    title: string;
    completedCount: number;
    totalCount: number;
    progress: number;
    tooltipSentences?: TranslationPair[];
    description?: string;
    selectedLanguage?: 'it' | 'es';
}

export function MotionSectionHeader({ 
    sectionIndex, 
    title, 
    completedCount, 
    totalCount, 
    progress,
    tooltipSentences,
    description,
    selectedLanguage = 'it'
}: MotionSectionHeaderProps) {
    const [isOpen, setIsOpen] = useState(false);
    const isDesktop = useMediaQuery("(min-width: 768px)");
    
    // Framer Motion scroll detection
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ["start 72px", "end 72px"]
    });

    // Transform values based on scroll progress
    const scale = useTransform(scrollYProgress, [0, 1], [1, 0.95]);
    const blur = useTransform(scrollYProgress, [0, 1], ["blur(12px)", "blur(16px)"]);
    const shadow = useTransform(scrollYProgress, [0, 1], ["0 4px 12px hsl(var(--foreground) / 0.05)", "0 4px 20px hsl(var(--foreground) / 0.15)"]);
    const progressWidth = useTransform(scrollYProgress, [0, 0.5, 1], ["0%", "50%", "100%"]);

    // Function to render tooltip/drawer content
    const renderInfoContent = () => {
        const sentences = tooltipSentences || [];
        const targetLanguage = getTranslationKey(selectedLanguage);
        const sourceLanguage = 'english';

        return (
            <div className="space-y-4">
                {description && (
                    <div className="pb-3 border-b border-border/50">
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            {description}
                        </p>
                    </div>
                )}
                {sentences.length > 0 && (
                    <div>
                        <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                            <span className="w-1 h-4 bg-primary rounded-full"></span>
                            Phrases from this section
                        </h4>
                        <div className="grid gap-2.5">
                            {sentences.map((pair: TranslationPair, pairIndex: number) => (
                                <motion.div 
                                    key={pairIndex}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: pairIndex * 0.05 }}
                                    className="group relative"
                                >
                                    <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                            <span className="text-xs font-semibold text-primary">
                                                {pairIndex + 1}
                                            </span>
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <p className="font-medium text-foreground leading-tight">
                                                {pair[targetLanguage]}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {pair[sourceLanguage]}
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const renderInfoTrigger = () => (
        <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary transition-colors"
        >
            <Info className="h-4 w-4" />
            <span className="sr-only">Section Tips</span>
        </Button>
    );

    return (
        <motion.div 
            ref={ref}
            className="sticky top-[4.5rem] z-[45]"
            style={{
                scale,
                backdropFilter: blur,
                boxShadow: shadow,
            }}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
        >
            <Card className="border-border/50 bg-card/95 backdrop-blur-sm mb-8 overflow-hidden relative">
                {/* Scroll progress indicator */}
                <motion.div
                    className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-primary/50 to-primary rounded-full"
                    style={{ width: progressWidth }}
                />
                
                {/* Background gradient */}
                <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-primary/5" />
                
                <div className="relative p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            {/* Section number */}
                            <motion.div
                                className={cn(
                                    "h-12 w-12 rounded-xl flex items-center justify-center",
                                    "bg-gradient-to-br text-lg font-bold relative",
                                    progress === 100 ? "from-green-500/20 to-green-600/20 text-green-500" : "from-primary/20 to-primary/10 text-primary"
                                )}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                {progress === 100 && (
                                    <motion.div 
                                        className="absolute -top-1 -right-1"
                                        initial={{ scale: 0, rotate: -180 }}
                                        animate={{ scale: 1, rotate: 0 }}
                                        transition={{ delay: 0.5, type: "spring" }}
                                    >
                                        <Award className="w-4 h-4 text-yellow-500" />
                                    </motion.div>
                                )}
                                {sectionIndex + 1}
                            </motion.div>
                            
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <motion.h3 
                                        className="text-xl sm:text-2xl font-semibold"
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.3 }}
                                    >
                                        {title}
                                    </motion.h3>
                                    {tooltipSentences && tooltipSentences.length > 0 && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: 0.4 }}
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.9 }}
                                        >
                                            {isDesktop ? (
                                                <TooltipProvider>
                                                    <Tooltip open={isOpen} onOpenChange={setIsOpen}>
                                                        <TooltipTrigger asChild>
                                                            {renderInfoTrigger()}
                                                        </TooltipTrigger>
                                                        <TooltipContent className="max-w-sm p-5 bg-popover/95 backdrop-blur-sm text-popover-foreground shadow-xl rounded-xl border border-border/50" side="top">
                                                            {renderInfoContent()}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            ) : (
                                                <Drawer open={isOpen} onOpenChange={setIsOpen}>
                                                    <DrawerTrigger asChild>
                                                        {renderInfoTrigger()}
                                                    </DrawerTrigger>
                                                    <DrawerContent className="max-h-[85vh]">
                                                        <DrawerHeader className="text-left pb-2">
                                                            <DrawerTitle className="text-xl font-semibold">{title}</DrawerTitle>
                                                            <DrawerDescription className="text-sm text-muted-foreground mt-1">
                                                                Key phrases you'll learn in this section
                                                            </DrawerDescription>
                                                        </DrawerHeader>
                                                        <div className="px-6 pb-6 overflow-y-auto flex-1">
                                                            {renderInfoContent()}
                                                        </div>
                                                        <DrawerFooter className="pt-2 pb-4 border-t">
                                                            <DrawerClose asChild>
                                                                <Button variant="outline" size="lg" className="w-full">
                                                                    Close
                                                                </Button>
                                                            </DrawerClose>
                                                        </DrawerFooter>
                                                    </DrawerContent>
                                                </Drawer>
                                            )}
                                        </motion.div>
                                    )}
                                </div>
                                <motion.p 
                                    className="text-sm text-muted-foreground"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 0.4 }}
                                >
                                    <motion.span
                                        key={completedCount}
                                        initial={{ scale: 1.5, color: "rgb(34 197 94)" }}
                                        animate={{ scale: 1, color: "inherit" }}
                                        transition={{ type: "spring", stiffness: 300 }}
                                    >
                                        {completedCount}
                                    </motion.span>
                                    {" of "}{totalCount} lessons completed
                                </motion.p>
                            </div>
                        </div>
                        
                        {progress > 0 && (
                            <motion.div 
                                className="text-right"
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.5 }}
                            >
                                <div className="flex items-center gap-2">
                                    {progress === 100 ? (
                                        <motion.div
                                            initial={{ rotate: 0, scale: 0 }}
                                            animate={{ rotate: 360, scale: 1 }}
                                            transition={{ 
                                                duration: 0.5, 
                                                type: "spring",
                                                delay: 0.7 
                                            }}
                                        >
                                            <CheckCircle className="w-5 h-5 text-green-500" />
                                        </motion.div>
                                    ) : (
                                        <TrendingUp className="w-5 h-5 text-primary" />
                                    )}
                                    <div>
                                        <motion.div 
                                            className={cn(
                                                "text-2xl font-bold",
                                                progress === 100 ? "text-green-500" : "text-primary"
                                            )}
                                            animate={{ scale: [1, 1.1, 1] }}
                                            transition={{ duration: 0.3 }}
                                        >
                                            {progress}%
                                        </motion.div>
                                        <div className="text-xs text-muted-foreground">
                                            {progress === 100 ? "Complete! 🎉" : "Complete"}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </div>
                    
                    {/* Animated Progress Bar */}
                    <div className="space-y-2">
                        <motion.div
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
                            style={{ originX: 0 }}
                            className="relative"
                        >
                            <Progress 
                                value={progress} 
                                className={cn(
                                    "h-2 transition-all duration-500",
                                    progress === 100 && "[&>div]:bg-green-500"
                                )}
                            />
                            
                            {/* Completion sparkle effect */}
                            {progress === 100 && (
                                <motion.div
                                    className="absolute -top-1 right-0"
                                    initial={{ opacity: 0, scale: 0 }}
                                    animate={{ opacity: [0, 1, 0], scale: [0.5, 1.5, 0] }}
                                    transition={{ 
                                        duration: 1.5,
                                        delay: 0.8,
                                        times: [0, 0.5, 1],
                                        repeat: Infinity,
                                        repeatDelay: 3
                                    }}
                                >
                                    <div className="w-4 h-4 bg-yellow-400 rounded-full blur-sm" />
                                </motion.div>
                            )}
                        </motion.div>
                        
                        {/* Section complete text */}
                        {progress === 100 && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.9, duration: 0.3 }}
                                className="text-center"
                            >
                                <motion.span 
                                    className="text-sm font-medium text-green-500"
                                    animate={{ 
                                        scale: [1, 1.05, 1],
                                        color: ["rgb(34 197 94)", "rgb(22 163 74)", "rgb(34 197 94)"]
                                    }}
                                    transition={{ 
                                        duration: 2,
                                        repeat: Infinity,
                                        repeatType: "reverse"
                                    }}
                                >
                                    Section mastered! Well done! 
                                </motion.span>
                            </motion.div>
                        )}
                    </div>
                </div>
                
                {/* Decorative gradient line */}
                <motion.div 
                    className="h-1 bg-gradient-to-r from-primary/0 via-primary/20 to-primary/0"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 1, delay: 1 }}
                />
            </Card>
        </motion.div>
    );
}
