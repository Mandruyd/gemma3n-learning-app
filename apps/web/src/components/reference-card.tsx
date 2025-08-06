'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface ReferenceCardProps {
  title: string;
  description: string;
  href: string;
  className?: string;
}

export default function ReferenceCard({ title, description, href, className }: ReferenceCardProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, boxShadow: "0px 8px 20px rgba(0, 0, 0, 0.1)" }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="h-full"
    >
      <Link href={href} className="block h-full">
        <Card className={cn("h-full flex flex-col justify-between transition-colors hover:border-primary/80", className)}>
          <CardHeader>
            <CardTitle className="text-lg md:text-xl">{title}</CardTitle>
          </CardHeader>
          <CardContent className="flex-grow">
            <p className="text-sm text-muted-foreground mb-4">
              {description}
            </p>
          </CardContent>
          <div className="p-4 pt-0 flex justify-end items-center">
             <span className="text-sm font-medium text-primary mr-2">View</span>
             <ChevronRight className="h-4 w-4 text-primary" />
          </div>
        </Card>
      </Link>
    </motion.div>
  );
} 