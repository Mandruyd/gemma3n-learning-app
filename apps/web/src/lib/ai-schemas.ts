// JSON schemas for Ollama native structured output
import { z } from 'zod';

// Base schema for all AI responses
export const BaseAIResponseSchema = z.object({
  type: z.string(),
  confidence: z.number().min(0).max(1),
  data: z.record(z.any()), // Will be validated by specific schemas
});

// Conjugation response schema
export const ConjugationResponseSchema = z.object({
  type: z.literal('conjugation'),
  confidence: z.number().min(0).max(1),
  data: z.object({
    verb: z.string(),
    infinitive: z.string(),
    tense: z.string(),
    mood: z.string(),
    rows: z.array(z.object({
      pronoun: z.string(),
      conjugation: z.string(),
      example: z.string(),
      translation: z.string(),
    })),
    notes: z.string().optional(),
    irregularities: z.array(z.string()).optional(),
  }),
});

// Translation response schema
export const TranslationResponseSchema = z.object({
  type: z.literal('translation'),
  confidence: z.number().min(0).max(1),
  data: z.object({
    original: z.string(),
    translated: z.string(),
    context: z.string().optional(),
    formality: z.enum(['formal', 'informal', 'neutral']).optional(),
    alternatives: z.array(z.object({
      text: z.string(),
      context: z.string().optional(),
      usage: z.string().optional(),
    })).optional(),
    examples: z.array(z.object({
      original: z.string(),
      translated: z.string(),
      context: z.string().optional(),
    })).optional(),
    pronunciation: z.string().optional(),
  }),
});

