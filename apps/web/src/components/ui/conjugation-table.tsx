'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card-el";
import { BookOpen, User, MessageSquare } from "lucide-react";

export interface ConjugationRow {
  pronoun: string;
  conjugation: string;
  example: string;
  translation: string;
}

export interface ConjugationResult {
  title: string;
  rows: ConjugationRow[];
  notes: string;
}

interface ConjugationTableProps {
  data: ConjugationResult;
}

export function ConjugationTable({ data }: ConjugationTableProps) {
  if (!data || !data.rows || data.rows.length === 0) {
    return <p>No conjugation data available.</p>;
  }

  return (
    <div className="w-full max-w-2xl">
      {/* Compact Header */}
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-accent-teal/10 flex items-center justify-center">
            <BookOpen className="h-4 w-4 text-accent-teal" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">{data.title}</h3>
            <p className="text-xs text-muted-foreground">Verb Conjugation</p>
          </div>
        </div>
      </div>

      {/* Mobile: Single Column List / Desktop: Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-3 mb-4">
        {data.rows.map((row, index) => (
          <Card key={index} className="overflow-hidden border-0 shadow-sm bg-gradient-to-br from-accent-teal/5 to-accent-teal/10 hover:shadow-md transition-all duration-200 hover:scale-[1.02]">
            <CardContent className="p-2 md:p-3">
              {/* Mobile: Horizontal Layout */}
              <div className="flex items-center justify-between md:block">
                {/* Left side: Pronoun */}
                <div className="flex items-center gap-2 md:mb-2">
                  <div className="h-5 w-5 md:h-6 md:w-6 rounded-md bg-accent-teal/20 flex items-center justify-center">
                    <User className="h-2.5 w-2.5 md:h-3 md:w-3 text-accent-teal" />
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {row.pronoun}
                  </span>
                </div>

                {/* Right side: Conjugation (Mobile) / Block layout (Desktop) */}
                <div className="text-right md:text-left md:mb-3">
                  <div className="text-lg md:text-xl font-bold text-accent-teal">
                    {row.conjugation}
                  </div>
                  <div className="text-xs text-muted-foreground italic hidden md:block">
                    {row.example}
                  </div>
                </div>
              </div>

              {/* Translation - Always at bottom */}
              <div className="flex items-start gap-1.5 mt-2 p-1.5 md:p-2 bg-background/60 rounded-md border border-border/30">
                <MessageSquare className="h-3 w-3 text-muted-foreground mt-0.5 flex-shrink-0" />
                <p className="text-xs text-foreground font-medium leading-snug">
                  {row.translation}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Compact Notes Section */}
      {data.notes && (
        <Card className="border-accent-teal/20 bg-accent-teal/5">
          <CardContent className="p-3">
            <div className="flex items-start gap-2">
              <div className="h-6 w-6 rounded-md bg-accent-teal/20 flex items-center justify-center flex-shrink-0">
                <BookOpen className="h-3 w-3 text-accent-teal" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-accent-teal mb-1">Note</h4>
                <p className="text-xs text-foreground leading-relaxed">
                  {data.notes}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
