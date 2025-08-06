import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card-el';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Story } from './types';

interface StoryQuizProps {
  story: Story;
  quizAnswers: number[];
  showResults: boolean;
  onAnswerSelect: (questionIndex: number, answerIndex: number) => void;
  onCheckAnswers: () => void;
  onReadAgain: () => void;
  onNewStory: () => void;
}

export function StoryQuiz({
  story,
  quizAnswers,
  showResults,
  onAnswerSelect,
  onCheckAnswers,
  onReadAgain,
  onNewStory,
}: StoryQuizProps) {
  const calculateScore = () => {
    let correct = 0;
    story.questions.forEach((q, i) => {
      if (quizAnswers[i] === q.correct) correct++;
    });
    return Math.round((correct / story.questions.length) * 100);
  };

  return (
    <Card hover>
      <CardHeader>
        <CardTitle className="text-xl">Comprehension Quiz</CardTitle>
        <CardDescription>Test your understanding of the story</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {!showResults ? (
          <>
            {story.questions.map((q, qIndex) => (
              <div key={qIndex} className="space-y-3">
                <h3 className="font-medium">
                  {qIndex + 1}. {q.question}
                </h3>
                <div className="space-y-2">
                  {q.options.map((option, oIndex) => (
                    <button
                      key={oIndex}
                      onClick={() => onAnswerSelect(qIndex, oIndex)}
                      className={cn(
                        'w-full text-left p-3 rounded-xl border transition-all hover:shadow-md',
                        quizAnswers[qIndex] === oIndex
                          ? 'border-accent-teal bg-accent-teal/10'
                          : 'border-border hover:border-border hover:bg-secondary/50'
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <Button
              onClick={onCheckAnswers}
              disabled={quizAnswers.length < story.questions.length}
              className="w-full"
            >
              Check Answers
            </Button>
          </>
        ) : (
          <>
            {/* Results */}
            <div className="text-center space-y-4">
              <div className="text-5xl font-bold">
                {calculateScore()}%
              </div>
              <Progress value={calculateScore()} className="h-3" />
              <p className="text-foreground/70">
                You got {story.questions.filter((q, i) => quizAnswers[i] === q.correct).length} out of {story.questions.length} correct!
              </p>
            </div>

            {/* Answer Review */}
            <div className="space-y-4">
              {story.questions.map((q, qIndex) => (
                <div key={qIndex} className="space-y-2">
                  <div className="flex items-start gap-2">
                    {quizAnswers[qIndex] === q.correct ? (
                      <CheckCircle2 className="h-5 w-5 text-accent-green mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{q.question}</p>
                      <p className="text-sm text-foreground/70 mt-1">
                        Your answer: {q.options[quizAnswers[qIndex]]}
                      </p>
                      {quizAnswers[qIndex] !== q.correct && (
                        <p className="text-sm text-accent-green mt-1">
                          Correct answer: {q.options[q.correct]}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={onReadAgain}
                className="flex-1"
              >
                Read Again
              </Button>
              <Button
                onClick={onNewStory}
                className="flex-1"
              >
                New Story
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
