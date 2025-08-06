// JSON schemas for AI exercise structured outputs
import { z } from 'zod';

// Story Adventure Schemas
export const StoryChoiceSchema = z.object({
  id: z.string(),
  text: z.string(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
});

export const StoryInitializeResponseSchema = z.object({
  type: z.literal('story_initialize'),
  data: z.object({
    storyText: z.string(),
    choices: z.array(StoryChoiceSchema),
  }),
});

export const StoryContinueResponseSchema = z.object({
  type: z.literal('story_continue'),
  data: z.object({
    storyText: z.string(),
    choices: z.array(StoryChoiceSchema).optional(),
    isEnding: z.boolean().optional(),
  }),
});

// Detective Game Schemas
export const SuspectSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  description: z.string(),
});

export const EvidenceSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  location: z.string(),
});

export const DetectiveSetupResponseSchema = z.object({
  type: z.literal('detective_setup'),
  data: z.object({
    caseDescription: z.string(),
    suspects: z.array(SuspectSchema),
    evidence: z.array(EvidenceSchema),
    solution: z.object({
      culprit: z.string(),
      motive: z.string(),
      method: z.string(),
    }),
  }),
});

export const DetectiveAnalyzeResponseSchema = z.object({
  type: z.literal('detective_analyze'),
  data: z.object({
    analysis: z.string(),
    clues: z.array(z.string()),
    confidence: z.number().min(0).max(1),
    nextSteps: z.array(z.string()),
  }),
});

// Cooking Game Schemas
export const RecipeStepSchema = z.object({
  id: z.string(),
  instruction: z.string(),
  expectedActions: z.array(z.string()),
  vocabulary: z.array(z.object({
    word: z.string(),
    translation: z.string(),
  })),
});

export const CookingRecipeResponseSchema = z.object({
  type: z.literal('cooking_recipe'),
  data: z.object({
    dishName: z.string(),
    description: z.string(),
    difficulty: z.string(),
    ingredients: z.array(z.object({
      name: z.string(),
      amount: z.string(),
      translation: z.string().optional(),
    })),
    steps: z.array(RecipeStepSchema),
    culturalNotes: z.string().optional(),
  }),
});

export const CookingEvaluationResponseSchema = z.object({
  type: z.literal('cooking_evaluation'),
  data: z.object({
    isCorrect: z.boolean(),
    feedback: z.string(),
    score: z.number().min(0).max(100),
    hints: z.array(z.string()).optional(),
    correctActions: z.array(z.string()).optional(),
  }),
});

export const CookingHintResponseSchema = z.object({
  type: z.literal('cooking_hint'),
  data: z.object({
    hint: z.string(),
    vocabulary: z.array(z.object({
      word: z.string(),
      translation: z.string(),
    })).optional(),
    culturalContext: z.string().optional(),
  }),
});

// Union of all exercise response schemas
export const ExerciseResponseSchema = z.discriminatedUnion('type', [
  StoryInitializeResponseSchema,
  StoryContinueResponseSchema,
  DetectiveSetupResponseSchema,
  DetectiveAnalyzeResponseSchema,
  CookingRecipeResponseSchema,
  CookingEvaluationResponseSchema,
  CookingHintResponseSchema,
]);