// Grammar response schema
export const GrammarResponseSchema = z.object({
  type: z.literal('grammar'),
  confidence: z.number().min(0).max(1),
  data: z.object({
    concept: z.string(),
    rule: z.string(),
    explanation: z.string(),
    examples: z.array(z.object({
      correct: z.string(),
      explanation: z.string(),
      translation: z.string(),
    })),
    exceptions: z.array(z.object({
      rule: z.string(),
      examples: z.array(z.string()),
    })).optional(),
    relatedConcepts: z.array(z.string()).optional(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  }),
});

// Vocabulary response schema
export const VocabularyResponseSchema = z.object({
  type: z.literal('vocabulary'),
  confidence: z.number().min(0).max(1),
  data: z.object({
    theme: z.string(),
    words: z.array(z.object({
      word: z.string(),
      translation: z.string(),
      pronunciation: z.string().optional(),
      partOfSpeech: z.string().optional(),
      gender: z.enum(['masculine', 'feminine', 'neutral']).optional(),
      difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      examples: z.array(z.object({
        sentence: z.string(),
        translation: z.string(),
      })),
      synonyms: z.array(z.string()).optional(),
      antonyms: z.array(z.string()).optional(),
    })),
    culturalNotes: z.string().optional(),
  }),
});

// Phrases response schema
export const PhrasesResponseSchema = z.object({
  type: z.literal('phrases'),
  confidence: z.number().min(0).max(1),
  data: z.object({
    category: z.string(),
    phrases: z.array(z.object({
      phrase: z.string(),
      translation: z.string(),
      pronunciation: z.string().optional(),
      formality: z.enum(['formal', 'informal', 'neutral']).optional(),
      context: z.string().optional(),
      usage: z.string().optional(),
      alternatives: z.array(z.string()).optional(),
    })),
    culturalTips: z.array(z.string()).optional(),
    relatedCategories: z.array(z.string()).optional(),
  }),
});

// Cultural response schema
export const CulturalResponseSchema = z.object({
  type: z.literal('cultural'),
  confidence: z.number().min(0).max(1),
  data: z.object({
    topic: z.string(),
    description: z.string(),
    keyPoints: z.array(z.object({
      title: z.string(),
      description: z.string(),
      examples: z.array(z.string()).optional(),
    })),
    doAndDonts: z.object({
      dos: z.array(z.string()),
      donts: z.array(z.string()),
    }).optional(),
    regionalDifferences: z.array(z.object({
      region: z.string(),
      differences: z.array(z.string()),
    })).optional(),
    modernContext: z.string().optional(),
  }),
});

// Comparison response schema
export const ComparisonResponseSchema = z.object({
  type: z.literal('comparison'),
  confidence: z.number().min(0).max(1),
  data: z.object({
    items: z.array(z.object({
      word: z.string(),
      translation: z.string(),
      usage: z.string(),
      examples: z.array(z.string()),
    })),
    mainDifferences: z.array(z.object({
      aspect: z.string(),
      explanation: z.string(),
      examples: z.array(z.object({
        word: z.string(),
        example: z.string(),
        translation: z.string(),
      })),
    })),
    memoryTips: z.array(z.string()).optional(),
    commonMistakes: z.array(z.string()).optional(),
  }),
});

// Union type for all response schemas
export const AIResponseSchema = z.discriminatedUnion('type', [
  ConjugationResponseSchema,
  TranslationResponseSchema,
  GrammarResponseSchema,
  VocabularyResponseSchema,
  PhrasesResponseSchema,
  CulturalResponseSchema,
  ComparisonResponseSchema,
]);

// JSON schema objects for Ollama format parameter
export const OLLAMA_JSON_SCHEMAS = {
  conjugation: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["conjugation"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      data: {
        type: "object",
        properties: {
          verb: { type: "string" },
          infinitive: { type: "string" },
          tense: { type: "string" },
          mood: { type: "string" },
          rows: {
            type: "array",
            items: {
              type: "object",
              properties: {
                pronoun: { type: "string" },
                conjugation: { type: "string" },
                example: { type: "string" },
                translation: { type: "string" },
              },
              required: ["pronoun", "conjugation", "example", "translation"]
            }
          },
          notes: { type: "string" },
          irregularities: { type: "array", items: { type: "string" } }
        },
        required: ["verb", "infinitive", "tense", "mood", "rows"]
      }
    },
    required: ["type", "confidence", "data"]
  },

  translation: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["translation"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      data: {
        type: "object",
        properties: {
          original: { type: "string" },
          translated: { type: "string" },
          context: { type: "string" },
          formality: { type: "string", enum: ["formal", "informal", "neutral"] },
          alternatives: {
            type: "array",
            items: {
              type: "object",
              properties: {
                text: { type: "string" },
                context: { type: "string" },
                usage: { type: "string" },
              },
              required: ["text"]
            }
          },
          examples: {
            type: "array",
            items: {
              type: "object",
              properties: {
                original: { type: "string" },
                translated: { type: "string" },
                context: { type: "string" },
              },
              required: ["original", "translated"]
            }
          },
          pronunciation: { type: "string" }
        },
        required: ["original", "translated"]
      }
    },
    required: ["type", "confidence", "data"]
  },

  grammar: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["grammar"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      data: {
        type: "object",
        properties: {
          concept: { type: "string" },
          rule: { type: "string" },
          explanation: { type: "string" },
          examples: {
            type: "array",
            items: {
              type: "object",
              properties: {
                correct: { type: "string" },
                explanation: { type: "string" },
                translation: { type: "string" },
              },
              required: ["correct", "explanation", "translation"]
            }
          },
          exceptions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                rule: { type: "string" },
                examples: { type: "array", items: { type: "string" } },
              },
              required: ["rule", "examples"]
            }
          },
          relatedConcepts: { type: "array", items: { type: "string" } },
          difficulty: { type: "string", enum: ["beginner", "intermediate", "advanced"] }
        },
        required: ["concept", "rule", "explanation", "examples"]
      }
    },
    required: ["type", "confidence", "data"]
  },

  vocabulary: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["vocabulary"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      data: {
        type: "object",
        properties: {
          theme: { type: "string" },
          words: {
            type: "array",
            items: {
              type: "object",
              properties: {
                word: { type: "string" },
                translation: { type: "string" },
                pronunciation: { type: "string" },
                partOfSpeech: { type: "string" },
                gender: { type: "string", enum: ["masculine", "feminine", "neutral"] },
                difficulty: { type: "string", enum: ["beginner", "intermediate", "advanced"] },
                examples: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      sentence: { type: "string" },
                      translation: { type: "string" },
                    },
                    required: ["sentence", "translation"]
                  }
                },
                synonyms: { type: "array", items: { type: "string" } },
                antonyms: { type: "array", items: { type: "string" } }
              },
              required: ["word", "translation", "examples"]
            }
          },
          culturalNotes: { type: "string" }
        },
        required: ["theme", "words"]
      }
    },
    required: ["type", "confidence", "data"]
  },

  phrases: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["phrases"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      data: {
        type: "object",
        properties: {
          category: { type: "string" },
          phrases: {
            type: "array",
            items: {
              type: "object",
              properties: {
                phrase: { type: "string" },
                translation: { type: "string" },
                pronunciation: { type: "string" },
                formality: { type: "string", enum: ["formal", "informal", "neutral"] },
                context: { type: "string" },
                usage: { type: "string" },
                alternatives: { type: "array", items: { type: "string" } }
              },
              required: ["phrase", "translation"]
            }
          },
          culturalTips: { type: "array", items: { type: "string" } },
          relatedCategories: { type: "array", items: { type: "string" } }
        },
        required: ["category", "phrases"]
      }
    },
    required: ["type", "confidence", "data"]
  },

  cultural: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["cultural"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      data: {
        type: "object",
        properties: {
          topic: { type: "string" },
          description: { type: "string" },
          keyPoints: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                examples: { type: "array", items: { type: "string" } }
              },
              required: ["title", "description"]
            }
          },
          doAndDonts: {
            type: "object",
            properties: {
              dos: { type: "array", items: { type: "string" } },
              donts: { type: "array", items: { type: "string" } }
            },
            required: ["dos", "donts"]
          },
          regionalDifferences: {
            type: "array",
            items: {
              type: "object",
              properties: {
                region: { type: "string" },
                differences: { type: "array", items: { type: "string" } }
              },
              required: ["region", "differences"]
            }
          },
          modernContext: { type: "string" }
        },
        required: ["topic", "description", "keyPoints"]
      }
    },
    required: ["type", "confidence", "data"]
  },

  comparison: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["comparison"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      data: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                word: { type: "string" },
                translation: { type: "string" },
                usage: { type: "string" },
                examples: { type: "array", items: { type: "string" } }
              },
              required: ["word", "translation", "usage", "examples"]
            }
          },
          mainDifferences: {
            type: "array",
            items: {
              type: "object",
              properties: {
                aspect: { type: "string" },
                explanation: { type: "string" },
                examples: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      word: { type: "string" },
                      example: { type: "string" },
                      translation: { type: "string" }
                    },
                    required: ["word", "example", "translation"]
                  }
                }
              },
              required: ["aspect", "explanation", "examples"]
            }
          },
          memoryTips: { type: "array", items: { type: "string" } },
          commonMistakes: { type: "array", items: { type: "string" } }
        },
        required: ["items", "mainDifferences"]
      }
    },
    required: ["type", "confidence", "data"]
  },
} as const;

// Type definitions derived from schemas
export type ConjugationResponse = z.infer<typeof ConjugationResponseSchema>;
export type TranslationResponse = z.infer<typeof TranslationResponseSchema>;
export type GrammarResponse = z.infer<typeof GrammarResponseSchema>;
export type VocabularyResponse = z.infer<typeof VocabularyResponseSchema>;
export type PhrasesResponse = z.infer<typeof PhrasesResponseSchema>;
export type CulturalResponse = z.infer<typeof CulturalResponseSchema>;
export type ComparisonResponse = z.infer<typeof ComparisonResponseSchema>;

export type AIResponse = z.infer<typeof AIResponseSchema>;
export type ResponseType = AIResponse['type'];

// Helper function to get schema by type
export function getSchemaForType(type: ResponseType): any {
  return OLLAMA_JSON_SCHEMAS[type];
}
