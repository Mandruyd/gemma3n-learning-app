import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button-el';
import { Volume2, BookOpen, Lightbulb, MessageSquare, Languages, Users, Search, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { AIResponse } from '@/types/ai-response';

interface AIResponseRendererProps {
  response: AIResponse;
  className?: string;
}

// Conjugation Response Component
function ConjugationRenderer({ response }: { response: Extract<AIResponse, { type: 'conjugation' }> }) {
  const { data } = response;
  
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-accent-teal" />
            {data.verb} - {data.tense} {data.mood}
          </CardTitle>
          <Badge variant="secondary">{data.tense}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2 font-medium">Pronoun</th>
                <th className="text-left p-2 font-medium">Conjugation</th>
                <th className="text-left p-2 font-medium">Example</th>
                <th className="text-left p-2 font-medium">Translation</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, index) => (
                <tr key={index} className="border-b">
                  <td className="p-2 font-medium text-accent-teal">{row.pronoun}</td>
                  <td className="p-2 font-semibold">{row.conjugation}</td>
                  <td className="p-2 text-sm">{row.example}</td>
                  <td className="p-2 text-sm text-muted-foreground">{row.translation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {data.notes && (
          <div className="mt-4 p-3 bg-accent-teal/5 rounded-lg border border-accent-teal/20">
            <p className="text-sm"><strong>Note:</strong> {data.notes}</p>
          </div>
        )}
        
        {data.irregularities && data.irregularities.length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              Irregularities
            </h4>
            <ul className="list-disc list-inside space-y-1 text-sm">
              {data.irregularities.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Translation Response Component
function TranslationRenderer({ response }: { response: Extract<AIResponse, { type: 'translation' }> }) {
  const { data } = response;
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Languages className="h-5 w-5 text-accent-teal" />
          Translation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4">
          <div className="p-4 bg-background border rounded-lg">
            <div className="text-sm text-muted-foreground mb-1">Original</div>
            <div className="font-medium">{data.original}</div>
          </div>
          
          <div className="p-4 bg-accent-teal/5 border border-accent-teal/20 rounded-lg">
            <div className="text-sm text-muted-foreground mb-1">Translation</div>
            <div className="font-medium text-accent-teal">{data.translated}</div>
            <Badge variant="outline" className="mt-2">{data.formality}</Badge>
          </div>
        </div>
        
        {data.context && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <h4 className="font-medium mb-1">Context</h4>
            <p className="text-sm">{data.context}</p>
          </div>
        )}
        
        {data.alternatives && data.alternatives.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Alternative Translations</h4>
            <div className="space-y-2">
              {data.alternatives.map((alt, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="font-medium">{alt.text}</div>
                  <div className="text-sm text-muted-foreground">{alt.context}</div>
                  <Badge variant="secondary" className="mt-1 text-xs">{alt.usage}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {data.examples && data.examples.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Examples</h4>
            <div className="space-y-2">
              {data.examples.map((example, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="text-sm">{example.original}</div>
                  <div className="text-sm text-muted-foreground">→ {example.translated}</div>
                  {example.context && (
                    <div className="text-xs text-muted-foreground mt-1">{example.context}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Grammar Response Component
function GrammarRenderer({ response }: { response: Extract<AIResponse, { type: 'grammar' }> }) {
  const { data } = response;
  
  const difficultyColors = {
    beginner: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
    intermediate: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    advanced: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
  };
  
  // Check if this is a fallback response (no examples)
  const isFallback = (!data.examples || data.examples.length === 0) && data.explanation.length > 200;
  
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-accent-teal" />
            {data.concept}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge className={difficultyColors[data.difficulty]}>
              {data.difficulty}
            </Badge>
            {isFallback && (
              <Badge variant="outline" className="text-xs">
                detailed explanation
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isFallback && data.rule && (
          <div className="p-4 bg-accent-teal/5 border border-accent-teal/20 rounded-lg">
            <h4 className="font-medium mb-2">Rule</h4>
            <p className="text-sm font-medium">{data.rule}</p>
          </div>
        )}
        
        <div>
          <h4 className="font-medium mb-2">{isFallback ? 'Explanation' : 'Detailed Explanation'}</h4>
          {isFallback ? (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <div className="whitespace-pre-wrap text-sm leading-relaxed">{data.explanation}</div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed">{data.explanation}</p>
          )}
        </div>
        
        {data.examples && data.examples.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Examples</h4>
            <div className="space-y-3">
              {data.examples.map((example, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-green-600 font-medium">✓</span>
                    <span className="font-medium">{example.correct}</span>
                  </div>
                  
                  {example.incorrect && (
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-red-600 font-medium">✗</span>
                      <span className="line-through text-muted-foreground">{example.incorrect}</span>
                    </div>
                  )}
                  
                  <p className="text-sm text-muted-foreground">{example.explanation}</p>
                  
                  {example.translation && (
                    <p className="text-xs text-muted-foreground mt-1">→ {example.translation}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {data.exceptions && data.exceptions.length > 0 && (
          <div>
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              Exceptions
            </h4>
            <div className="space-y-2">
              {data.exceptions.map((exception, index) => (
                <div key={index} className="p-3 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <div className="font-medium text-sm">{exception.rule}</div>
                  <ul className="list-disc list-inside text-xs text-muted-foreground mt-1 space-y-1">
                    {exception.examples.map((ex, exIndex) => (
                      <li key={exIndex}>{ex}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {data.relatedConcepts && data.relatedConcepts.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Related Concepts</h4>
            <div className="flex flex-wrap gap-2">
              {data.relatedConcepts.map((concept, index) => (
                <Badge key={index} variant="outline">{concept}</Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Vocabulary Response Component
function VocabularyRenderer({ response }: { response: Extract<AIResponse, { type: 'vocabulary' }> }) {
  const { data } = response;
  
  const difficultyColors = {
    beginner: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
    intermediate: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    advanced: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-accent-teal" />
          {data.theme} Vocabulary
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {data.words.map((word, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="p-4 border rounded-lg"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-lg">{word.word}</h4>
                  <p className="text-muted-foreground">{word.translation}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={difficultyColors[word.difficulty]}>
                    {word.difficulty}
                  </Badge>
                  {word.gender && (
                    <Badge variant="outline" className="text-xs">
                      {word.gender}
                    </Badge>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="secondary" className="text-xs">
                  {word.partOfSpeech}
                </Badge>
                {word.pronunciation && (
                  <Button variant="ghost" size="sm" className="h-6 px-2">
                    <Volume2 className="h-3 w-3 mr-1" />
                    <span className="text-xs">{word.pronunciation}</span>
                  </Button>
                )}
              </div>
              
              {word.examples && word.examples.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-sm font-medium">Examples:</h5>
                  {word.examples.map((example, exIndex) => (
                    <div key={exIndex} className="text-sm p-2 bg-muted/50 rounded">
                      <div>{example.sentence}</div>
                      <div className="text-muted-foreground">→ {example.translation}</div>
                    </div>
                  ))}
                </div>
              )}
              
              {(word.synonyms?.length || word.antonyms?.length) && (
                <div className="flex gap-4 mt-3 text-xs">
                  {word.synonyms?.length && (
                    <div>
                      <span className="font-medium">Synonyms: </span>
                      <span className="text-muted-foreground">{word.synonyms.join(', ')}</span>
                    </div>
                  )}
                  {word.antonyms?.length && (
                    <div>
                      <span className="font-medium">Antonyms: </span>
                      <span className="text-muted-foreground">{word.antonyms.join(', ')}</span>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
        
        {data.culturalNotes && (
          <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Cultural Notes
            </h4>
            <p className="text-sm">{data.culturalNotes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Phrases Response Component
function PhrasesRenderer({ response }: { response: Extract<AIResponse, { type: 'phrases' }> }) {
  const { data } = response;
  
  const formalityColors = {
    formal: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
    informal: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
    neutral: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-accent-teal" />
          {data.category} Phrases
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3">
          {data.phrases.map((phrase, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="p-4 border rounded-lg"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="font-semibold">{phrase.phrase}</h4>
                  <p className="text-muted-foreground text-sm">{phrase.translation}</p>
                </div>
                <Badge className={formalityColors[phrase.formality]}>
                  {phrase.formality}
                </Badge>
              </div>
              
              {phrase.pronunciation && (
                <Button variant="ghost" size="sm" className="h-6 px-2 mb-2">
                  <Volume2 className="h-3 w-3 mr-1" />
                  <span className="text-xs">{phrase.pronunciation}</span>
                </Button>
              )}
              
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Context: </span>
                  <span className="text-muted-foreground">{phrase.context}</span>
                </div>
                <div>
                  <span className="font-medium">Usage: </span>
                  <span className="text-muted-foreground">{phrase.usage}</span>
                </div>
              </div>
              
              {phrase.alternatives && phrase.alternatives.length > 0 && (
                <div className="mt-2">
                  <span className="text-sm font-medium">Alternatives: </span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {phrase.alternatives.map((alt, altIndex) => (
                      <Badge key={altIndex} variant="outline" className="text-xs">
                        {alt}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
        
        {data.culturalTips && data.culturalTips.length > 0 && (
          <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Cultural Tips
            </h4>
            <ul className="space-y-1 text-sm">
              {data.culturalTips.map((tip, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-accent-teal mt-1">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {data.relatedCategories && data.relatedCategories.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Related Categories</h4>
            <div className="flex flex-wrap gap-2">
              {data.relatedCategories.map((category, index) => (
                <Badge key={index} variant="outline">{category}</Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Cultural Response Component
function CulturalRenderer({ response }: { response: Extract<AIResponse, { type: 'cultural' }> }) {
  const { data } = response;
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5 text-accent-teal" />
          {data.topic}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-relaxed">{data.description}</p>
        
        {data.keyPoints.length > 0 && (
          <div>
            <h4 className="font-medium mb-3">Key Points</h4>
            <div className="space-y-3">
              {data.keyPoints.map((point, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <h5 className="font-medium mb-1">{point.title}</h5>
                  <p className="text-sm text-muted-foreground">{point.description}</p>
                  {point.examples && point.examples.length > 0 && (
                    <ul className="list-disc list-inside text-xs text-muted-foreground mt-2 space-y-1">
                      {point.examples.map((example, exIndex) => (
                        <li key={exIndex}>{example}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
            <h4 className="font-medium mb-2 text-green-800 dark:text-green-400">Do's</h4>
            <ul className="space-y-1 text-sm">
              {data.doAndDonts.dos.map((item, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-green-600 mt-1">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg">
            <h4 className="font-medium mb-2 text-red-800 dark:text-red-400">Don'ts</h4>
            <ul className="space-y-1 text-sm">
              {data.doAndDonts.donts.map((item, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-red-600 mt-1">✗</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        {data.regionalDifferences && data.regionalDifferences.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Regional Differences</h4>
            <div className="space-y-2">
              {data.regionalDifferences.map((region, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <h5 className="font-medium">{region.region}</h5>
                  <ul className="list-disc list-inside text-sm text-muted-foreground mt-1 space-y-1">
                    {region.differences.map((diff, diffIndex) => (
                      <li key={diffIndex}>{diff}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {data.modernContext && (
          <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h4 className="font-medium mb-2">Modern Context</h4>
            <p className="text-sm">{data.modernContext}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Comparison Response Component
function ComparisonRenderer({ response }: { response: Extract<AIResponse, { type: 'comparison' }> }) {
  const { data } = response;
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5 text-accent-teal" />
          Word Comparison
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4">
          {data.items.map((item, index) => (
            <div key={index} className="p-4 border rounded-lg">
              <h4 className="font-semibold text-lg">{item.word}</h4>
              <p className="text-muted-foreground">{item.translation}</p>
              <p className="text-sm mt-2">{item.usage}</p>
              <div className="mt-2 space-y-1">
                {item.examples.map((example, exIndex) => (
                  <div key={exIndex} className="text-sm p-2 bg-muted/50 rounded">
                    {example}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        {data.mainDifferences.length > 0 && (
          <div>
            <h4 className="font-medium mb-3">Main Differences</h4>
            <div className="space-y-3">
              {data.mainDifferences.map((diff, index) => (
                <div key={index} className="p-4 bg-accent-teal/5 border border-accent-teal/20 rounded-lg">
                  <h5 className="font-medium mb-2">{diff.aspect}</h5>
                  <p className="text-sm mb-3">{diff.explanation}</p>
                  <div className="space-y-2">
                    {diff.examples.map((example, exIndex) => (
                      <div key={exIndex} className="text-sm p-2 border rounded">
                        <span className="font-medium">{example.word}:</span> {example.example}
                        <div className="text-muted-foreground text-xs">→ {example.translation}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {data.memoryTips && data.memoryTips.length > 0 && (
          <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <Lightbulb className="h-4 w-4" />
              Memory Tips
            </h4>
            <ul className="space-y-1 text-sm">
              {data.memoryTips.map((tip, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-accent-teal mt-1">💡</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {data.commonMistakes && data.commonMistakes.length > 0 && (
          <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Common Mistakes
            </h4>
            <ul className="space-y-1 text-sm">
              {data.commonMistakes.map((mistake, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-red-600 mt-1">⚠️</span>
                  <span>{mistake}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Error Response Component
function ErrorRenderer({ response }: { response: Extract<AIResponse, { type: 'error' }> }) {
  const { data } = response;
  
  return (
    <Card className="w-full border-red-200 dark:border-red-800">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="h-5 w-5 text-red-500" />
          <h4 className="font-medium text-red-800 dark:text-red-400">Error</h4>
        </div>
        <p className="text-sm text-red-700 dark:text-red-300">{data.message}</p>
        
        {data.suggestions && data.suggestions.length > 0 && (
          <div className="mt-3">
            <h5 className="font-medium text-sm mb-2">Suggestions:</h5>
            <ul className="space-y-1 text-sm">
              {data.suggestions.map((suggestion, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-accent-teal mt-1">•</span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Main Renderer Component
export function AIResponseRenderer({ response, className }: AIResponseRendererProps) {
  const containerProps = {
    className: `w-full ${className || ''}`,
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3 }
  };

  return (
    <motion.div {...containerProps}>
      {response.type === 'conjugation' && <ConjugationRenderer response={response} />}
      {response.type === 'translation' && <TranslationRenderer response={response} />}
      {response.type === 'grammar' && <GrammarRenderer response={response} />}
      {response.type === 'vocabulary' && <VocabularyRenderer response={response} />}
      {response.type === 'phrases' && <PhrasesRenderer response={response} />}
      {response.type === 'cultural' && <CulturalRenderer response={response} />}
      {response.type === 'comparison' && <ComparisonRenderer response={response} />}
      {response.type === 'error' && <ErrorRenderer response={response} />}
    </motion.div>
  );
}
