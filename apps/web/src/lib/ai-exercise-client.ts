// Client-side service for AI exercises that uses secure backend endpoints
// This replaces direct AI calls in exercise components

import { LanguageCode } from './languages';

type SupportedProvider = 'google' | 'openai' | 'ollama' | 'lmstudio' | 'local';

interface StoryInitializeParams {
  theme: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface StoryContinueParams {
  storyContext: string;
  choice: string;
  choiceDifficulty: string;
  theme: string;
  language: LanguageCode;
  isNearEnd: boolean;
  provider?: SupportedProvider;
}

interface DetectiveSetupParams {
  theme: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface DetectiveInterviewParams {
  suspect: {
    name: string;
    role: string;
    description: string;
  };
  mysteryCase: string;
  userQuestion: string;
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface DetectiveHintParams {
  mysteryCase: string;
  interviewedCount: number;
  totalSuspects: number;
  evidenceFound: number;
  totalEvidence: number;
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface DetectiveEvaluateParams {
  mysteryCase: string;
  correctSolution: string;
  userSolution: string;
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface CookingRecipeParams {
  dishName: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface CookingEvaluateParams {
  instruction: string;
  expectedActions: string[];
  userAction: string;
  language: LanguageCode;
  provider?: SupportedProvider;
}

interface CookingHintParams {
  instruction: string;
  expectedActions: string[];
  language: LanguageCode;
  provider?: SupportedProvider;
}

class AIExerciseClient {
  private async makeRequest(endpoint: string, action: string, params: any) {
    try {
      const response = await fetch(`/api/ai/exercises/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action, ...params }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to process request');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error(`AI Exercise ${endpoint}/${action} Error:`, error);
      throw error;
    }
  }

  // Story Adventure Methods
  async initializeStory(params: StoryInitializeParams) {
    return this.makeRequest('story', 'initialize', params);
  }

  async continueStory(params: StoryContinueParams) {
    return this.makeRequest('story', 'continue', params);
  }

  // Detective Game Methods
  async setupDetectiveCase(params: DetectiveSetupParams) {
    return this.makeRequest('detective', 'setupCase', params);
  }

  async interviewSuspect(params: DetectiveInterviewParams) {
    return this.makeRequest('detective', 'interview', params);
  }

  async getDetectiveHint(params: DetectiveHintParams) {
    const result = await this.makeRequest('detective', 'getHint', params);
    return result.hint;
  }

  async evaluateDetectiveSolution(params: DetectiveEvaluateParams) {
    return this.makeRequest('detective', 'evaluateSolution', params);
  }

  // Cooking Challenge Methods
  async generateRecipe(params: CookingRecipeParams) {
    return this.makeRequest('cooking', 'generateRecipe', params);
  }

  async evaluateCookingAction(params: CookingEvaluateParams) {
    return this.makeRequest('cooking', 'evaluateAction', params);
  }

  async getCookingHint(params: CookingHintParams) {
    const result = await this.makeRequest('cooking', 'getHint', params);
    return result.hint;
  }
}

// Export singleton instance
export const aiExerciseClient = new AIExerciseClient();
