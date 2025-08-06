// JSON schemas for practice AI endpoints structured outputs
import { z } from 'zod';

// Story Generation Schemas
export const StoryVocabularySchema = z.object({
  word: z.string(),
  translation: z.string(),
});

export const StoryQuestionSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).length(4),
  correct: z.number().min(0).max(3),
});

export const StoryGenerationResponseSchema = z.object({
  type: z.literal('story_generation'),
  data: z.object({
    title: z.string(),
    content: z.array(z.string()),
    vocabulary: z.array(StoryVocabularySchema),
    questions: z.array(StoryQuestionSchema),
  }),
});

// Translation Schemas
export const TranslationSimpleResponseSchema = z.object({
  type: z.literal('translation_simple'),
  data: z.object({
    original: z.string(),
    translated: z.string(),
    confidence: z.number().min(0).max(1).optional(),
  }),
});

// Writing Feedback Schemas
export const WritingSuggestionSchema = z.object({
  type: z.enum(['grammar', 'style', 'vocabulary', 'culture']),
  text: z.string(),
  original: z.string(),
  suggestion: z.string(),
});

export const WritingFeedbackResponseSchema = z.object({
  type: z.literal('writing_feedback'),
  data: z.object({
    suggestions: z.array(WritingSuggestionSchema),
    overallFeedback: z.string(),
    correctedText: z.string(),
    strengths: z.array(z.string()).optional(),
    improvementAreas: z.array(z.string()).optional(),
    culturalNotes: z.array(z.string()).optional(),
  }),
});

// Writing Example Schemas
export const WritingExampleResponseSchema = z.object({
  type: z.literal('writing_example'),
  data: z.object({
    example: z.string(),
    keyVocabulary: z.array(z.object({
      word: z.string(),
      translation: z.string(),
      usage: z.string().optional(),
    })).optional(),
    grammarNotes: z.array(z.string()).optional(),
    culturalContext: z.string().optional(),
  }),
});

// Conversation Evaluation Schemas
export const ConversationEvaluationResponseSchema = z.object({
  type: z.literal('conversation_evaluation'),
  data: z.object({
    feedback: z.string(),
    xp: z.number().min(10).max(50),
    strengths: z.array(z.string()).optional(),
    improvements: z.array(z.string()).optional(),
    vocabularyUsed: z.array(z.string()).optional(),
    grammarNotes: z.array(z.string()).optional(),
  }),
});

// Union of all practice response schemas
export const PracticeResponseSchema = z.discriminatedUnion('type', [
  StoryGenerationResponseSchema,
  TranslationSimpleResponseSchema,
  WritingFeedbackResponseSchema,
  WritingExampleResponseSchema,
  ConversationEvaluationResponseSchema,
]);

// JSON Schema objects for Ollama format parameter
export const PRACTICE_JSON_SCHEMAS = {
  story_generation: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["story_generation"] },
      data: {
        type: "object",
        properties: {
          title: { type: "string" },
          content: {
            type: "array",
            items: { type: "string" }
          },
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
          questions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                question: { type: "string" },
                options: {
                  type: "array",
                  items: { type: "string" },
                  minItems: 4,
                  maxItems: 4
                },
                correct: { 
                  type: "number",
                  minimum: 0,
                  maximum: 3
                }
              },
              required: ["question", "options", "correct"]
            }
          }
        },
        required: ["title", "content", "vocabulary", "questions"]
      }
    },
    required: ["type", "data"]
  },

  translation_simple: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["translation_simple"] },
      data: {
        type: "object",
        properties: {
          original: { type: "string" },
          translated: { type: "string" },
          confidence: { type: "number", minimum: 0, maximum: 1 }
        },
        required: ["original", "translated"]
      }
    },
    required: ["type", "data"]
  },

  writing_feedback: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["writing_feedback"] },
      data: {
        type: "object",
        properties: {
          suggestions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: { type: "string", enum: ["grammar", "style", "vocabulary", "culture"] },
                text: { type: "string" },
                original: { type: "string" },
                suggestion: { type: "string" }
              },
              required: ["type", "text", "original", "suggestion"]
            }
          },
          overallFeedback: { type: "string" },
          correctedText: { type: "string" },
          strengths: {
            type: "array",
            items: { type: "string" }
          },
          improvementAreas: {
            type: "array",
            items: { type: "string" }
          },
          culturalNotes: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["suggestions", "overallFeedback", "correctedText"]
      }
    },
    required: ["type", "data"]
  },

  writing_example: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["writing_example"] },
      data: {
        type: "object",
        properties: {
          example: { type: "string" },
          keyVocabulary: {
            type: "array",
            items: {
              type: "object",
              properties: {
                word: { type: "string" },
                translation: { type: "string" },
                usage: { type: "string" }
              },
              required: ["word", "translation"]
            }
          },
          grammarNotes: {
            type: "array",
            items: { type: "string" }
          },
          culturalContext: { type: "string" }
        },
        required: ["example"]
      }
    },
    required: ["type", "data"]
  },

  conversation_evaluation: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["conversation_evaluation"] },
      data: {
        type: "object",
        properties: {
          feedback: { type: "string" },
          xp: { 
            type: "number",
            minimum: 10,
            maximum: 50
          },
          strengths: {
            type: "array",
            items: { type: "string" }
          },
          improvements: {
            type: "array", 
            items: { type: "string" }
          },
          vocabularyUsed: {
            type: "array",
            items: { type: "string" }
          },
          grammarNotes: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["feedback", "xp"]
      }
    },
    required: ["type", "data"]
  },
} as const;

// Type definitions
export type StoryGenerationResponse = z.infer<typeof StoryGenerationResponseSchema>;
export type TranslationSimpleResponse = z.infer<typeof TranslationSimpleResponseSchema>;
export type WritingFeedbackResponse = z.infer<typeof WritingFeedbackResponseSchema>;
export type WritingExampleResponse = z.infer<typeof WritingExampleResponseSchema>;
export type ConversationEvaluationResponse = z.infer<typeof ConversationEvaluationResponseSchema>;

export type PracticeResponse = z.infer<typeof PracticeResponseSchema>;
export type PracticeResponseType = PracticeResponse['type'];

// Helper function to get practice schema by type
export function getPracticeSchemaForType(type: PracticeResponseType): any {
  return PRACTICE_JSON_SCHEMAS[type];
}
