import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button-el';
import { 
  CheckCircle2, 
  AlertCircle, 
  Lightbulb, 
  BookOpen, 
  Globe,
  Copy,
  ThumbsUp 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { WritingFeedbackResponse } from '@/lib/ai-practice-schemas';

interface WritingFeedbackUIProps {
  feedback: WritingFeedbackResponse;
  originalText: string;
  onCopy?: (text: string) => void;
}

const getSuggestionIcon = (type: string) => {
  switch (type) {
    case 'grammar': return <AlertCircle className="h-4 w-4 text-red-500" />;
    case 'style': return <Lightbulb className="h-4 w-4 text-yellow-500" />;
    case 'vocabulary': return <BookOpen className="h-4 w-4 text-blue-500" />;
    case 'culture': return <Globe className="h-4 w-4 text-purple-500" />;
    default: return <AlertCircle className="h-4 w-4 text-gray-500" />;
  }
};

  // Get suggestion type color for accent elements (keeping original logic for badges/indicators)
  const getSuggestionAccentColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'grammar':
        return 'text-red-600 border-red-200';
      case 'vocabulary':
        return 'text-blue-600 border-blue-200';
      case 'style':
        return 'text-purple-600 border-purple-200';
      case 'structure':
        return 'text-green-600 border-green-200';
      case 'clarity':
        return 'text-orange-600 border-orange-200';
      default:
        return 'text-gray-600 border-gray-200';
    }
  };

export function WritingFeedbackUI({ feedback, originalText, onCopy }: WritingFeedbackUIProps) {
  const { data } = feedback;

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    onCopy?.(text);
  };

  return (
    <div className="space-y-6">
      {/* Overall Feedback */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            Overall Feedback
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-gray-900 font-medium leading-relaxed">{data.overallFeedback}</p>
          </div>
        </CardContent>
      </Card>

      {/* Suggestions */}
      {data.suggestions && data.suggestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-500" />
              Suggestions for Improvement
              <Badge variant="secondary">{data.suggestions.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.suggestions.map((suggestion, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={cn(
                    "p-4 rounded-lg border bg-card text-card-foreground border-l-4",
                    getSuggestionAccentColor(suggestion.type)
                  )}
                >
                  <div className="flex items-start gap-3">
                    {getSuggestionIcon(suggestion.type)}
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {suggestion.type}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium leading-relaxed">{suggestion.text}</p>
                      
                      {/* Original vs Suggestion */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                            Original
                          </p>
                          <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700 font-medium">
                            "{suggestion.original}"
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                            Suggestion
                          </p>
                          <div className="p-3 bg-green-50 border border-green-200 rounded text-sm text-green-700 font-medium">
                            "{suggestion.suggestion}"
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Corrected Text */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            Corrected Version
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopyText(data.correctedText)}
              className="ml-auto"
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800 font-medium leading-relaxed whitespace-pre-line">
              {data.correctedText}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Strengths and Improvement Areas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        {data.strengths && data.strengths.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-600">
                <ThumbsUp className="h-5 w-5" />
                Strengths
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {data.strengths.map((strength, index) => (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm font-medium">{strength}</span>
                  </motion.li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Improvement Areas */}
        {data.improvementAreas && data.improvementAreas.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-600">
                <Lightbulb className="h-5 w-5" />
                Areas to Focus On
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {data.improvementAreas.map((area, index) => (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-2"
                  >
                    <Lightbulb className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm font-medium">{area}</span>
                  </motion.li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Cultural Notes */}
      {data.culturalNotes && data.culturalNotes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-600">
              <Globe className="h-5 w-5" />
              Cultural Context
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.culturalNotes.map((note, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-3 bg-card border rounded-lg"
                >
                  <p className="text-sm font-medium">{note}</p>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
