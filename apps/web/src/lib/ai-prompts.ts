// AI Exercise Prompt Templates
// These are kept server-side for security and consistency

export const AI_EXERCISE_PROMPTS = {
  storyAdventure: {
    initialize: (theme: string, difficulty: string, language: string) => `
Create the opening of an interactive ${language} story adventure with theme: ${theme}.

Difficulty: ${difficulty}
Target language: ${language}

Create a compelling opening scenario (2-3 sentences) and provide 3 choices for what to do next.

Format your response as JSON:
{
  "storyText": "Opening story text in ${language}",
  "choices": [
    {
      "id": "choice1",
      "text": "Choice 1 in ${language}",
      "difficulty": "easy"
    },
    {
      "id": "choice2", 
      "text": "Choice 2 in ${language}",
      "difficulty": "medium"
    },
    {
      "id": "choice3",
      "text": "Choice 3 in ${language}",
      "difficulty": "hard"
    }
  ]
}`,

    continue: (
      storyContext: string,
      choice: string,
      choiceDifficulty: string,
      theme: string,
      language: string,
      isNearEnd: boolean
    ) => `
Continue this ${language} story adventure based on the player's choice.

Previous story: ${storyContext}
Player's choice: ${choice}
Choice difficulty: ${choiceDifficulty}
Theme: ${theme}
Target language: ${language}
${isNearEnd ? 'This should be the final segment - create an ending.' : 'Continue the story with new choices.'}

Create the next story segment (2-3 sentences) and ${isNearEnd ? 'mark as ending' : 'provide 3 new choices'}.

Format as JSON:
{
  "storyText": "Next story segment in ${language}",
  ${isNearEnd ? '"isEnding": true' : `"choices": [
    {
      "id": "choice1",
      "text": "Choice 1 in ${language}",
      "difficulty": "easy"
    },
    {
      "id": "choice2",
      "text": "Choice 2 in ${language}",
      "difficulty": "medium"
    },
    {
      "id": "choice3",
      "text": "Choice 3 in ${language}",
      "difficulty": "hard"
    }
  ]`}
}`
  },

  detective: {
    setupCase: (theme: string, difficulty: string, language: string) => `
Create a mystery case for a language learning detective game in ${language}.

Theme: ${theme}
Difficulty: ${difficulty}
Target language: ${language}

Create a mystery case with:
1. A brief case description (2-3 sentences)
2. 4 suspects with names, roles, and descriptions
3. 3-4 pieces of evidence
4. The solution (who did it and why)

Format as JSON:
{
  "caseDescription": "Mystery description in ${language}",
  "suspects": [
    {
      "id": "suspect1",
      "name": "Name in ${language}",
      "role": "Role/occupation in ${language}",
      "description": "Brief description in ${language}"
    }
  ],
  "evidence": [
    {
      "id": "evidence1",
      "description": "Evidence description in ${language}",
      "relevance": "high"
    }
  ],
  "solution": "Who did it and why in ${language}"
}`,

    interviewSuspect: (
      suspectName: string,
      suspectRole: string,
      suspectDescription: string,
      mysteryCase: string,
      userQuestion: string,
      language: string
    ) => `
You are ${suspectName}, a ${suspectRole} in this mystery case: ${mysteryCase}

Your character: ${suspectDescription}
Player's question: ${userQuestion}

Respond as this character in ${language}. Be helpful but stay in character. Keep responses under 50 words.

If the question is about the mystery, provide clues that match your character's knowledge and involvement.

Format your response as JSON:
{
  "answer": "Your response in ${language}"
}`,

    generateHint: (
      mysteryCase: string,
      interviewedCount: number,
      totalSuspects: number,
      evidenceFound: number,
      totalEvidence: number,
      language: string
    ) => `
Give a helpful hint for this detective game in ${language}.

Case: ${mysteryCase}
Interviews completed: ${interviewedCount}/${totalSuspects}
Evidence found: ${evidenceFound}/${totalEvidence}

Provide a brief hint (under 30 words) about what to investigate next or what questions to ask.`,

    evaluateSolution: (
      mysteryCase: string,
      correctSolution: string,
      userSolution: string,
      language: string
    ) => `
Evaluate this solution to the mystery case:

Case: ${mysteryCase}
Correct solution: ${correctSolution}
Player's solution: ${userSolution}

Is the player's solution correct? Consider if they identified the right culprit and reasoning.
Respond with JSON:
{
  "isCorrect": true/false,
  "feedback": "Brief feedback in ${language} (under 50 words)"
}`
  },

  cooking: {
    generateRecipe: (dishName: string, difficulty: string, language: string) => `
Create a cooking recipe for "${dishName}" in ${language}.

Difficulty: ${difficulty}
Target language: ${language}

Create a recipe with:
1. A brief description of the dish
2. 4-6 ingredients with amounts
3. 5-7 cooking steps with clear instructions
4. Expected actions for each step (what the student should respond with)

Format as JSON:
{
  "description": "Brief dish description in ${language}",
  "ingredients": [
    {
      "name": "Ingredient name in ${language}",
      "amount": "Amount in ${language}"
    }
  ],
  "steps": [
    {
      "instruction": "Step instruction in ${language}",
      "expectedActions": ["Action 1", "Action 2"],
      "timeLimit": 60
    }
  ]
}`,

    evaluateAction: (
      instruction: string,
      expectedActions: string[],
      userAction: string,
      language: string
    ) => `
Evaluate if this cooking action matches the instruction:

Instruction: ${instruction}
Expected actions: ${expectedActions.join(', ')}
Student's action: ${userAction}
Language: ${language}

Does the student's action correctly follow the instruction? Consider synonyms and variations.
Respond with JSON:
{
  "isCorrect": true/false,
  "feedback": "Brief feedback in ${language} (under 30 words)"
}`,

    generateCookingHint: (
      instruction: string,
      expectedActions: string[],
      language: string
    ) => `
Give a helpful cooking hint for this step in ${language}:

Instruction: ${instruction}
Expected actions: ${expectedActions.join(', ')}

Provide a brief hint (under 25 words) without giving away the exact answer.`
  }
};

// Input validation utilities
export function sanitizeUserInput(input: string, maxLength: number = 200): string {
  if (!input || typeof input !== 'string') {
    throw new Error('Invalid input');
  }

  // Remove control characters and trim
  const sanitized = input
    .slice(0, maxLength)
    .replace(/[\x00-\x1F\x7F-\x9F]/g, '')
    .trim();

  if (!sanitized) {
    throw new Error('Input cannot be empty after sanitization');
  }

  return sanitized;
}

// Validate exercise parameters
export function validateExerciseParams(params: any) {
  const validDifficulties = ['beginner', 'intermediate', 'advanced'];
  const validLanguages = ['it', 'es'];
  
  if (params.difficulty && !validDifficulties.includes(params.difficulty)) {
    throw new Error('Invalid difficulty level');
  }
  
  if (params.language && !validLanguages.includes(params.language)) {
    throw new Error('Invalid language');
  }
  
  return true;
}
