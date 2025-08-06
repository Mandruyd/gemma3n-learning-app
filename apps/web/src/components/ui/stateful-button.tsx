"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Sparkles, Zap, Stars } from "lucide-react";

interface StatefulButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'onAnimationStart' | 'onDrag' | 'onDragEnd' | 'onDragStart' | 'style'
> {
  children: React.ReactNode;
  isLoading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
  onLoadingComplete?: () => void;
}

export function StatefulButton({
  children,
  isLoading = false,
  loadingText = "Loading...",
  icon,
  onLoadingComplete,
  className,
  disabled,
  onClick,
  ...props
}: StatefulButtonProps) {
  const [iconIndex, setIconIndex] = React.useState(0);
  
  React.useEffect(() => {
    if (!isLoading && onLoadingComplete) {
      onLoadingComplete();
    }
  }, [isLoading, onLoadingComplete]);

  React.useEffect(() => {
    if (isLoading) {
      const interval = setInterval(() => {
        setIconIndex((prev) => (prev + 1) % 3);
      }, 1200);
      return () => clearInterval(interval);
    } else {
      setIconIndex(0);
    }
  }, [isLoading]);

  const buttonVariants = {
    default: { scale: 1 },
    hover: { scale: 1.05 },
    tap: { scale: 0.95 },
  };

  const contentVariants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  };

  const iconVariants = {
    initial: { scale: 0, rotate: -180, opacity: 0 },
    animate: { scale: 1, rotate: 0, opacity: 1 },
    exit: { scale: 0, rotate: 180, opacity: 0 },
  };

  const icons = [
    <Sparkles key="sparkles" className="h-4 w-4" />,
    <Zap key="zap" className="h-4 w-4" />,
    <Stars key="stars" className="h-4 w-4" />
  ];

  return (
    <motion.button
      className={cn(
        "relative inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium text-sm transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:opacity-50",
        "h-11 sm:h-10 px-8 py-2.5 sm:px-6 sm:py-2",
        !isLoading && "bg-accent-teal text-black hover:bg-accent-teal/90 hover:shadow-md hover:shadow-accent-teal/20",
        isLoading && "bg-accent-teal/80 text-black cursor-wait",
        className
      )}
      disabled={disabled || isLoading}
      onClick={onClick}
      variants={buttonVariants}
      initial="default"
      whileHover={!disabled && !isLoading ? "hover" : "default"}
      whileTap={!disabled && !isLoading ? "tap" : "default"}
      transition={{ duration: 0.2 }}
      {...props}
    >
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="loading"
            className="flex items-center gap-2"
            variants={contentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {/* Single animated icon that cycles */}
            <div className="w-4 h-4 relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={iconIndex}
                  className="absolute inset-0 flex items-center justify-center"
                  variants={iconVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ duration: 0.5 }}
                >
                  {icons[iconIndex]}
                </motion.div>
              </AnimatePresence>
            </div>
            <span>{loadingText}</span>
          </motion.div>
        ) : (
          <motion.div
            key="default"
            className="flex items-center gap-2"
            variants={contentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {icon && <span className="flex-shrink-0">{icon}</span>}
            <span>{children}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
