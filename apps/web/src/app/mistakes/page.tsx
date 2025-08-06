'use client';

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getLesson } from "@/lib/lessons";
import { Lesson, Exercise, MultipleChoiceExercise, SentenceTranslationExercise } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RefreshCw, Trash2, ArrowLeft } from "lucide-react";
import { useUserProgressStore } from "@/store/user-progress";

// Type for the raw mistake record stored in localStorage
interface MistakeRecord {
  lessonId: string;
  exerciseId: string;
  lang?: 'it' | 'es';
}

// Type for the mistake data once populated with lesson/exercise details
interface PopulatedMistake {
  lessonId: string;
  exerciseId: string;
  lessonTitle: string;
  exerciseData: Exercise;
  lang: 'it' | 'es';
}

export default function MistakesPage() {
  const router = useRouter();
  const [mistakes, setMistakes] = useState<PopulatedMistake[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { selectedLanguage } = useUserProgressStore();

  useEffect(() => {
    // Load mistakes from localStorage on client-side mount
    const loadMistakes = async () => {
      setIsLoading(true);
      try {
        const storedMistakes: MistakeRecord[] = JSON.parse(
          localStorage.getItem("mistakes") || "[]"
        );

        const populatedPromises = storedMistakes.map(async (mistake) => {
          const lang = mistake.lang || (selectedLanguage === 'it' || selectedLanguage === 'es' ? selectedLanguage : 'it');
          try {
            const lesson = await getLesson(mistake.lessonId, lang);
            if (!lesson) return null;
            
            const exercise = lesson.exercises.find((ex: Exercise) => ex.id === mistake.exerciseId);
            if (!exercise) return null;

            return {
              lessonId: mistake.lessonId,
              exerciseId: mistake.exerciseId,
              lessonTitle: lesson.title,
              exerciseData: exercise,
              lang
            };
          } catch (error) {
            console.error(`Failed to load lesson ${mistake.lessonId}:`, error);
            return null;
          }
        });

        const populated = (await Promise.all(populatedPromises))
          .filter((m): m is PopulatedMistake => m !== null);

        setMistakes(populated);
      } catch (error) {
        console.error("Failed to load mistakes:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadMistakes();
  }, [selectedLanguage]);

  // Function to remove a specific mistake
  const handleRemoveMistake = (lessonId: string, exerciseId: string) => {
    try {
      const currentMistakes: MistakeRecord[] = JSON.parse(localStorage.getItem('mistakes') || '[]');
      const updatedMistakes = currentMistakes.filter(m => !(m.lessonId === lessonId && m.exerciseId === exerciseId));
      localStorage.setItem('mistakes', JSON.stringify(updatedMistakes));
      // Update local state immediately for UI feedback
      setMistakes(prev => prev.filter(m => !(m.lessonId === lessonId && m.exerciseId === exerciseId)));
    } catch (error) {
      console.error("Failed to remove mistake:", error);
      // Optionally display an error message
    }
  };

  // Simple review: just navigate to the lesson containing the first mistake
  // A more complex implementation would filter/load only mistaken exercises
  const handleStartReview = () => {
    if (mistakes.length > 0) {
      // Consider randomizing the mistake order or starting a specific review mode
      router.push(`/lesson/${mistakes[0].lessonId}?lang=${mistakes[0].lang}`);
    } else {
      console.log("No mistakes to review!");
    }
  };

  // Render loading state
  if (isLoading) {
    return (
        <div className="container mx-auto max-w-3xl p-4 min-h-screen flex justify-center items-center">
            Loading mistakes...
        </div>
    );
  }

  // Render the main page content
  return (
    <div className="container mx-auto max-w-3xl p-4 min-h-screen">
      <header className="flex items-center justify-between mb-6 pb-4 border-b">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">Review Mistakes</h1>
        <Button
          onClick={handleStartReview}
          disabled={mistakes.length === 0}
          size="sm"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Start Review ({mistakes.length})
        </Button>
      </header>

      {mistakes.length === 0 ? (
        // Display if no mistakes are found
        <Card className="text-center p-6 mt-8">
          <CardHeader>
            <CardTitle>All Clear!</CardTitle>
            <CardDescription>You don't have any mistakes saved for review.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button variant="outline">Go to Lessons</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        // Display the list of mistakes
        <div className="grid gap-4">
          {mistakes.map((mistake) => (
            <Card key={`${mistake.lessonId}-${mistake.exerciseId}`}>
              <CardHeader>
                <div className="flex justify-between items-start gap-2">
                  {/* Mistake details */}
                  <div className="flex-grow">
                    <CardDescription>From: {mistake.lessonTitle}</CardDescription>
                    <CardTitle className="mt-1 text-lg">{mistake.exerciseData.question}</CardTitle>
                  </div>
                  {/* Remove button */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive flex-shrink-0 h-8 w-8"
                    onClick={() => handleRemoveMistake(mistake.lessonId, mistake.exerciseId)}
                    aria-label="Remove mistake"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {/* Display specific prompt for sentence translation */}
                {mistake.exerciseData.type === 'sentenceTranslation' && (
                  <p className="text-muted-foreground text-sm italic mb-2">
                    Translate: "{(mistake.exerciseData as SentenceTranslationExercise).promptSentence}"
                  </p>
                )}
                 {/* Display options for multiple choice */}
                {mistake.exerciseData.type === 'multipleChoice' && (
                  <div className="text-sm mb-2">
                     <p className="font-medium mb-1">Options were:</p>
                     <ul className="list-disc list-inside text-muted-foreground">
                       {(mistake.exerciseData as MultipleChoiceExercise).options.map(opt => <li key={opt}>{opt}</li>)}
                     </ul>
                  </div>
                )}
                {/* Add similar display logic for other exercise types (translation, matching) if desired */}

                {/* Display the correct answer */}
                <p className="text-sm mt-3 pt-3 border-t">
                  <span className="font-medium">Correct answer:</span>{" "}
                  <span className="text-green-600 dark:text-green-400 font-semibold">
                    {(mistake.exerciseData as any).correctAnswer}
                  </span>
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
