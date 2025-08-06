'use client';

import React from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card-el";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export function PhraseOfTheDaySkeleton() {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
        >
            <Card hover>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Skeleton className="h-8 w-8 rounded-lg" />
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-32" />
                                <Skeleton className="h-4 w-20" />
                            </div>
                        </div>
                        <Skeleton className="h-9 w-9 rounded-full" />
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Phrase display area */}
                    <div className="min-h-[120px] rounded-xl bg-secondary/50 border border-border p-6 mb-4 flex flex-col justify-center items-center">
                        <Skeleton className="h-7 w-48 mb-2" />
                        <Skeleton className="h-4 w-32" />
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-3">
                        <Skeleton className="h-10 flex-1 rounded-md" />
                        <Skeleton className="h-10 flex-1 rounded-md" />
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}
