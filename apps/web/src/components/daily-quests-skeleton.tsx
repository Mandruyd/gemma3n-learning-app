'use client';

import React from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card-el";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export function DailyQuestsSkeleton() {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
        >
            <Card hover>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-lg" />
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-24" />
                            <Skeleton className="h-4 w-40" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {/* Show 3 quest skeletons */}
                        {[1, 2, 3].map((index) => (
                            <div
                                key={index}
                                className="relative p-4 rounded-xl border border-border bg-secondary/30"
                            >
                                <div className="space-y-3">
                                    <div className="flex justify-between items-start">
                                        <Skeleton className="h-4 w-32" />
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <Skeleton className="h-3 w-12" />
                                            <Skeleton className="h-3 w-8" />
                                        </div>
                                        <Skeleton className="h-2 w-full rounded-full" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}