// JSON Schema objects for Ollama format parameter
export const EXERCISE_JSON_SCHEMAS = {
  story_initialize: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["story_initialize"] },
      data: {
        type: "object",
        properties: {
          storyText: { type: "string" },
          choices: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                text: { type: "string" },
                difficulty: { type: "string", enum: ["easy", "medium", "hard"] }
              },
              required: ["id", "text", "difficulty"]
            }
          }
        },
        required: ["storyText", "choices"]
      }
    },
    required: ["type", "data"]
  },

  story_continue: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["story_continue"] },
      data: {
        type: "object",
        properties: {
          storyText: { type: "string" },
          choices: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                text: { type: "string" },
                difficulty: { type: "string", enum: ["easy", "medium", "hard"] }
              },
              required: ["id", "text", "difficulty"]
            }
          },
          isEnding: { type: "boolean" }
        },
        required: ["storyText"]
      }
    },
    required: ["type", "data"]
  },

  detective_setup: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["detective_setup"] },
      data: {
        type: "object",
        properties: {
          caseDescription: { type: "string" },
          suspects: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                role: { type: "string" },
                description: { type: "string" }
              },
              required: ["id", "name", "role", "description"]
            }
          },
          evidence: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                description: { type: "string" },
                location: { type: "string" }
              },
              required: ["id", "name", "description", "location"]
            }
          },
          solution: {
            type: "object",
            properties: {
              culprit: { type: "string" },
              motive: { type: "string" },
              method: { type: "string" }
            },
            required: ["culprit", "motive", "method"]
          }
        },
        required: ["caseDescription", "suspects", "evidence", "solution"]
      }
    },
    required: ["type", "data"]
  },

  detective_analyze: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["detective_analyze"] },
      data: {
        type: "object",
        properties: {
          analysis: { type: "string" },
          clues: { type: "array", items: { type: "string" } },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          nextSteps: { type: "array", items: { type: "string" } }
        },
        required: ["analysis", "clues", "confidence", "nextSteps"]
      }
    },
    required: ["type", "data"]
  },

  cooking_recipe: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["cooking_recipe"] },
      data: {
        type: "object",
        properties: {
          dishName: { type: "string" },
          description: { type: "string" },
          difficulty: { type: "string" },
          ingredients: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                amount: { type: "string" },
                translation: { type: "string" }
              },
              required: ["name", "amount"]
            }
          },
          steps: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                instruction: { type: "string" },
                expectedActions: { type: "array", items: { type: "string" } },
                vocabulary: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      word: { type: "string" },
                      translation: { type: "string" }
                    },
                    required: ["word", "translation"]
                  }
                }
              },
              required: ["id", "instruction", "expectedActions", "vocabulary"]
            }
          },
          culturalNotes: { type: "string" }
        },
        required: ["dishName", "description", "difficulty", "ingredients", "steps"]
      }
    },
    required: ["type", "data"]
  },

  cooking_evaluation: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["cooking_evaluation"] },
      data: {
        type: "object",
        properties: {
          isCorrect: { type: "boolean" },
          feedback: { type: "string" },
          score: { type: "number", minimum: 0, maximum: 100 },
          hints: { type: "array", items: { type: "string" } },
          correctActions: { type: "array", items: { type: "string" } }
        },
        required: ["isCorrect", "feedback", "score"]
      }
    },
    required: ["type", "data"]
  },

  cooking_hint: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["cooking_hint"] },
      data: {
        type: "object",
        properties: {
          hint: { type: "string" },
          vocabulary: {
            type: "array",
            items: {
              type: "object",
              properties: {
                word: { type: "string" },
                translation: { type: "string" }
              },
              required: ["word", "translation"]
            }
          },
          culturalContext: { type: "string" }
        },
        required: ["hint"]
      }
    },
    required: ["type", "data"]
  },
} as const;

// Type definitions
export type StoryInitializeResponse = z.infer<typeof StoryInitializeResponseSchema>;
export type StoryContinueResponse = z.infer<typeof StoryContinueResponseSchema>;
export type DetectiveSetupResponse = z.infer<typeof DetectiveSetupResponseSchema>;
export type DetectiveAnalyzeResponse = z.infer<typeof DetectiveAnalyzeResponseSchema>;
export type CookingRecipeResponse = z.infer<typeof CookingRecipeResponseSchema>;
export type CookingEvaluationResponse = z.infer<typeof CookingEvaluationResponseSchema>;
export type CookingHintResponse = z.infer<typeof CookingHintResponseSchema>;

export type ExerciseResponse = z.infer<typeof ExerciseResponseSchema>;
export type ExerciseResponseType = ExerciseResponse['type'];

// Helper function to get exercise schema by type
export function getExerciseSchemaForType(type: ExerciseResponseType): any {
  return EXERCISE_JSON_SCHEMAS[type];
}
