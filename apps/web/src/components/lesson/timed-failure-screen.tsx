'use client';

import React, { useEffect } from 'react';
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Clock, PlusCircle, Gem } from "lucide-react";

interface TimedFailureScreenProps {
  currentGems: number;
  onAddTime: () => void;
  timeExtensionSeconds: number;
  timeExtensionCost: number;
}

export const TimedFailureScreen = React.memo(({ 
  currentGems, 
  onAddTime,
  timeExtensionSeconds,
  timeExtensionCost
}: TimedFailureScreenProps) => {
  const canAfford = currentGems >= timeExtensionCost;
  const router = useRouter();

  useEffect(() => {
    // Handle Enter key - if can afford, add time; otherwise go home
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (canAfford) {
          onAddTime();
        } else {
          router.push('/');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canAfford, onAddTime, router]);

  return (
    <div className="flex flex-col justify-center items-center min-h-screen text-destructive p-4">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Clock className="h-16 w-16 mb-4" />
      </motion.div>
      
      <motion.p
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        transition={{ delay: 0.2 }}
        className="text-2xl sm:text-3xl font-bold mb-6 text-center"
      >
        Time's Up!
      </motion.p>

      <motion.div 
        initial={{ opacity: 0, scale: 0.8 }} 
        animate={{ opacity: 1, scale: 1 }} 
        transition={{ delay: 0.4 }}
        className="flex flex-col items-center gap-4"
      >
        <Button 
          onClick={onAddTime} 
          disabled={!canAfford} 
          size="lg" 
          className="mb-4 bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          <PlusCircle className="h-5 w-5 mr-2" />
          Add {timeExtensionSeconds}s (Cost: {timeExtensionCost} <Gem className="inline-block h-4 w-4 ml-1" />)
        </Button>
        
        {!canAfford && (
          <p className="text-sm text-center text-muted-foreground mb-4">
            Not enough gems (Need {timeExtensionCost})
          </p>
        )}
      </motion.div>

      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        transition={{ delay: 0.6 }}
      >
        <Link href="/">
          <Button variant="outline">Go Back Home</Button>
        </Link>
      </motion.div>
    </div>
  );
});

TimedFailureScreen.displayName = 'TimedFailureScreen';
