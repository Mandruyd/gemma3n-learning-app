"use client"

import { useState } from "react"
import * as LucideIcons from "lucide-react"
import { Check, ChevronRight, Lock, Trophy } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { motion } from "framer-motion"
import { CheckCircle, Zap, Award, Star } from "lucide-react"
import * as Icons from 'lucide-react'

interface LessonCardProps {
  id: string
  title: string
  description: string
  progress: number
  level: number
  isCompleted: boolean
  isLocked?: boolean
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  xpReward?: number
  language: 'it' | 'es'
}

const DynamicIcon = ({ name, ...props }: { name: string } & LucideIcons.LucideProps) => {
  const IconComponent = (LucideIcons as any)[name];

  if (!IconComponent) {
    return <LucideIcons.HelpCircle {...props} />;
  }

  return <IconComponent {...props} />;
};

export default function LessonCard({
  id,
  title,
  description,
  progress,
  level,
  isCompleted,
  isLocked = false,
  icon,
  xpReward,
  language,
}: LessonCardProps) {
  const [isHovered, setIsHovered] = useState(false)

  const IconComponent = icon

  const cardVariants = {
    locked: "opacity-60 cursor-not-allowed",
    incomplete: "hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5 dark:hover:shadow-primary/10 hover:-translate-y-1",
    completed: "border-green-500/20 bg-gradient-to-br from-green-500/5 to-green-600/5",
  };

  const status = isLocked ? 'locked' : (isCompleted ? 'completed' : 'incomplete');

  const content = (
    <motion.div
      whileHover={!isLocked ? { scale: 1.02 } : {}}
      whileTap={!isLocked ? { scale: 0.98 } : {}}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
    >
      <Card className={cn(
        "relative h-full border-border/40 bg-card/30 backdrop-blur-sm transition-all duration-300 overflow-hidden",
        cardVariants[status]
      )}>
        {/* Gradient overlay */}
        <div className={cn(
          "absolute inset-0 opacity-0 transition-opacity duration-300",
          isHovered && !isLocked && "opacity-100"
        )}>
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent" />
        </div>
        
        {/* Completion glow */}
        {isCompleted && (
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-green-500/20 rounded-full blur-3xl" />
        )}
        
        <CardContent className="relative p-4 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2.5">
                <motion.div 
                  className={cn(
                    "h-10 w-10 rounded-xl flex items-center justify-center transition-colors duration-300",
                    "bg-gradient-to-br",
                    isCompleted 
                      ? "from-green-500/20 to-green-600/20" 
                      : isHovered 
                        ? "from-primary/20 to-primary/10"
                        : "from-muted to-muted/80"
                  )}
                  animate={isHovered && !isLocked ? { rotate: [0, -10, 10, -10, 0] } : {}}
                  transition={{ duration: 0.5 }}
                >
                  {isCompleted ? (
                    <Check className="h-5 w-5 text-green-500" />
                  ) : (
                    <IconComponent className={cn(
                      "h-5 w-5 transition-colors duration-300",
                      isHovered ? "text-primary" : "text-muted-foreground"
                    )} />
                  )}
                </motion.div>
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "text-[10px] sm:text-xs transition-colors duration-300",
                      isHovered && !isLocked && "border-primary/50 text-primary"
                    )}
                  >
                    Level {level}
                  </Badge>
                  {isCompleted && (
                    <motion.div
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 200, damping: 10 }}
                    >
                      <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500" />
                    </motion.div>
                  )}
                </div>
              </div>
              <h3 className="font-semibold text-base sm:text-lg leading-tight">
                {title}
              </h3>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {description}
              </p>
            </div>
            
            {!isLocked && (
              <motion.div
                animate={isHovered ? { x: 3 } : { x: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="rounded-lg h-9 w-9 hover:bg-primary/10"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </motion.div>
            )}
          </div>
          
          {!isLocked && (
            <div className="mt-4 space-y-2">
              <div className="relative">
                <Progress 
                  value={progress} 
                  className={cn(
                    "h-2 transition-all duration-300",
                    isHovered && "h-2.5"
                  )} 
                />
                {progress > 0 && progress < 100 && (
                  <motion.div 
                    className="absolute top-0 h-full w-1 bg-primary rounded-full"
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    style={{ left: `${progress}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className={cn(
                  "transition-colors duration-300",
                  isCompleted 
                    ? "text-green-600 dark:text-green-400 font-medium" 
                    : "text-muted-foreground"
                )}>
                  {isCompleted ? "✓ Completed" : `${progress}% complete`}
                </span>
                {xpReward && (
                  <motion.span 
                    className="flex items-center gap-1.5 font-medium"
                    animate={isHovered ? { scale: 1.05 } : { scale: 1 }}
                  >
                    <Trophy className={cn(
                      "h-3.5 w-3.5 transition-colors duration-300",
                      isHovered ? "text-yellow-500" : "text-muted-foreground"
                    )} />
                    <span className={cn(
                      "transition-colors duration-300",
                      isHovered ? "text-yellow-600 dark:text-yellow-400" : "text-muted-foreground"
                    )}>
                      {xpReward} XP
                    </span>
                  </motion.span>
                )}
              </div>
            </div>
          )}
          
          {isLocked && (
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/60 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-2">
                <Lock className="h-6 w-6 text-muted-foreground" />
                <span className="text-xs text-muted-foreground font-medium">Locked</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )

  if (isLocked) {
    return <div className="cursor-not-allowed">{content}</div>;
  }

  return (
    <Link 
      href={isCompleted ? `/lesson/${id}?review=true&lang=${language}` : `/lesson/${id}?lang=${language}`} 
      className="block outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl"
    >
      {content}
    </Link>
  )
}
