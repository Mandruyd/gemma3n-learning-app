'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { MessageCircle, Send, X, Minimize2, Bot, Loader2, ChevronRight, GripVertical, Sparkles, Save, History, Calendar, MessageSquare, Trash2, Plus, MoreVertical, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserProgressStore } from '@/store/user-progress';
import { useSettingsStore } from '@/store/settings';
import { getLanguageDisplayName } from '@/lib/language-utils';
import { useRouter } from 'next/navigation';
import { useSavedContent } from '@/hooks/use-saved-content';
import { toast } from 'sonner';
import { ConjugationTable, ConjugationResult } from '@/components/ui/conjugation-table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CONTENT_TYPES, type AssistantChatContent, type AssistantChatMetadata, type SavedContent } from '@/types/saved-content';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: NavigationAction[];
  timestamp?: Date;
}

interface NavigationAction {
  label: string;
  href: string;
  description?: string;
}

export default function AIAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 380, height: 500 });
  const [isResizing, setIsResizing] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [chatTitle, setChatTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSavedChatsOpen, setIsSavedChatsOpen] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();
  
  const { selectedLanguage } = useUserProgressStore();
  const { autoSaveChats, aiProvider, selectedModel } = useSettingsStore();
  const { saveContent, savedContent, isLoading: isLoadingSavedContent, fetchSavedContent, deleteContent, updateContent } = useSavedContent();

  // Quick suggestions based on context
  const getQuickSuggestions = () => {
    if (messages.length === 0) {
      return [
        `How do I say "thank you" in ${getLanguageDisplayName(selectedLanguage)}?`,
        "What exercises can I practice?",
        "Show me my progress"
      ];
    }
    
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.content.toLowerCase().includes('hello')) {
      return [
        `How do I say "goodbye"?`,
        `Common greetings in ${getLanguageDisplayName(selectedLanguage)}`,
        "Practice conversations"
      ];
    }
    
    return [
      `Translate a phrase`,
      `Grammar tips`,
      `What can I learn next?`
    ];
  };

  // Additional actions for the expanded view
  const getAdditionalActions = () => {
    return [
      {
        label: "Grammar Reference",
        action: () => handleNavigate('/reference/grammar-reference'),
        description: "Browse grammar rules and examples"
      },
      {
        label: "Quick Reference Cards",
        action: () => handleNavigate('/reference/reference-cards'),
        description: "Printable study cards"
      },
      {
        label: "Verb Conjugations",
        action: () => handleNavigate('/reference/verb-conjugations'),
        description: "Master verb forms"
      },
      {
        label: "Common Phrases",
        action: () => {
          setUserInput(`Show me common phrases in ${getLanguageDisplayName(selectedLanguage)}`);
          setTimeout(() => handleSendMessage(), 100);
        },
        description: "Essential everyday expressions"
      },
      {
        label: "Pronunciation Guide",
        action: () => {
          setUserInput(`How do I improve my ${getLanguageDisplayName(selectedLanguage)} pronunciation?`);
          setTimeout(() => handleSendMessage(), 100);
        },
        description: "Tips for better pronunciation"
      },
      {
        label: "Learning Resources",
        action: () => handleNavigate('/reference'),
        description: "Browse all study materials"
      }
    ];
  };

  // Format timestamp
  const formatTimestamp = (date?: Date) => {
    if (!date) return '';
    const msgDate = new Date(date);
    const now = new Date();
    const diff = now.getTime() - msgDate.getTime();
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    
    return msgDate.toLocaleDateString();
  };

  // Parse conjugation content from AI response
  const parseConjugationContent = (content: string): ConjugationResult | null => {
    try {
      // Look for conjugation patterns in the content
      if (!content.toLowerCase().includes('coniugazione') && 
          !content.toLowerCase().includes('conjugation') && 
          !content.toLowerCase().includes('presente') &&
          !content.toLowerCase().includes('indicativo')) {
        return null;
      }

      // Extract verb name from title
      const verbMatch = content.match(/(?:del verbo|verb)\s*["']([^"']+)["']|(?:del verbo|verb)\s+(\w+)/i);
      const verb = verbMatch ? (verbMatch[1] || verbMatch[2]) : "essere";
      
      const title = `${verb} - Present Indicative`;

      // Parse the conjugation lines
      const lines = content.split('\n').filter(line => line.trim());
      const rows: { pronoun: string; conjugation: string; example: string; translation: string; }[] = [];

      for (const line of lines) {
        // Handle format: "io sono (I am)"
        let match = line.match(/^(io|tu|lui\/lei\/Lei|noi|voi|loro)\s+(\w+)\s*\(([^)]+)\)/i);
        
        if (match) {
          const pronoun = match[1];
          const conjugation = match[2];
          const translationPart = match[3];
          
          // Clean up the translation and extract the English part
          const englishMatch = translationPart.match(/([^-]+)(?:\s*-\s*(.+))?/);
          const translation = englishMatch ? englishMatch[1].trim() : translationPart;
          const note = englishMatch && englishMatch[2] ? englishMatch[2].trim() : '';
          
          // Create example with the full phrase
          const example = `${pronoun} ${conjugation}`;
          const fullTranslation = note ? `${translation} (${note})` : translation;
          
          rows.push({
            pronoun: pronoun,
            conjugation: conjugation,
            example: example,
            translation: fullTranslation
          });
        }
      }

      // If no structured rows found, try to detect the content anyway and create basic rows
      if (rows.length === 0 && content.toLowerCase().includes('io sono')) {
        // Fallback for the format shown in screenshot
        const basicRows = [
          { pronoun: 'io', conjugation: 'sono', example: 'io sono', translation: 'I am' },
          { pronoun: 'tu', conjugation: 'sei', example: 'tu sei', translation: 'you are (informal)' },
          { pronoun: 'lui/lei/Lei', conjugation: 'è', example: 'lui/lei è', translation: 'he/she/you are (formal)' },
          { pronoun: 'noi', conjugation: 'siamo', example: 'noi siamo', translation: 'we are' },
          { pronoun: 'voi', conjugation: 'siete', example: 'voi siete', translation: 'you are (plural)' },
          { pronoun: 'loro', conjugation: 'sono', example: 'loro sono', translation: 'they are' }
        ];
        
        // Only use fallback if the content actually mentions these conjugations
        if (content.includes('io sono') || content.includes('tu sei')) {
          return {
            title: `${verb} - Present Indicative`,
            rows: basicRows,
            notes: "This is a basic conjugation pattern."
          };
        }
      }

      if (rows.length === 0) {
        return null;
      }

      // Extract notes if any
      const notesMatch = content.match(/(?:Note|Nota|There are many more):\s*(.*?)(?:\n|$)/i);
      const notes = notesMatch ? notesMatch[1].trim() : "";

      return {
        title,
        rows,
        notes
      };
    } catch (error) {
      console.error("Failed to parse conjugation content:", error);
      return null;
    }
  };

  // Enhanced content renderer for different types of AI responses
  const renderMessageContent = (content: string) => {
    // Try to parse as conjugation first
    const conjugationData = parseConjugationContent(content);
    if (conjugationData) {
      return (
        <div className="space-y-2 max-w-full">
          <ConjugationTable data={conjugationData} />
        </div>
      );
    }

    // Default rendering for plain text
    return <p className="text-sm whitespace-pre-wrap leading-relaxed">{content}</p>;
  };

  // Load messages and dimensions from localStorage on mount
  useEffect(() => {
    const savedMessages = localStorage.getItem('assistantMessages');
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        setMessages(parsed);
      } catch (e) {
        console.error('Failed to load assistant messages:', e);
      }
    }
    
    const savedState = localStorage.getItem('assistantState');
    if (savedState) {
      try {
        const { isOpen: savedIsOpen, isMinimized: savedIsMinimized, dimensions: savedDimensions } = JSON.parse(savedState);
        setIsOpen(savedIsOpen);
        setIsMinimized(savedIsMinimized);
        if (savedDimensions) {
          setDimensions(savedDimensions);
        }
      } catch (e) {
        console.error('Failed to load assistant state:', e);
      }
    }

    // Check if we're on mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  // Save messages to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('assistantMessages', JSON.stringify(messages));
    }
  }, [messages]);

  // Save state to localStorage
  useEffect(() => {
    localStorage.setItem('assistantState', JSON.stringify({ isOpen, isMinimized, dimensions }));
  }, [isOpen, isMinimized, dimensions]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when opening
  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized]);

  const handleSendMessage = async () => {
    if (!userInput.trim() || isLoading) return;

    const newUserMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userInput.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newUserMessage]);
    setUserInput('');
    setIsLoading(true);
    setIsTyping(true);

    try {
      // Create a placeholder for the streaming message
      const assistantMessageId = (Date.now() + 1).toString();

      // Call the assistant API endpoint
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: newUserMessage.content,
          selectedLanguage,
          conversationHistory: messages.slice(-6), // Last 6 messages for context
          provider: aiProvider, // Use the selected AI provider from settings
          customModel: selectedModel // Use the selected model from settings
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get assistant response');
      }

      // Add empty assistant message
      setMessages(prev => [...prev, {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        actions: [],
        timestamp: new Date()
      }]);

      setIsTyping(false);

      // Process the stream
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = '';
      let pendingActions: NavigationAction[] = [];

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6).trim();
              
              if (data === '[DONE]') {
                // Streaming is complete
                break;
              }

              try {
                const parsed = JSON.parse(data);
                
                if (parsed.type === 'text' && parsed.content) {
                  accumulatedContent += parsed.content;
                  
                  // Update the message with accumulated text
                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage && lastMessage.id === assistantMessageId) {
                      lastMessage.content = accumulatedContent;
                    }
                    return newMessages;
                  });
                } else if (parsed.type === 'actions' && parsed.actions) {
                  pendingActions = parsed.actions;
                }
              } catch (e) {
                // Skip invalid JSON chunks
                console.debug('Skipping invalid JSON chunk:', data);
              }
            }
          }
        }

        // Apply actions after streaming is complete
        if (pendingActions.length > 0) {
          setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            if (lastMessage && lastMessage.id === assistantMessageId) {
              lastMessage.actions = pendingActions;
            }
            return newMessages;
          });
        }
      }
    } catch (error) {
      console.error('Error getting assistant response:', error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.'
      }]);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  };

  const handleNavigate = (href: string) => {
    router.push(href);
    setIsOpen(false);
  };

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem('assistantMessages');
    setCurrentChatId(null); // Reset current chat ID when clearing
  };

  // Auto-save is now controlled by settings

  // Generate title from first message
  const generateChatTitle = (msgs: Message[]) => {
    if (msgs.length === 0) return 'Empty Chat';
    
    const firstUserMessage = msgs.find(m => m.role === 'user');
    if (!firstUserMessage) return 'Chat';
    
    const truncated = firstUserMessage.content.substring(0, 50);
    const title = truncated + (firstUserMessage.content.length > 50 ? '...' : '');
    const timestamp = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
    
    return `${title} - ${timestamp}`;
  };

  // Auto-save chat
  const autoSaveChat = async () => {
    if (!autoSaveChats || messages.length === 0 || isAutoSaving) return;

    // Clear any existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    // Debounce the auto-save by 1 second
    autoSaveTimeoutRef.current = setTimeout(async () => {
      setIsAutoSaving(true);

      try {
        // Extract topics
        const topics = new Set<string>();
        messages.forEach(msg => {
          if (msg.content.toLowerCase().includes('translate')) topics.add('translation');
          if (msg.content.toLowerCase().includes('grammar')) topics.add('grammar');
          if (msg.content.toLowerCase().includes('hello') || msg.content.toLowerCase().includes('greet')) topics.add('greetings');
          if (msg.content.toLowerCase().includes('learn')) topics.add('learning');
        });

        const content: AssistantChatContent = {
          messages: messages.map(msg => ({
            ...msg,
            timestamp: msg.timestamp || new Date()
          })),
          language: selectedLanguage,
          lastMessage: messages[messages.length - 1].content.substring(0, 100) + '...',
          topics: Array.from(topics)
        };

        const metadata: AssistantChatMetadata = {
          language: selectedLanguage,
          messageCount: messages.length,
          hasNavigationActions: messages.some(msg => msg.actions && msg.actions.length > 0),
          topics: Array.from(topics)
        };

        if (currentChatId) {
          // Update existing chat
          await updateContent(currentChatId, {
            content,
            metadata,
            tags: Array.from(topics),
            updatedAt: new Date().toISOString()
          });
        } else {
          // Create new chat
          const result = await saveContent(
            CONTENT_TYPES.ASSISTANT_CHAT,
            generateChatTitle(messages),
            content,
            metadata,
            Array.from(topics)
          );
          
          // Store the new chat ID
          if (result && result.id) {
            setCurrentChatId(result.id);
          }
        }
      } catch (error) {
        console.error('Auto-save failed:', error);
      } finally {
        setIsAutoSaving(false);
      }
    }, 1000);
  };

  // Trigger auto-save when messages change
  useEffect(() => {
    if (autoSaveChats && messages.length > 0) {
      autoSaveChat();
    }
  }, [messages, autoSaveChats]);

  // Save chat to database
  const handleSaveChat = async () => {
    if (!chatTitle.trim()) {
      toast.error('Please enter a title for the chat');
      return;
    }

    if (messages.length === 0) {
      toast.error('No messages to save');
      return;
    }

    setIsSaving(true);

    try {
      // Extract topics from the conversation
      const topics = new Set<string>();
      messages.forEach(msg => {
        if (msg.content.toLowerCase().includes('translate')) topics.add('translation');
        if (msg.content.toLowerCase().includes('grammar')) topics.add('grammar');
        if (msg.content.toLowerCase().includes('hello') || msg.content.toLowerCase().includes('greet')) topics.add('greetings');
        if (msg.content.toLowerCase().includes('learn')) topics.add('learning');
      });

      const content: AssistantChatContent = {
        messages: messages.map(msg => ({
          ...msg,
          timestamp: msg.timestamp || new Date()
        })),
        language: selectedLanguage,
        lastMessage: messages[messages.length - 1].content.substring(0, 100) + '...',
        topics: Array.from(topics)
      };

      const metadata: AssistantChatMetadata = {
        language: selectedLanguage,
        messageCount: messages.length,
        hasNavigationActions: messages.some(msg => msg.actions && msg.actions.length > 0),
        topics: Array.from(topics)
      };

      await saveContent(
        CONTENT_TYPES.ASSISTANT_CHAT,
        chatTitle,
        content,
        metadata,
        Array.from(topics)
      );

      toast.success('Chat saved successfully!');
      handleDialogClose(false);
    } catch (error) {
      console.error('Error saving chat:', error);
      toast.error('Failed to save chat');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle resize
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = dimensions.width;
    const startHeight = dimensions.height;
    
    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = startWidth - (e.clientX - startX);
      const newHeight = startHeight - (e.clientY - startY);
      
      setDimensions({
        width: Math.max(300, Math.min(600, newWidth)),
        height: Math.max(400, Math.min(800, newHeight))
      });
    };
    
    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Load saved chats
  const handleOpenSavedChats = async () => {
    setIsSavedChatsOpen(true);
    setIsLoadingChats(true);
    try {
      await fetchSavedContent(CONTENT_TYPES.ASSISTANT_CHAT);
    } catch (error) {
      console.error('Error loading saved chats:', error);
      toast.error('Failed to load saved chats');
    } finally {
      setIsLoadingChats(false);
    }
  };

  // Handle sheet close with cleanup
  const handleSheetClose = (open: boolean) => {
    if (!open) {
      // Small delay to ensure animations complete
      setTimeout(() => {
        setIsSavedChatsOpen(false);
      }, 50);
    } else {
      setIsSavedChatsOpen(true);
    }
  };

  // Handle dialog close with cleanup
  const handleDialogClose = (open: boolean) => {
    if (!open) {
      // Small delay to ensure animations complete
      setTimeout(() => {
        setIsSaveDialogOpen(false);
        setChatTitle('');
      }, 50);
    } else {
      setIsSaveDialogOpen(true);
    }
  };

  // Load a saved chat
  const handleLoadChat = (savedChat: SavedContent) => {
    const content = savedChat.content as AssistantChatContent;
    setMessages(content.messages.map(msg => ({
      ...msg,
      timestamp: msg.timestamp ? new Date(msg.timestamp) : undefined
    })));
    handleSheetClose(false);
    toast.success(`Loaded chat: ${savedChat.title}`);
  };

  // Delete a saved chat
  const handleDeleteChat = async (chatId: string) => {
    try {
      await deleteContent(chatId);
      toast.success('Chat deleted successfully');
    } catch (error) {
      console.error('Error deleting chat:', error);
      toast.error('Failed to delete chat');
    }
  };

  // Filter saved chats based on search query
  const assistantChats = savedContent
    .filter(item => item.contentType === CONTENT_TYPES.ASSISTANT_CHAT)
    .filter(chat => {
      if (!searchQuery.trim()) return true;
      
      const content = chat.content as AssistantChatContent;
      const query = searchQuery.toLowerCase();
      
      // Search in title
      if (chat.title.toLowerCase().includes(query)) return true;
      
      // Search in last message
      if (content.lastMessage && content.lastMessage.toLowerCase().includes(query)) return true;
      
      // Search in topics
      if (content.topics && content.topics.some(topic => topic.toLowerCase().includes(query))) return true;
      
      // Search in all messages
      if (content.messages && content.messages.some(msg => msg.content.toLowerCase().includes(query))) return true;
      
      return false;
    });

  return (
    <>
      {/* Floating Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-6 right-6 z-40 pointer-events-none"
          >
            <Button
              onClick={() => setIsOpen(true)}
              size="icon"
              className="h-14 w-14 rounded-full shadow-lg shadow-accent-teal/25 hover:shadow-xl hover:shadow-accent-teal/30 transition-all bg-accent-teal/10 hover:bg-accent-teal/20 text-accent-teal border-2 border-accent-teal/20 pointer-events-auto"
            >
              <Bot className="h-7 w-7" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      {isMobile && (
        <Drawer open={isOpen} onOpenChange={setIsOpen}>
          <DrawerContent className="max-h-[95vh] flex flex-col">
            <DrawerHeader className="pb-2 border-b flex-shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-xl bg-accent-teal flex items-center justify-center">
                    <Bot className="h-5 w-5 text-white" />
                  </div>
                  <DrawerTitle className="text-lg font-semibold tracking-tight">LearningAPP AI</DrawerTitle>
                </div>
                <div className="flex items-center gap-1">
                  {autoSaveChats && (
                    <div className="text-xs text-muted-foreground px-2">
                      Auto-save
                    </div>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="min-h-[44px] min-w-[44px] sm:h-9 sm:w-9 rounded-full hover:bg-accent-teal/10">
                        <MoreVertical className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={clearChat} className="cursor-pointer" disabled={messages.length === 0}>
                        <Plus className="h-4 w-4 mr-2" />
                        New Chat
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setIsSaveDialogOpen(true)} className="cursor-pointer" disabled={messages.length === 0}>
                        <Save className="h-4 w-4 mr-2" />
                        Save Chat
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleOpenSavedChats} className="cursor-pointer">
                        <History className="h-4 w-4 mr-2" />
                        View Saved Chats
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={clearChat} className="cursor-pointer text-destructive focus:text-destructive" disabled={messages.length === 0}>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Clear Conversation
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </DrawerHeader>

            {/* Mobile Chat Content */}
            <div className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-3">
                {messages.length === 0 && (
                  <div className="text-center py-8">
                    <div className="h-16 w-16 mx-auto mb-4 rounded-2xl bg-accent-teal/10 flex items-center justify-center">
                      <Bot className="h-10 w-10 text-accent-teal" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">Hi! I'm your AI 👋</h3>
                    <p className="text-sm text-muted-foreground mb-6">Your personal {getLanguageDisplayName(selectedLanguage)} learning assistant.</p>
                    
                    {/* Quick Start Buttons for Mobile */}
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Quick Start</p>
                      <div className="flex flex-col gap-2 max-w-xs mx-auto">
                        <button
                          onClick={() => {
                            setUserInput("How do I say hello?");
                            handleSendMessage();
                          }}
                          className="text-sm px-4 py-2 rounded-lg bg-accent-teal/10 hover:bg-accent-teal/20 text-accent-teal transition-colors"
                        >
                          How do I say hello?
                        </button>
                        <button
                          onClick={() => {
                            setUserInput("What can I do on this app?");
                            handleSendMessage();
                          }}
                          className="text-sm px-4 py-2 rounded-lg bg-accent-teal/10 hover:bg-accent-teal/20 text-accent-teal transition-colors"
                        >
                          What can I do on this app?
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                
                {messages.map((message) => (
                  <motion.div key={message.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} group`}>
                    <div className={`${message.role === 'user' ? 'max-w-[85%] order-2' : 'max-w-[95%] order-1'}`}>
                      <div className={`flex items-end gap-2 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        {message.role === 'assistant' && (
                          <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-accent-teal/10 flex items-center justify-center">
                            <Bot className="h-5 w-5 text-accent-teal" />
                          </div>
                        )}
                        <div className={`rounded-lg px-4 py-2.5 ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted border border-border'}`}>
                          {message.role === 'assistant' ? renderMessageContent(message.content) : (
                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          )}
                        </div>
                      </div>
                      
                      {/* Timestamp */}
                      <p className={`text-[10px] text-muted-foreground mt-1 ${
                        message.role === 'user' ? 'text-right' : 'text-left ml-10'
                      } opacity-0 group-hover:opacity-100 transition-opacity`}>
                        {formatTimestamp(message.timestamp)}
                      </p>
                      
                      {/* Navigation Actions */}
                      {message.actions && message.actions.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {message.actions.map((action, index) => (
                            <motion.button
                              key={index}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}
                              onClick={() => handleNavigate(action.href)}
                              className="w-full text-left ml-10"
                            >
                              <Card className="bg-accent-teal/5 hover:bg-accent-teal/10 border-accent-teal/20 transition-all hover:shadow-md">
                                <CardContent className="p-3">
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="flex-1">
                                      <p className="text-sm font-medium">
                                        {action.label}
                                      </p>
                                      {action.description && (
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                          {action.description}
                                        </p>
                                      )}
                                    </div>
                                    <ChevronRight className="h-4 w-4 text-accent-teal flex-shrink-0 transition-transform group-hover:translate-x-0.5" />
                                  </div>
                                </CardContent>
                              </Card>
                            </motion.button>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="flex items-end gap-2">
                      <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-accent-teal/10 flex items-center justify-center">
                        <Bot className="h-5 w-5 text-accent-teal" />
                      </div>
                      <div className="bg-muted rounded-lg px-4 py-2 border border-border">
                        <div className="flex items-center gap-1">
                          <div className="h-2 w-2 bg-accent-teal rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="h-2 w-2 bg-accent-teal rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="h-2 w-2 bg-accent-teal rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              {/* Mobile Input */}
              <div className="border-t bg-background flex-shrink-0">
                {/* Quick Suggestions for Mobile */}
                {!isLoading && messages.length === 0 && (
                  <div className="px-4 pt-3 pb-2">
                    <div className="flex items-center gap-1.5 mb-2">
                      <Sparkles className="h-3.5 w-3.5 text-accent-teal" />
                      <p className="text-xs font-medium text-muted-foreground">Quick suggestions</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {getQuickSuggestions().map((suggestion, index) => (
                        <motion.button
                          key={index}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: index * 0.05 }}
                          onClick={() => {
                            setUserInput(suggestion);
                            inputRef.current?.focus();
                          }}
                          className="text-xs px-3 py-1.5 rounded-full bg-accent-teal/10 hover:bg-accent-teal/20 text-accent-teal transition-all hover:scale-105"
                        >
                          {suggestion}
                        </motion.button>
                      ))}
                    </div>
                    
                    {/* Show More Actions Button */}
                    <div className="mt-3 flex justify-center">
                      <button
                        onClick={() => setShowMoreActions(!showMoreActions)}
                        className="text-xs font-medium text-muted-foreground hover:text-accent-teal transition-colors flex items-center gap-1"
                      >
                        {showMoreActions ? 'Show less' : 'More actions'}
                        {showMoreActions ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                    
                    {/* Additional Actions */}
                    <AnimatePresence>
                      {showMoreActions && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 pt-3 border-t space-y-2">
                            <p className="text-xs font-medium text-muted-foreground mb-2">Quick actions</p>
                            <div className="grid grid-cols-2 gap-2">
                              {getAdditionalActions().map((action, index) => (
                                <motion.button
                                  key={index}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: index * 0.05 }}
                                  onClick={action.action}
                                  className="text-left p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                                >
                                  <p className="text-xs font-medium">{action.label}</p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">
                                    {action.description}
                                  </p>
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
                
                <div className="p-4">
                  <div className="flex gap-2">
                    <input
                      ref={inputRef}
                      type="text"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type your message..."
                      className="flex-1 px-4 py-2 text-sm border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-accent-teal/20 focus:border-accent-teal transition-colors"
                      disabled={isLoading}
                    />
                    <Button onClick={handleSendMessage} disabled={!userInput.trim() || isLoading} size="icon" className="min-h-[44px] min-w-[44px] sm:h-10 sm:w-10 flex-shrink-0">
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </DrawerContent>
        </Drawer>
      )}

      {/* Desktop Widget */}
      {!isMobile && (
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed bottom-6 right-6 z-40 pointer-events-none"
              style={{ width: `${dimensions.width}px` }}
            >
            <Card 
              className={`shadow-xl border border-border ${isResizing ? 'select-none' : ''} relative overflow-hidden pointer-events-auto`}
              style={{ height: isMinimized ? '56px' : `${dimensions.height}px` }}
            >
              {/* Resize Handle */}
              {!isMinimized && (
                <div
                  className="absolute top-0 left-0 w-6 h-6 cursor-nw-resize hover:bg-primary/10 flex items-center justify-center group"
                  onMouseDown={handleMouseDown}
                >
                  <GripVertical className="h-4 w-4 text-muted-foreground/50 group-hover:text-muted-foreground rotate-45" />
                </div>
              )}
              {/* Header */}
              <div className="flex items-center justify-between px-4 sm:px-6 h-14 border-b bg-background/95 backdrop-blur-md">
                <div className="flex items-center gap-3 pl-6">
                  <div className="h-8 w-8 rounded-xl bg-accent-teal flex items-center justify-center">
                    <Bot className="h-5 w-5 text-white" />
                  </div>
                  <h1 className="text-lg font-semibold tracking-tight">LearningAPP AI</h1>
                </div>
                <div className="flex items-center gap-1">
                  {autoSaveChats && (
                    <div className="text-xs text-muted-foreground px-2 hidden sm:block">
                      Auto-save
                    </div>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-full hover:bg-accent-teal/10"
                      >
                        <MoreVertical className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem
                        onClick={clearChat}
                        className="cursor-pointer"
                        disabled={messages.length === 0}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        New Chat
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setIsSaveDialogOpen(true)}
                        className="cursor-pointer"
                        disabled={messages.length === 0}
                      >
                        <Save className="h-4 w-4 mr-2" />
                        Save Chat
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={handleOpenSavedChats}
                        className="cursor-pointer"
                      >
                        <History className="h-4 w-4 mr-2" />
                        View Saved Chats
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={clearChat}
                        className="cursor-pointer text-destructive focus:text-destructive"
                        disabled={messages.length === 0}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Clear Conversation
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full"
                    onClick={() => setIsOpen(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Chat Content */}
              {!isMinimized && (
                <CardContent className="p-0 flex flex-col h-[calc(100%-56px)]">
                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 custom-scrollbar">
                    {messages.length === 0 && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center py-8"
                      >
                        <div className="h-16 w-16 mx-auto mb-4 rounded-2xl bg-accent-teal/10 flex items-center justify-center">
                          <Bot className="h-10 w-10 text-accent-teal" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">Hi! I'm your AI 👋</h3>
                        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                          Your personal {getLanguageDisplayName(selectedLanguage)} learning assistant. I'm here to help!
                        </p>
                        <div className="mt-6 space-y-3">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Quick Start</p>
                          <div className="flex flex-col gap-2 max-w-xs mx-auto">
                            <button
                              onClick={() => {
                                setUserInput("How do I say hello?");
                                handleSendMessage();
                              }}
                              className="text-sm px-4 py-2 rounded-lg bg-accent-teal/10 hover:bg-accent-teal/20 text-accent-teal transition-colors"
                            >
                              How do I say hello?
                            </button>
                            <button
                              onClick={() => {
                                setUserInput("What can I do on this app?");
                                handleSendMessage();
                              }}
                              className="text-sm px-4 py-2 rounded-lg bg-accent-teal/10 hover:bg-accent-teal/20 text-accent-teal transition-colors"
                            >
                              What can I do on this app?
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                    
                    {messages.map((message) => (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} group`}
                      >
                        <div className={`${message.role === 'user' ? 'max-w-[85%] order-2' : 'max-w-[95%] order-1'}`}>
                          <div className={`flex items-end gap-2 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                            {message.role === 'assistant' && (
                              <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-accent-teal/10 flex items-center justify-center">
                                <Bot className="h-5 w-5 text-accent-teal" />
                              </div>
                            )}
                            <div
                              className={`rounded-lg px-3 sm:px-4 py-2 sm:py-2.5 ${
                                message.role === 'user'
                                  ? 'bg-primary text-primary-foreground max-w-[85%]'
                                  : 'bg-muted border border-border w-full'
                              }`}
                            >
                              {message.role === 'assistant' ? renderMessageContent(message.content) : (
                                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                              )}
                            </div>
                          </div>
                          
                          {/* Timestamp */}
                          <p className={`text-[10px] text-muted-foreground mt-1 ${
                            message.role === 'user' ? 'text-right' : 'text-left ml-10'
                          } opacity-0 group-hover:opacity-100 transition-opacity`}>
                            {formatTimestamp(message.timestamp)}
                          </p>
                          
                          {/* Navigation Actions */}
                          {message.actions && message.actions.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {message.actions.map((action, index) => (
                                <motion.button
                                  key={index}
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: index * 0.1 }}
                                  onClick={() => handleNavigate(action.href)}
                                  className="w-full text-left ml-10"
                                >
                                  <Card className="bg-accent-teal/5 hover:bg-accent-teal/10 border-accent-teal/20 transition-all hover:shadow-md">
                                    <CardContent className="p-3">
                                      <div className="flex items-center justify-between gap-3">
                                        <div className="flex-1">
                                          <p className="text-sm font-medium">
                                            {action.label}
                                          </p>
                                          {action.description && (
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                              {action.description}
                                            </p>
                                          )}
                                        </div>
                                        <ChevronRight className="h-4 w-4 text-accent-teal flex-shrink-0 transition-transform group-hover:translate-x-0.5" />
                                      </div>
                                    </CardContent>
                                  </Card>
                                </motion.button>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                    
                    {isTyping && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex justify-start"
                      >
                        <div className="flex items-end gap-2">
                          <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-accent-teal/10 flex items-center justify-center">
                            <Bot className="h-5 w-5 text-accent-teal" />
                          </div>
                          <div className="bg-muted rounded-lg px-4 py-2 border border-border">
                            <div className="flex items-center gap-1">
                              <div className="h-2 w-2 bg-accent-teal rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <div className="h-2 w-2 bg-accent-teal rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <div className="h-2 w-2 bg-accent-teal rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                    
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Input */}
                  <div className="border-t bg-background">
                    {/* Quick Suggestions */}
                    {!isLoading && messages.length === 0 && (
                      <div className="px-4 sm:px-6 pt-3 pb-2">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Sparkles className="h-3.5 w-3.5 text-accent-teal" />
                          <p className="text-xs font-medium text-muted-foreground">Quick suggestions</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {getQuickSuggestions().map((suggestion, index) => (
                            <motion.button
                              key={index}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: index * 0.05 }}
                              onClick={() => {
                                setUserInput(suggestion);
                                inputRef.current?.focus();
                              }}
                              className="text-xs px-3 py-1.5 rounded-full bg-accent-teal/10 hover:bg-accent-teal/20 text-accent-teal transition-all hover:scale-105"
                            >
                              {suggestion}
                            </motion.button>
                          ))}
                        </div>
                        
                        {/* Show More Actions Button */}
                        <div className="mt-3 flex justify-center">
                          <button
                            onClick={() => setShowMoreActions(!showMoreActions)}
                            className="text-xs font-medium text-muted-foreground hover:text-accent-teal transition-colors flex items-center gap-1"
                          >
                            {showMoreActions ? 'Show less' : 'More actions'}
                            {showMoreActions ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        
                        {/* Additional Actions */}
                        <AnimatePresence>
                          {showMoreActions && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-3 pt-3 border-t space-y-2">
                                <p className="text-xs font-medium text-muted-foreground mb-2">Quick actions</p>
                                <div className="grid grid-cols-2 gap-2">
                                  {getAdditionalActions().map((action, index) => (
                                    <motion.button
                                      key={index}
                                      initial={{ opacity: 0, y: 10 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      transition={{ delay: index * 0.05 }}
                                      onClick={action.action}
                                      className="text-left p-2.5 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                                    >
                                      <p className="text-xs font-medium">{action.label}</p>
                                      <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">
                                        {action.description}
                                      </p>
                                    </motion.button>
                                  ))}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                    
                    <div className="p-4 sm:p-6">
                      <div className="flex gap-2">
                        <input
                          ref={inputRef}
                          type="text"
                          value={userInput}
                          onChange={(e) => setUserInput(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                          placeholder="Type your message..."
                          className="flex-1 px-4 py-2 text-sm border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-accent-teal/20 focus:border-accent-teal transition-colors"
                          disabled={isLoading}
                        />
                        <Button
                          onClick={handleSendMessage}
                          disabled={!userInput.trim() || isLoading}
                          size="icon"
                          className="h-10 w-10"
                        >
                          {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
      )}

      {/* Save Chat Dialog */}
      <Dialog open={isSaveDialogOpen} onOpenChange={handleDialogClose} modal={true}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Save Conversation</DialogTitle>
            <DialogDescription>
              Give your conversation a memorable title to find it later.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="chatTitle">Title</Label>
              <Input
                id="chatTitle"
                value={chatTitle}
                onChange={(e) => setChatTitle(e.target.value)}
                placeholder={`${getLanguageDisplayName(selectedLanguage)} Practice - ${new Date().toLocaleDateString()}`}
                disabled={isSaving}
                className="rounded-lg"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => handleDialogClose(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveChat}
              disabled={isSaving || !chatTitle.trim()}
              className="bg-accent-teal hover:bg-accent-teal/90"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Saved Chats Sheet */}
      <Sheet open={isSavedChatsOpen} onOpenChange={(open) => {
        handleSheetClose(open);
        if (!open) setSearchQuery(''); // Clear search when closing
      }} modal={true}>
        <SheetContent side="right" className="w-[400px] sm:w-[540px] p-0 flex flex-col">
          <SheetHeader className="px-6 py-6 border-b">
            <SheetTitle className="text-xl">Saved Conversations</SheetTitle>
            <SheetDescription>
              Continue where you left off or review past conversations.
            </SheetDescription>
          </SheetHeader>
          
          {/* Search Input */}
          <div className="px-6 py-4 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4"
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar">
            {isLoadingChats || isLoadingSavedContent ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-accent-teal" />
              </div>
            ) : assistantChats.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-12"
              >
                <div className="h-16 w-16 mx-auto mb-4 rounded-2xl bg-muted flex items-center justify-center">
                  <History className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-medium text-base mb-1">No saved conversations</h3>
                <p className="text-sm text-muted-foreground">
                  Your saved conversations will appear here
                </p>
              </motion.div>
            ) : assistantChats.length === 0 && searchQuery ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-12"
              >
                <div className="h-16 w-16 mx-auto mb-4 rounded-2xl bg-muted flex items-center justify-center">
                  <Search className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-medium text-base mb-1">No results found</h3>
                <p className="text-sm text-muted-foreground">
                  Try searching with different keywords
                </p>
              </motion.div>
            ) : (
              <div className="space-y-3">
                {assistantChats.map((chat, index) => {
                  const metadata = chat.metadata as AssistantChatMetadata;
                  const content = chat.content as AssistantChatContent;
                  
                  return (
                    <motion.div
                      key={chat.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                    <Card 
                      className="cursor-pointer hover:shadow-md transition-all hover:border-accent-teal/20 group"
                      onClick={() => handleLoadChat(chat)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-sm truncate group-hover:text-accent-teal transition-colors">
                              {chat.title}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {content.lastMessage}
                            </p>
                            <div className="flex items-center gap-4 mt-3">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <MessageSquare className="h-3.5 w-3.5" />
                                <span>{metadata.messageCount} messages</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5" />
                                <span>{new Date(chat.createdAt).toLocaleDateString()}</span>
                              </div>
                            </div>
                            {metadata.topics && metadata.topics.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-3">
                                {metadata.topics.map((topic, index) => (
                                  <span
                                    key={index}
                                    className="text-xs px-2.5 py-1 rounded-full bg-accent-teal/10 text-accent-teal"
                                  >
                                    {topic}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteChat(chat.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
