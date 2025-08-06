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

const validActions = ['setupCase', 'interview', 'getHint', 'evaluateSolution'];

async function handleDetectiveAction(action: string, params: any, isAuthenticated: boolean): Promise<ExerciseAPIResponse> {
  const languageName = params.language ? getLanguageDisplayName(params.language) : '';
  let prompt: string;
  let responseType: string;

  switch (action) {
    case 'setupCase':
      validateRequiredParams(params, ['theme', 'difficulty', 'language']);
      
      const sanitizedSetup = sanitizeExerciseInputs(params, [
        { key: 'theme', maxLength: 100, required: true }
      ]);
      
      prompt = `Create a detective mystery case in ${languageName} with the theme "${sanitizedSetup.theme}".
        Difficulty level: ${params.difficulty}
        
        Create a complete mystery with:
        - Compelling case description
        - Multiple suspects with backgrounds and motives
        - Evidence scattered across different locations
        - A logical solution
        
        Focus on vocabulary and conversation practice in ${languageName}.`;
      
      responseType = 'detective_setup';
      break;
      
    case 'interview':
      validateRequiredParams(params, ['suspect', 'mysteryCase', 'userQuestion', 'language']);
      
      // Validate suspect data
      if (!params.suspect.name || !params.suspect.role || !params.suspect.description) {
        throw new Error('Invalid suspect data');
      }
      
      const sanitizedInterview = sanitizeExerciseInputs(params, [
        { key: 'userQuestion', maxLength: 300, required: true }
      ]);
      
      prompt = `Conduct an interview in ${languageName} for the detective case.
        
        Suspect: ${params.suspect.name} (${params.suspect.role})
        Background: ${params.suspect.description}
        Mystery Case: ${params.mysteryCase}
        Detective's Question: ${sanitizedInterview.userQuestion}
        
        Provide the suspect's response with analysis, clues, and next steps.
        Focus on realistic dialogue and ${languageName} conversation patterns.`;
      
      responseType = 'detective_analyze';
      break;
      
    case 'getHint':
      validateRequiredParams(params, ['mysteryCase', 'interviewedCount', 'totalSuspects', 'evidenceFound', 'totalEvidence', 'language']);
      
      prompt = `Provide a detective hint in ${languageName} for this case.
        
        Case: ${params.mysteryCase}
        Progress: ${params.interviewedCount}/${params.totalSuspects} suspects interviewed
        Evidence: ${params.evidenceFound}/${params.totalEvidence} pieces found
        
        Give a helpful hint about investigation strategy or language usage.`;
      
      responseType = 'detective_analyze';
      break;
      
    case 'evaluateSolution':
      validateRequiredParams(params, ['mysteryCase', 'correctSolution', 'userSolution', 'language']);
      
      const sanitizedSolution = sanitizeExerciseInputs(params, [
        { key: 'userSolution', maxLength: 500, required: true }
      ]);
      
      prompt = `Evaluate the detective solution in ${languageName}.
        
        Case: ${params.mysteryCase}
        Correct Solution: ${params.correctSolution}
        User's Solution: ${sanitizedSolution.userSolution}
        
        Analyze the solution and provide feedback on deduction skills and language usage.`;
      
      responseType = 'detective_analyze';
      break;
      
    default:
      throw new Error(`Unknown action: ${action}`);
  }

  return generateStructuredExerciseResponse(prompt, responseType as any, action, {
    temperature: action === 'evaluateSolution' ? 0.3 : 0.7,
  });
}

export const POST = createExerciseAPIHandler(validActions, handleDetectiveAction);
