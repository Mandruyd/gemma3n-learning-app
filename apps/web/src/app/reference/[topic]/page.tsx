'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import ExampleCard from '@/components/example-card';
import { getReferenceTopicData, VerbExample } from '@/lib/reference-data';
import { use } from 'react';

export default function ReferenceTopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = use(params);

  const topicData = getReferenceTopicData(topic);

  if (!topicData) {
    return (
        <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
             <header className="mb-8 flex items-center gap-4">
                <Link href="/reference">
                    <Button variant="outline" size="icon">
                    <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <h1 className="text-2xl md:text-3xl font-bold text-destructive">Topic Not Found</h1>
            </header>
             <p>Could not find reference data for "{decodeURIComponent(topic)}".</p>
        </div>
    );
  }

  const { title, examples } = topicData;

  const renderConjugationList = (verbExample: VerbExample) => (
      <ul className="space-y-2 list-none pl-0 mt-2 text-sm">
        {verbExample.conjugations.map((conj, index) => (
            <li key={`${verbExample.verb}-${conj.pronoun}-${index}`}
                className="flex items-center justify-between py-1 px-2 rounded-md bg-muted/50 hover:bg-muted/80 transition-colors duration-150"
            >
                <div className="flex flex-col items-start">
                    <span className="font-medium text-primary">{conj.pronoun}</span>
                    <span className="text-xs text-muted-foreground">({conj.englishPronoun})</span>
                </div>
                <span className="font-semibold text-right">{conj.form}</span>
            </li>
        ))}
      </ul>
  );

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/reference">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold capitalize">{title}</h1>
        </div>
      </header>

      <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {examples.map((example, index) => (
             <ExampleCard
                 key={`${topic}-${index}`}
                 title={`${example.verb} (${example.english})`}
                 description={example.tense}
                 content={renderConjugationList(example)}
             />
         ))}
         {examples.length === 0 && (
            <p className="text-muted-foreground col-span-full">No examples found for this topic yet.</p>
         )}
      </main>
    </div>
  );
}
