'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { cn } from '@/lib/utils';

// Define a flexible interface for different example types
interface ExampleCardProps {
  title?: string; // e.g., Verb name: Essere
  description?: string; // e.g., Present Tense
  content: React.ReactNode; // Main content (table, list, paragraph)
  className?: string;
}

export default function ExampleCard({ title, description, content, className }: ExampleCardProps) {
  return (
    <Card className={cn("shadow-sm hover:shadow-md transition-shadow", className)}>
      {(title || description) && (
         <CardHeader>
             {title && <CardTitle className="text-lg">{title}</CardTitle>}
             {description && <CardDescription>{description}</CardDescription>}
         </CardHeader>
      )}
      <CardContent>
        {content}
      </CardContent>
    </Card>
  );
} 