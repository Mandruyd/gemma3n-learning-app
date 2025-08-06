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

const validActions = ['generateRecipe', 'evaluateAction', 'getHint'];

async function handleCookingAction(action: string, params: any, isAuthenticated: boolean): Promise<ExerciseAPIResponse> {
  const languageName = params.language ? getLanguageDisplayName(params.language) : '';
  let prompt: string;
  let responseType: string;

  switch (action) {
    case 'generateRecipe':
      validateRequiredParams(params, ['dishName', 'difficulty', 'language']);
      
      const sanitizedRecipe = sanitizeExerciseInputs(params, [
        { key: 'dishName', maxLength: 100, required: true }
      ]);
      
      // Create a clean prompt without JSON instructions since we're using structured output
      prompt = `Create a detailed cooking recipe for "${sanitizedRecipe.dishName}" in ${languageName}. 
        Difficulty level: ${params.difficulty}
        
        Include:
        - Step-by-step instructions with vocabulary
        - Ingredients with amounts
        - Expected actions for each step
        - Cultural context if relevant
        
        Focus on teaching ${languageName} through cooking instructions.`;
      
      responseType = 'cooking_recipe';
      break;
      
    case 'evaluateAction':
      validateRequiredParams(params, ['instruction', 'expectedActions', 'userAction', 'language']);
      
      if (!Array.isArray(params.expectedActions)) {
        throw new Error('expectedActions must be an array');
      }
      
      const sanitizedAction = sanitizeExerciseInputs(params, [
        { key: 'userAction', maxLength: 200, required: true }
      ]);
      
      prompt = `Evaluate the user's cooking action in ${languageName}.
        
        Instruction: ${params.instruction}
        Expected actions: ${params.expectedActions.join(', ')}
        User's action: ${sanitizedAction.userAction}
        
        Provide feedback on whether the action is correct, score it, and give helpful hints.`;
      
      responseType = 'cooking_evaluation';
      break;
      
    case 'getHint':
      validateRequiredParams(params, ['instruction', 'expectedActions', 'language']);
      
      if (!Array.isArray(params.expectedActions)) {
        throw new Error('expectedActions must be an array');
      }
      
      prompt = `Provide a helpful hint for this cooking step in ${languageName}.
        
        Instruction: ${params.instruction}
        Expected actions: ${params.expectedActions.join(', ')}
        
        Give a hint that helps with vocabulary and cooking technique.`;
      
      responseType = 'cooking_hint';
      break;
      
    default:
      throw new Error(`Unknown action: ${action}`);
  }

  return generateStructuredExerciseResponse(prompt, responseType as any, action, {
    temperature: action === 'evaluateAction' ? 0.3 : 0.7,
  });
}

export const POST = createExerciseAPIHandler(validActions, handleCookingAction);
