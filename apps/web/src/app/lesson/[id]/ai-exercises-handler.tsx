import { AIConversationExercise, AIGrammarCheckExercise, AIPronunciationExercise } from "@/lib/types";
import AIConversationExerciseComponent from "@/components/exercises/ai-conversation-exercise";
import AIGrammarCheckExerciseComponent from "@/components/exercises/ai-grammar-check-exercise";

interface AIExerciseHandlerProps {
  exercise: AIConversationExercise | AIGrammarCheckExercise | AIPronunciationExercise;
  onComplete: (correct: boolean) => void;
  onSkip: () => void;
  isWordBankEnabled: boolean;
}

export function renderAIExercise({
  exercise,
  onComplete,
  onSkip,
  isWordBankEnabled
}: AIExerciseHandlerProps) {
  switch (exercise.type) {
    case 'aiConversation':
      return (
        <AIConversationExerciseComponent
          exercise={exercise}
          onComplete={onComplete}
          onSkip={onSkip}
          isWordBankEnabled={isWordBankEnabled}
        />
      );
    
    case 'aiGrammarCheck':
      return (
        <AIGrammarCheckExerciseComponent
          exercise={exercise}
          onComplete={onComplete}
          onSkip={onSkip}
          isWordBankEnabled={isWordBankEnabled}
        />
      );
    
    case 'aiPronunciation':
      // Pronunciation exercise not implemented yet
      return (
        <div className="text-center p-8">
          <p className="text-muted-foreground mb-4">
            AI Pronunciation exercise coming soon!
          </p>
          <button 
            onClick={() => onComplete(true)} 
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md"
          >
            Skip for now
          </button>
        </div>
      );
    
    default:
      return null;
  }
}
