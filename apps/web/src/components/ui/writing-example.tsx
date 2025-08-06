import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button-el';
import { 
  BookOpen, 
  Globe, 
  Copy, 
  FileText,
  Sparkles 
} from 'lucide-react';
import { motion } from 'framer-motion';
import type { WritingExampleResponse } from '@/lib/ai-practice-schemas';

interface WritingExampleUIProps {
  example: WritingExampleResponse;
  onCopy?: (text: string) => void;
  onUseAsTemplate?: (text: string) => void;
}

export function WritingExampleUI({ example, onCopy, onUseAsTemplate }: WritingExampleUIProps) {
  const { data } = example;

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    onCopy?.(text);
  };

  const handleUseAsTemplate = () => {
    onUseAsTemplate?.(data.example);
  };

  return (
    <div className="space-y-6">
      {/* Example Text */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-500" />
            Example Text
            <div className="ml-auto flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopyText(data.example)}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={handleUseAsTemplate}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Use as Template
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-gray-800 leading-relaxed whitespace-pre-line">
              {data.example}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Key Vocabulary */}
      {data.keyVocabulary && data.keyVocabulary.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-green-500" />
              Key Vocabulary
              <Badge variant="secondary">{data.keyVocabulary.length} words</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.keyVocabulary.map((vocab, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-3 bg-green-50 border border-green-200 rounded-lg"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-green-800">
                        {vocab.word}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopyText(vocab.word)}
                        className="h-6 w-6 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                    <p className="text-sm text-gray-700">
                      {vocab.translation}
                    </p>
                    {vocab.usage && (
                      <p className="text-xs text-gray-600 italic">
                        Usage: {vocab.usage}
                      </p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Grammar Notes */}
      {data.grammarNotes && data.grammarNotes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-600">
              <BookOpen className="h-5 w-5" />
              Grammar Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.grammarNotes.map((note, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-3 bg-orange-50 border-l-4 border-orange-200 rounded-r-lg"
                >
                  <p className="text-sm text-gray-700">{note}</p>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cultural Context */}
      {data.culturalContext && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-600">
              <Globe className="h-5 w-5" />
              Cultural Context
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <p className="text-gray-700 leading-relaxed">
                {data.culturalContext}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
