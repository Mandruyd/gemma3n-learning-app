'use client';

import { useState, useRef, useEffect } from 'react';
import { AIConversationExercise } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Send, Loader2, CheckCircle, Languages, Star, X, Trophy, Save } from 'lucide-react';
import { motion } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useSettingsStore } from '@/store/settings';
import { useAchievementsStore } from '@/store/achievements';
import { useUserProgressStore } from '@/store/user-progress';
import { getLanguageDisplayName } from '@/lib/language-utils';
import { contentAPIClient } from '@/lib/content-api-client';
import { createClient } from '@/lib/supabase/client';
import { useSavedContent } from '@/hooks/use-saved-content';
import { useConversationSaver } from '@/hooks/use-exercise-content-saver';
import { toast } from 'sonner';
import { getVocabularyTranslations, hasVocabularySupport } from '@/lib/vocabulary-translations';

interface AIConversationExerciseProps {
  exercise: AIConversationExercise;
  onComplete: (correct: boolean) => void;
  onSkip: () => void;
  isWordBankEnabled: boolean;
}

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  translation?: string; // English translation for AI messages
  contentId?: string; // Content ID for TTS
}


export default function AIConversationExerciseComponent({
  exercise,
  onComplete,
  onSkip,
  isWordBankEnabled
}: AIConversationExerciseProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationComplete, setConversationComplete] = useState(false);
  const [feedback, setFeedback] = useState<string>('');
  const [showTranslations, setShowTranslations] = useState<{ [key: number]: boolean }>({});
  const [rating, setRating] = useState(0);
  const [aiIsTyping, setAiIsTyping] = useState(false);
  const [xpReward, setXpReward] = useState(0);
  const [messageCount, setMessageCount] = useState(0);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  
  // Hook for saved content
  const { saveConversation, isSaved, isSaving } = useConversationSaver();
  
  // Get settings and achievements
  const { 
    aiProvider,
    difficulty,
    autoTranslate,
    showTypingIndicator,
    vocabularyConstraints: useVocabConstraints
  } = useSettingsStore();
  const { incrementConversations, updateStreak } = useAchievementsStore();

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, aiIsTyping]);

  // Auto-translate effect
  useEffect(() => {
    if (autoTranslate) {
      const newShowTranslations: { [key: number]: boolean } = {};
      messages.forEach((_, index) => {
        newShowTranslations[index] = true;
      });
      setShowTranslations(newShowTranslations);
    }
  }, [messages, autoTranslate]);

  // Update streak when component mounts
  useEffect(() => {
    updateStreak();
  }, [updateStreak]);

  const handleSendMessage = async () => {
    if (!userInput.trim() || isLoading) return;

    const userMessage = userInput.trim();
    setUserInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);
    
    // Show typing indicator if enabled
    if (showTypingIndicator) {
      setAiIsTyping(true);
    }

    try {
      // Prepare vocabulary constraints instruction based on settings
      const shouldUseConstraints = useVocabConstraints && exercise.vocabularyConstraints && exercise.vocabularyConstraints.length > 0;
      const vocabularyInstruction = shouldUseConstraints
        ? `VOCABULARY: From this list, ONLY use words appropriate for YOUR ROLE: ${exercise.vocabularyConstraints!.join(', ')}. Do not use all words - only those that make sense for your character.`
        : '';
        
      // Adjust difficulty
      const difficultyInstructions = {
        beginner: 'Use simple sentences and basic vocabulary. Speak slowly and clearly.',
        intermediate: 'Use moderate complexity in your responses. Mix simple and compound sentences.',
        advanced: 'Speak naturally with full vocabulary and complex sentence structures.'
      };

      // Generate AI response
      const conversationHistory = messages
        .filter(m => m.role !== 'system')
        .map(m => ({
          role: m.role as 'user' | 'assistant',
          content: m.content
        }));

      conversationHistory.push({ role: 'user', content: userMessage });

      // Build the system prompt using aiContext if available
      const systemPrompt = exercise.aiContext 
        ? `${exercise.aiContext}

${vocabularyInstruction}

RESPONSE FORMAT RULES:
1. Stay in character for your role at all times
2. Respond naturally in ${getLanguageDisplayName(exercise.targetLanguage)}
3. Keep responses under 50 words
4. Provide your response in ${getLanguageDisplayName(exercise.targetLanguage)} ONLY
5. NEVER include translations, English text, or explanations in parentheses
6. NEVER add "(meaning...)" or any translation after your response
7. Respond as if you're speaking to a native speaker - no translations needed

${difficultyInstructions[difficulty] || ''}

CRITICAL: You must respond ONLY as the character described in your role. Never switch perspectives or speak as another character. NEVER include any English translations or explanations.`
        : `You are a native ${getLanguageDisplayName(exercise.targetLanguage)} speaker having a natural conversation. 
${exercise.context}

${vocabularyInstruction}

RULES:
1. Respond naturally in ${getLanguageDisplayName(exercise.targetLanguage)}
2. Use vocabulary words in natural sentences
3. Keep responses under 50 words
4. Provide your response in ${getLanguageDisplayName(exercise.targetLanguage)} ONLY
5. NEVER include translations, English text, or explanations in parentheses
6. NEVER add "(meaning...)" or any translation after your response
7. Respond as if you're speaking to a native speaker - no translations needed

${difficultyInstructions[difficulty] || ''}`;

      // Create a placeholder for the streaming message
      const messageIndex = messages.length + 1; // Account for the user message we just added
      let streamedText = '';
      let isFirstChunk = true;

      // Call the streaming endpoint
      const response = await fetch('/api/ai/chat-stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          system: systemPrompt,
          messages: conversationHistory,
          provider: aiProvider
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate AI response');
      }

      // Add empty assistant message that we'll update with streaming content
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: '',
        translation: undefined,
        contentId: undefined
      }]);

      // Hide typing indicator once streaming starts
      if (isFirstChunk) {
        setAiIsTyping(false);
        isFirstChunk = false;
      }

      // Process the stream
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          streamedText += chunk;

          // Update the message with the accumulated text
          setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            if (lastMessage && lastMessage.role === 'assistant') {
              lastMessage.content = streamedText;
            }
            return newMessages;
          });
        }
      }

      // After streaming is complete, store the content and generate translation
      let englishText = '';
      let contentId: string | undefined;
      
      try {
        // Get current user for content storage
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        
        // Store the AI response in content storage
        contentId = await contentAPIClient.storeContent({
          type: 'conversation',
          text: streamedText,
          language: exercise.targetLanguage,
          userId: user?.id,
          metadata: {
            exerciseType: 'ai-conversation',
            context: exercise.context
          },
          ttl: 3600 // 1 hour TTL
        });
        
        // Generate translation using structured output
        const translationResponse = await fetch('/api/ai/translate-structured', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: streamedText,
            sourceLanguage: getLanguageDisplayName(exercise.targetLanguage)
          }),
        });

        if (translationResponse.ok) {
          const translationData = await translationResponse.json();
          englishText = translationData.translation;
        }
      } catch (error) {
        console.error('Error storing content or generating translation:', error);
        englishText = 'Translation unavailable';
      }

      // Update the message with the translation and contentId
      setMessages(prev => {
        const newMessages = [...prev];
        const lastMessage = newMessages[newMessages.length - 1];
        if (lastMessage && lastMessage.role === 'assistant') {
          lastMessage.translation = englishText;
          lastMessage.contentId = contentId;
        }
        return newMessages;
      });
      
      // Increment message count
      setMessageCount(prev => prev + 1);

      // Check if conversation meets requirements
      const userMessages = messages.filter(m => m.role === 'user').map(m => m.content).join(' ') + ' ' + userMessage;
      const wordCount = userMessages.split(/\s+/).length;
      
      if (wordCount >= exercise.minResponseLength) {
        await evaluateConversation(userMessages);
      }
    } catch (error) {
      console.error('Error generating AI response:', error);
      setAiIsTyping(false);
      // Use a generic error message
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error. Please try again.'
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const evaluateConversation = async (userMessages: string) => {
    try {
      const evaluationResponse = await fetch('/api/ai/evaluate-conversation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userMessages,
          context: exercise.context,
          expectedTopics: exercise.expectedTopics,
          messageCount,
          targetLanguage: exercise.targetLanguage,
          model: aiProvider === 'ollama' ? 'gemma3n:e4b' : undefined
        }),
      });

      if (!evaluationResponse.ok) {
        throw new Error('Failed to evaluate conversation');
      }

      const { feedback, xp } = await evaluationResponse.json();
      
      setFeedback(feedback);
      setXpReward(xp);
      setConversationComplete(true);
    } catch (error) {
      console.error('Error evaluating conversation:', error);
      setFeedback("Good job completing the conversation!");
      setXpReward(20); // Default XP
      setConversationComplete(true);
    }
  };

  const handleEndConversation = async () => {
    const userMessages = messages.filter(m => m.role === 'user').map(m => m.content).join(' ');
    if (userMessages.trim()) {
      await evaluateConversation(userMessages);
    } else {
      setFeedback("Try to have a longer conversation next time!");
      setXpReward(5);
      setConversationComplete(true);
    }
  };

  const handleSaveConversation = async () => {
    if (isSaving || messages.length === 0) return;

    await saveConversation({
      title: exercise.title,
      messages,
      context: exercise.context,
      expectedTopics: exercise.expectedTopics,
      vocabularyConstraints: exercise.vocabularyConstraints,
      targetLanguage: exercise.targetLanguage,
      feedback,
      rating,
      xpEarned: xpReward,
      messageCount,
      difficulty
    });
  };

  const handleComplete = () => {
    // Track achievements
    const wasPerfect = rating >= 4;
    incrementConversations(wasPerfect);
    
    // Award XP
    const userProgress = useUserProgressStore.getState();
    userProgress.addXP(xpReward, 'lesson');
    
    // Check for special time-based achievements
    const currentHour = new Date().getHours();
    if (currentHour >= 0 && currentHour < 6) {
      // Early bird achievement
      const achievements = useAchievementsStore.getState().achievements;
      const earlyBird = achievements.find(a => a.id === 'early-bird');
      if (earlyBird && !earlyBird.unlocked) {
        useAchievementsStore.getState().unlockAchievement('early-bird');
      }
    } else if (currentHour >= 0 && currentHour < 4) {
      // Night owl achievement
      const achievements = useAchievementsStore.getState().achievements;
      const nightOwl = achievements.find(a => a.id === 'night-owl');
      if (nightOwl && !nightOwl.unlocked) {
        useAchievementsStore.getState().unlockAchievement('night-owl');
      }
    }
    
    onComplete(true); // AI conversations are always marked as successful if completed
  };

  // Helper to render text with hover tooltips for translations
  const renderTextWithTooltips = (text: string) => {
    // Get vocabulary translations for the current language
    const vocabularyTranslations = getVocabularyTranslations(exercise.targetLanguage);
    
    // If no vocabulary support for this language, just return the text
    if (!hasVocabularySupport(exercise.targetLanguage)) {
      return text;
    }
    
    // Split text into words while preserving punctuation
    const words = text.split(/(\s+|[,.!?;:])/);
    
    return words.map((word, index) => {
      // Skip whitespace and punctuation
      if (/^\s*$/.test(word) || /^[,.!?;:]+$/.test(word)) {
        return <span key={index}>{word}</span>;
      }
      
      // Clean word for lookup (remove punctuation)
      const cleanWord = word.toLowerCase().replace(/[,.!?;:]/g, '');
      const translation = vocabularyTranslations[cleanWord];
      
      // Check if this word is in vocabulary constraints (should be highlighted)
      const isVocabularyWord = exercise.vocabularyConstraints?.some(
        constraint => constraint.toLowerCase() === cleanWord
      );
      
      if (translation) {
        return (
          <Tooltip key={index}>
            <TooltipTrigger asChild>
              <span className={`cursor-help underline decoration-dotted ${
                isVocabularyWord ? 'font-semibold text-primary' : ''
              }`}>
                {word}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">{translation}</p>
            </TooltipContent>
          </Tooltip>
        );
      }
      
      // If no translation but is vocabulary word, still highlight
      if (isVocabularyWord) {
        return (
          <span key={index} className="font-semibold text-primary">
            {word}
          </span>
        );
      }
      
      return <span key={index}>{word}</span>;
    });
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardContent className="p-4 sm:pt-6">
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 text-primary flex-shrink-0" />
          <h3 className="text-base sm:text-lg font-semibold">
            {exercise.title || exercise.question}
          </h3>
        </div>

        <div className="bg-muted/50 rounded-lg p-3 sm:p-4 mb-3 sm:mb-4">
          <p className="text-xs sm:text-sm">{exercise.context}</p>
        </div>

        <div className="space-y-2 mb-3 sm:mb-4">
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            <span className="text-xs sm:text-sm text-muted-foreground">Expected topics:</span>
            {exercise.expectedTopics.map((topic, index) => (
              <Badge key={index} variant="outline" className="text-[10px] sm:text-xs py-0 px-1.5 sm:px-2">
                {topic}
              </Badge>
            ))}
          </div>
          
          {exercise.vocabularyConstraints && exercise.vocabularyConstraints.length > 0 && (
            <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-2">
              <span className="text-xs sm:text-sm text-muted-foreground">Available vocabulary:</span>
              {exercise.vocabularyConstraints.map((word, index) => (
                <Badge key={index} variant="secondary" className="text-[10px] sm:text-xs py-0 px-1.5 sm:px-2">
                  {word}
                </Badge>
              ))}
            </div>
          )}
          
          <p className="text-[10px] sm:text-xs text-muted-foreground">
            Minimum {exercise.minResponseLength} words required in your responses
          </p>
        </div>

        {/* Chat messages */}
        <div ref={chatContainerRef} className="border rounded-lg p-3 sm:p-4 h-48 sm:h-64 overflow-y-auto mb-3 sm:mb-4 space-y-2 sm:space-y-3">
          <TooltipProvider>
            {messages.filter(m => m.role !== 'system').map((message, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                  <div className={`max-w-[85%] sm:max-w-[80%] ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
                    <div className={`flex items-start gap-2 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      <div className={`rounded-lg px-3 sm:px-4 py-1.5 sm:py-2 flex-1 ${
                        message.role === 'user' 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-muted'
                      }`}>
                        <p className="text-xs sm:text-sm">
                          {message.role === 'assistant' 
                            ? renderTextWithTooltips(message.content)
                            : message.content
                          }
                        </p>
                      </div>
                    </div>
                    
                    {/* Translation button and text for AI messages */}
                    {message.role === 'assistant' && message.translation && (
                      <div className="mt-1">
                        <button
                          onClick={() => setShowTranslations(prev => ({ 
                            ...prev, 
                            [index]: !prev[index] 
                          }))}
                          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                        >
                          <Languages className="h-3 w-3" />
                          {showTranslations[index] ? 'Hide' : 'Show'} translation
                        </button>
                        {showTranslations[index] && (
                          <p className="text-xs text-muted-foreground mt-1 italic">
                            {message.translation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
              </motion.div>
            ))}
          </TooltipProvider>
          {aiIsTyping && showTypingIndicator && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="bg-muted rounded-lg px-4 py-2 flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span className="text-sm text-muted-foreground italic">
                  Typing...
                </span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Feedback section */}
        {conversationComplete && feedback && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mb-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <p className="font-medium text-green-700 dark:text-green-400">Conversation Complete!</p>
            </div>
            <p className="text-sm text-muted-foreground">{feedback}</p>
            
            {/* XP Reward Display */}
            {xpReward > 0 && (
              <div className="flex items-center gap-2 mt-3">
                <Trophy className="h-5 w-5 text-yellow-500" />
                <span className="font-semibold text-yellow-600 dark:text-yellow-400">
                  +{xpReward} XP earned!
                </span>
              </div>
            )}
            
            {/* Rating system */}
            <div className="mt-4 pt-4 border-t border-green-500/20">
              <p className="text-sm font-medium mb-2">Rate this conversation:</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <motion.button
                    key={star}
                    onClick={() => setRating(star)}
                    whileHover={{ scale: 1.2 }}
                    whileTap={{ scale: 0.9 }}
                    className={`text-2xl transition-colors ${
                      rating >= star 
                        ? 'text-yellow-500' 
                        : 'text-gray-300 hover:text-yellow-400'
                    }`}
                  >
                    <Star 
                      className="h-6 w-6" 
                      fill={rating >= star ? 'currentColor' : 'none'}
                    />
                  </motion.button>
                ))}
                {rating > 0 && (
                  <span className="ml-2 text-sm text-muted-foreground">
                    {rating === 5 ? 'Excellent!' : 
                     rating === 4 ? 'Great!' : 
                     rating === 3 ? 'Good' : 
                     rating === 2 ? 'Okay' : 'Needs work'}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Input section */}
        {!conversationComplete && (
          <div className="flex gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={`Type in ${getLanguageDisplayName(exercise.targetLanguage)}...`}
              className="flex-1 px-3 py-2 border rounded-md bg-background"
              disabled={isLoading}
            />
            <Button 
              onClick={handleSendMessage} 
              disabled={!userInput.trim() || isLoading}
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex justify-between mt-6">
          <Button onClick={onSkip} variant="ghost">
            Skip
          </Button>
          <div className="flex gap-2">
            {!conversationComplete && messages.length > 0 && (
              <Button 
                onClick={handleEndConversation} 
                variant="outline"
                className="gap-2"
              >
                <X className="h-4 w-4" />
                End Conversation
              </Button>
            )}
            {conversationComplete && (
              <>
                <Button 
                  onClick={handleSaveConversation} 
                  variant="outline"
                  disabled={isSaving}
                  className="gap-2"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Conversation
                </Button>
                <Button onClick={handleComplete} className="gap-2">
                  Continue
                  {xpReward > 0 && (
                    <Badge variant="secondary" className="ml-1">
                      +{xpReward} XP
                    </Badge>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
