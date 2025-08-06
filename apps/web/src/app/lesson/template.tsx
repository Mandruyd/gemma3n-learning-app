'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

// Common animation variants for page transitions
const pageVariants = {
    initial: {
        opacity: 0,
        // x: "-100%", // Slide from left
    },
    in: {
        opacity: 1,
        // x: 0, // Slide to center
    },
    out: {
        opacity: 0,
        // x: "100%", // Slide to right
    }
};

const pageTransition = {
    type: "tween", // Can be "spring", "tween", etc.
    ease: "anticipate", // Example easing
    duration: 0.4 // Adjust duration for speed
};

export default function LessonTemplate({ children }: { children: React.ReactNode }) {
    const pathname = usePathname(); // Use pathname as key for AnimatePresence

    return (
        <AnimatePresence mode="wait"> {/* 'wait' ensures the old page finishes exit animation first */} 
            <motion.div
                key={pathname} // Important: Key change triggers animation
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
} 