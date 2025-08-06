import { NextRequest } from 'next/server';
import { AI_EXERCISE_PROMPTS } from '@/lib/ai-prompts';
import { getLanguageDisplayName } from '@/lib/language-utils';
import { 
  createExerciseAPIHandler,
  validateRequiredParams,
  sanitizeExerciseInputs,
  generateStructuredExerciseResponse,
  ExerciseAPIResponse
} from '@/lib/api-utils/exercise-api-utils';

const validActions = ['initialize', 'continue'];

async function handleStoryAction(action: string, params: any, isAuthenticated: boolean): Promise<ExerciseAPIResponse> {
  const languageName = getLanguageDisplayName(params.language);
  let prompt: string;
  let responseType: string;

  switch (action) {
    case 'initialize':
      validateRequiredParams(params, ['theme', 'difficulty', 'language']);
      
      const sanitizedInit = sanitizeExerciseInputs(params, [
        { key: 'theme', maxLength: 100, required: true }
      ]);
      
      prompt = `Create an interactive story in ${languageName} based on the theme "${sanitizedInit.theme}".
        Difficulty level: ${params.difficulty}
        
        Start the story with an engaging opening scene and provide 3 choice options for the reader.
        Each choice should have different difficulty levels and lead to different story paths.
        Focus on teaching ${languageName} vocabulary and grammar through the narrative.`;
      
      responseType = 'story_initialize';
      break;
      
    case 'continue':
      validateRequiredParams(params, ['storyContext', 'choice', 'choiceDifficulty', 'theme', 'language']);
      
      const sanitizedContinue = sanitizeExerciseInputs(params, [
        { key: 'choice', maxLength: 200, required: true },
        { key: 'storyContext', maxLength: 1000, required: true }
      ]);
      
      prompt = `Continue the ${languageName} story based on the reader's choice.
        
        Previous story context: ${sanitizedContinue.storyContext}
        Reader's choice: ${sanitizedContinue.choice}
        Choice difficulty: ${params.choiceDifficulty}
        Story theme: ${params.theme}
        Near ending: ${params.isNearEnd || false}
        
        Continue the narrative and provide new choices, or conclude if near ending.
        Maintain consistency with the story theme and adapt language complexity to the choice difficulty.`;
      
      responseType = 'story_continue';
      break;
      
    default:
      throw new Error(`Unknown action: ${action}`);
  }

  return generateStructuredExerciseResponse(prompt, responseType as any, action, {
    temperature: 0.8,
  });
}

export const POST = createExerciseAPIHandler(validActions, handleStoryAction);
