'use client';

import { useUserProgressStore, Quest } from "@/store/user-progress";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card-el";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button-el";
import { Gift, CheckCircle2, Gem, Target, Sparkles } from "lucide-react";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { DailyQuestsSkeleton } from "./daily-quests-skeleton";
import { AnimatedNumber } from "@/components/ui/animated-number";

export default function DailyQuests() {
    const quests = useUserProgressStore((state) => state.dailyQuests);
    const isLoading = useUserProgressStore((state) => state.isLoading);
    const claimQuestReward = useUserProgressStore((state) => state.claimQuestReward);
    const checkAndResetQuests = useUserProgressStore((state) => state.checkAndResetQuests);

    // Check and potentially reset quests when the component mounts
    useEffect(() => {
        checkAndResetQuests();
    }, [checkAndResetQuests]);

    const handleClaim = (questId: string) => {
        claimQuestReward(questId);
    };

    // Show skeleton while loading
    if (isLoading) {
        return <DailyQuestsSkeleton />;
    }

    // Only show "no quests" message if we're done loading and truly have no quests
    if (!isLoading && quests.length === 0) {
        return (
            <Card hover>
                <CardHeader>
                    <CardTitle className="text-xl">Daily Quests</CardTitle>
                    <CardDescription>Complete tasks to earn rewards</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">No quests available right now. Check back later!</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
        >
            <Card hover>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-accent-teal/10 flex items-center justify-center">
                            <Target className="h-4 w-4 text-accent-teal" />
                        </div>
                        <div>
                            <CardTitle className="text-xl">Daily Quests</CardTitle>
                            <CardDescription>Complete tasks to earn rewards</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    
                    <div className="space-y-3">
                        {quests.map((quest, index) => {
                            const progressPercentage = Math.min((quest.currentProgress / quest.goal) * 100, 100);
                            return (
                                <motion.div
                                    key={quest.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.3, delay: index * 0.1 }}
                                    className={`relative p-4 rounded-xl border transition-all ${
                                        quest.isCompleted 
                                            ? 'border-accent-green/20 bg-accent-green/5' 
                                            : 'border-border bg-secondary/30'
                                    }`}
                                >
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-start">
                                            <p className="text-sm font-medium">{quest.description}</p>
                                            {quest.isCompleted && !quest.isClaimed && (
                                                <Sparkles className="h-4 w-4 text-yellow-500 animate-pulse" />
                                            )}
                                        </div>
                                        
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-xs text-muted-foreground">
                                                <span>Progress</span>
                                                <span className="font-mono">
                                                    <AnimatedNumber value={quest.currentProgress} />
                                                    /{quest.goal}
                                                </span>
                                            </div>
                                            <Progress value={progressPercentage} className="h-2" />
                                        </div>
                                        
                                        {quest.isCompleted && (
                                            <div className="flex justify-between items-center pt-2">
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <span>
                                                        +<AnimatedNumber value={quest.reward} /> XP
                                                    </span>
                                                    <span>•</span>
                                                    <span className="flex items-center gap-0.5">
                                                        +<AnimatedNumber value={quest.gemReward} /> <Gem className="h-3 w-3" />
                                                    </span>
                                                </div>
                                                <Button
                                                    size="sm"
                                                    onClick={() => handleClaim(quest.id)}
                                                    disabled={quest.isClaimed}
                                                    variant={quest.isClaimed ? "outline" : "teal"}
                                                >
                                                    {quest.isClaimed ? (
                                                        <>
                                                            <CheckCircle2 className="h-3 w-3 mr-1" />
                                                            Claimed
                                                        </>
                                                    ) : (
                                                        'Claim Reward'
                                                    )}
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}
